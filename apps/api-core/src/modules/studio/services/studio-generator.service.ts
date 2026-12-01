import {
  Injectable,
  Logger,
  OnModuleDestroy,
  ForbiddenException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { eq, and, lt, sql } from 'drizzle-orm';
import { Queue } from 'bullmq';
import { Redis } from 'ioredis';
import {
  db,
  contentPublications,
  contentBriefs,
  subscriptions,
  portalConfigs,
  portalThemeSettings,
  tenantMembers,
  withTenantContext,
} from '@polaris/database';
import { ContentPublication } from '@polaris/core-domain';
import {
  ContentStatus,
  SubscriptionStatus,
  ContentCreationContext,
  QuotaConsumptionChannel,
} from '@polaris/shared-types';
import { GenerateArticleRequestDto } from '../dto/studio.dto.js';
import { RedisService } from '../../redis/redis.service.js';
import { UrlScraperService } from '../url-scraper.service.js';
import { QuotaWalletService } from '../../billing/quota-wallet.service.js';

@Injectable()
export class StudioGeneratorService implements OnModuleDestroy {
  private readonly logger = new Logger(StudioGeneratorService.name);
  private readonly studioQueue: Queue;
  private readonly redisClient: Redis;

  constructor(
    private readonly redisService?: RedisService,
    private readonly urlScraperService?: UrlScraperService,
    private readonly quotaWalletService?: QuotaWalletService,
  ) {
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    this.redisClient = new Redis(redisUrl, { maxRetriesPerRequest: null });
    this.studioQueue = new Queue('studio-content-generation-queue', {
      connection: this.redisClient,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 3000 },
        removeOnComplete: { count: 100 },
        removeOnFail: { count: 200 },
      },
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.studioQueue.close();
    if (this.redisClient.status !== 'end') await this.redisClient.quit();
  }

  async generateNewContentPackage(
    tenantId: string,
    dto: GenerateArticleRequestDto,
    caller?: { isOperator?: boolean; operatorId?: string }
  ) {
    const jobId = randomUUID();
    const publication = await withTenantContext(tenantId, async (tx) => {
      const [sub] = await tx
        .select({ status: subscriptions.status })
        .from(subscriptions)
        .where(eq(subscriptions.tenantId, tenantId))
        .limit(1);

      if (!sub || sub.status !== SubscriptionStatus.ACTIVE) {
        throw new ForbiddenException(
          'Akses AI Generator dibatasi: Selesaikan pembayaran lisensi untuk mengaktifkan AI Studio.'
        );
      }

      const [portal] = await tx
        .select({
          subdomainSlug: portalConfigs.subdomainSlug,
          customDomain: portalConfigs.customDomain,
        })
        .from(portalConfigs)
        .where(eq(portalConfigs.tenantId, tenantId))
        .limit(1);

      const subdomainSlug = portal?.subdomainSlug;
      if (!subdomainSlug) {
        throw new ForbiddenException(
          'Portal B2C belum aktif untuk akun ini. Fitur Studio Konten Pribadi hanya tersedia untuk akun B2C/Hybrid.'
        );
      }

      const baseSlug = ContentPublication.generateSlug(dto.topic.slice(0, 50));
      const finalSlug = `${baseSlug}-${randomUUID().slice(0, 8)}`;
      const rootDomain =
        process.env.APP_ROOT_DOMAIN || process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'polarismedia.id';
      let canonicalUrlStr = `https://${subdomainSlug}.${rootDomain}/artikel/${finalSlug}`;
      if (portal?.customDomain && portal.customDomain.trim()) {
        const cleanDomain = portal.customDomain
          .trim()
          .toLowerCase()
          .replace(/^https?:\/\//, '')
          .replace(/\/$/, '');
        canonicalUrlStr = `https://${cleanDomain}/artikel/${finalSlug}`;
      }
      const topicCharacters = Array.from(dto.topic.trim());
      const placeholderTitle =
        topicCharacters.length <= 255
          ? topicCharacters.join('')
          : `${topicCharacters.slice(0, 252).join('').trimEnd()}...`;

      const isStandaloneVisualIntent =
        dto.taskType === 'POSTER_ONLY' ||
        dto.taskType === 'INFOGRAPHIC_ONLY' ||
        (!dto.taskType &&
          !dto.writingStyle &&
          !dto.targetLength &&
          (Boolean(dto.visualFormat) ||
            dto.style === 'poster' ||
            dto.style === 'infographic' ||
            dto.style === 'photo' ||
            dto.style === 'illustration' ||
            dto.topic.startsWith('Infografis Publik:') ||
            dto.topic.startsWith('Poster Publik:') ||
            Boolean(dto.generateDallePoster)));

      const wantsPosterFormat =
        dto.visualFormat === 'poster' ||
        dto.style === 'poster' ||
        dto.style === 'photo' ||
        dto.style === 'illustration' ||
        dto.taskType === 'POSTER_ONLY' ||
        dto.topic.startsWith('Poster Publik:');

      const initialTaskType: 'FULL_CAMPAIGN' | 'INFOGRAPHIC_ONLY' | 'POSTER_ONLY' | 'ARTICLE_ONLY' =
        dto.taskType === 'ARTICLE_ONLY' || (!isStandaloneVisualIntent && dto.generateDallePoster === false)
          ? 'ARTICLE_ONLY'
          : isStandaloneVisualIntent
          ? wantsPosterFormat
            ? 'POSTER_ONLY'
            : 'INFOGRAPHIC_ONLY'
          : 'FULL_CAMPAIGN';

      const initialVisualFormat: 'poster' | 'infographic' | 'none' =
        initialTaskType === 'ARTICLE_ONLY'
          ? 'none'
          : initialTaskType === 'POSTER_ONLY'
          ? 'poster'
          : initialTaskType === 'INFOGRAPHIC_ONLY'
          ? 'infographic'
          : dto.visualFormat === 'infographic' || dto.style === 'infographic'
          ? 'infographic'
          : 'poster';

      const [created] = await tx
        .insert(contentPublications)
        .values({
          tenantId,
          title: placeholderTitle,
          slug: finalSlug,
          excerpt: 'Sedang disintesis oleh Polaris AI Engine...',
          bodyContentMarkdown:
            '# Sedang Disintesis...\n\nNaskah kebijakan Anda sedang diproses oleh AI Agent di antrean server.',
          wordCount: 0,
          status: ContentStatus.GENERATING,
          canonicalUrl: canonicalUrlStr,
          generationCheckpoints: {
            taskType: initialTaskType,
            visualFormat: initialVisualFormat,
          },
          createdByOperatorId: caller?.isOperator && caller.operatorId ? caller.operatorId : null,
          createdContext: caller?.isOperator
            ? ContentCreationContext.OPERATOR
            : ContentCreationContext.MEMBER,
        })
        .returning();

      // Jika generasi konten ini berasal dari Tiket Request WA (Content Brief),
      // terapkan aturan 1 Tiket = 1 Konten: cegah regenerasi tiket yang sudah tayang/selesai,
      // ikat langsung linked_publication_id yang baru, dan bersihkan draf lama agar tidak duplikat.
      if (dto.briefId && dto.briefId.trim()) {
        const [existingBrief] = await tx
          .select()
          .from(contentBriefs)
          .where(
            and(
              eq(contentBriefs.id, dto.briefId.trim()),
              eq(contentBriefs.tenantId, tenantId)
            )
          )
          .limit(1);

        if (!existingBrief) {
          throw new NotFoundException(
            'Tiket Content Brief tidak ditemukan atau bukan milik akun ini.'
          );
        }

        if (
          ['PUBLISHED', 'APPROVED', 'REJECTED', 'CANCELLED', 'CLOSED_UNPUBLISHED'].includes(
            existingBrief.status
          )
        ) {
          throw new ForbiddenException(
            `Tiket #${existingBrief.briefCode} telah selesai/dibatalkan dan terkunci permanen.`
          );
        }

        const previousPubId = existingBrief?.linkedPublicationId || null;

        await tx
          .update(contentBriefs)
          .set({
            linkedPublicationId: created.id,
            ...(caller?.isOperator && caller.operatorId
              ? { assignedOperatorId: caller.operatorId }
              : {}),
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(contentBriefs.id, dto.briefId.trim()),
              eq(contentBriefs.tenantId, tenantId)
            )
          );

        if (existingBrief?.quotaCostDeducted) {
          await tx
            .update(contentPublications)
            .set({ quotaCostDeducted: existingBrief.quotaCostDeducted })
            .where(eq(contentPublications.id, created.id));
        }

        if (previousPubId && previousPubId !== created.id) {
          const [oldPub] = await tx
            .select({ id: contentPublications.id, status: contentPublications.status })
            .from(contentPublications)
            .where(
              and(
                eq(contentPublications.id, previousPubId),
                eq(contentPublications.tenantId, tenantId)
              )
            )
            .limit(1);

          if (oldPub && oldPub.status !== ContentStatus.PUBLISHED) {
            await tx
              .delete(contentPublications)
              .where(eq(contentPublications.id, previousPubId));
          }
        }
      }

      return created;
    });

    const checkpointsMeta = (publication.generationCheckpoints || {}) as {
      taskType?: 'FULL_CAMPAIGN' | 'INFOGRAPHIC_ONLY' | 'POSTER_ONLY' | 'ARTICLE_ONLY';
      visualFormat?: 'poster' | 'infographic' | 'none';
    };
    const effectiveTaskType = checkpointsMeta.taskType || 'FULL_CAMPAIGN';
    const resolvedVisualFormat: 'poster' | 'infographic' | undefined =
      checkpointsMeta.visualFormat === 'poster' || checkpointsMeta.visualFormat === 'infographic'
        ? checkpointsMeta.visualFormat
        : undefined;
    const resolvedActivityType =
      effectiveTaskType === 'INFOGRAPHIC_ONLY'
        ? 'STUDIO_INFOGRAPHIC_GENERATION'
        : effectiveTaskType === 'POSTER_ONLY'
        ? 'STUDIO_POSTER_GENERATION'
        : 'STUDIO_ARTICLE_GENERATION';

    // Penegakan Kuota Omnichannel: Jika dipicu langsung dari Web Studio (tanpa briefId WA),
    // wajib memeriksa dan memotong kuota paket bulanan + jatah mingguan (3 request/minggu) secara atomik.
    const isDirectWebStudio = !(dto.briefId && dto.briefId.trim());
    let deductedFromWebStudio = false;
    if (isDirectWebStudio && this.quotaWalletService) {
      try {
        const deductRes = await this.quotaWalletService.deductQuota({
          tenantId,
          cost: 1,
          publicationId: publication.id,
          operatorId: caller?.isOperator && caller.operatorId ? caller.operatorId : undefined,
          activityType: resolvedActivityType,
          requestId: jobId,
          referenceCode: `WEB-${publication.slug.slice(0, 36)}`,
          isUrgentOverquota: Boolean(dto.isUrgentOverquota),
          channel: QuotaConsumptionChannel.WEB_STUDIO,
          enforceWeeklyPacing: true,
          notes: `Generasi materi via Web Studio: "${dto.topic.slice(0, 60)}"`,
        });
        deductedFromWebStudio = true;
        if (deductRes.costDeducted > 1) {
          await withTenantContext(tenantId, (tx) =>
            tx
              .update(contentPublications)
              .set({ quotaCostDeducted: deductRes.costDeducted })
              .where(eq(contentPublications.id, publication.id)),
          ).catch(() => {});
        }
      } catch (quotaErr) {
        // Bersihkan placeholder publikasi apabila kuota tidak mencukupi / jatah mingguan penuh
        await withTenantContext(tenantId, (tx) =>
          tx
            .delete(contentPublications)
            .where(
              and(
                eq(contentPublications.id, publication.id),
                eq(contentPublications.tenantId, tenantId),
              ),
            ),
        ).catch(() => {});
        throw quotaErr;
      }
    }

    // 4. Deteksi URL eksternal jika ada
    const detectedUrls = this.urlScraperService
      ? this.urlScraperService.extractUrlsFromText(dto.topic)
      : [];
    const allUrls = Array.from(new Set([...detectedUrls, ...(dto.externalUrls || [])]));

    // Pemetaan gaya visual dari UI ke Arketipe Desain POLARIS
    let forcedArchetype: string | undefined = dto.forcedArchetype;
    if (!forcedArchetype && dto.style === 'photo') {
      forcedArchetype = 'POP_OUT_HERO';
    } else if (!forcedArchetype && dto.style === 'illustration') {
      forcedArchetype = 'RETRO_CAMPAIGN';
    }

    // 5. Masukkan Job ke Antrean BullMQ
    try {
      await this.studioQueue.add(
        'generate-content-package',
        {
          taskType: effectiveTaskType,
          jobId,
          tenantId,
          publicationId: publication.id,
          topic: dto.topic,
          customCopyText: dto.customCopyText?.trim() || undefined,
          targetAudience: dto.targetAudience,
          toneOverride: dto.toneOverride,
          comparisonRegion: dto.comparisonRegion,
          framingStance: dto.framingStance,
          generateDallePoster:
            effectiveTaskType === 'ARTICLE_ONLY' ? false : (dto.generateDallePoster ?? true),
          style: dto.style || resolvedVisualFormat,
          visualFormat: resolvedVisualFormat,
          aspectRatio: '3:4',
          forcedBlueprintId: dto.forcedBlueprintId,
          forcedArchetype,
          layoutVariant: dto.layoutVariant,
          enableImg2ImgPass: dto.enableImg2ImgPass,
          img2ImgDenoisingStrength: dto.img2ImgDenoisingStrength,
          targetLength: dto.targetLength,
          writingStyle: dto.writingStyle,
          externalUrls: allUrls,
          attachments: dto.attachments,
          operatorId: caller?.isOperator ? caller.operatorId : undefined,
          requestId: jobId,
          channel: 'WEB_STUDIO',
          activityType: resolvedActivityType,
        },
        {
          jobId,
          attempts: 3,
          backoff: { type: 'exponential', delay: 3000 },
          removeOnComplete: { count: 100 },
          removeOnFail: { count: 200 },
        }
      );
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Failed to enqueue studio job ${jobId}: ${message}`);
      if (deductedFromWebStudio && this.quotaWalletService) {
        await this.quotaWalletService
          .refundQuota({
            tenantId,
            publicationId: publication.id,
            reason: 'Pengembalian kuota otomatis karena kegagalan penjadwalan antrean Redis.',
          })
          .catch(() => {});
      }
      await withTenantContext(tenantId, (tx) =>
        tx
          .update(contentPublications)
          .set({
            status: ContentStatus.DRAFT,
            excerpt: 'Permintaan belum masuk antrean. Silakan coba kembali.',
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(contentPublications.id, publication.id),
              eq(contentPublications.tenantId, tenantId)
            )
          )
      ).catch((cleanupError: unknown) => {
        const cleanupMessage =
          cleanupError instanceof Error ? cleanupError.message : String(cleanupError);
        this.logger.error(
          `Failed to release orphan generation placeholder ${publication.id}: ${cleanupMessage}`
        );
      });
      throw new ServiceUnavailableException(
        'Antrean pemrosesan sedang tidak tersedia. Silakan coba kembali.'
      );
    }

    // 6. Emisi Progres Awal via Redis Pub/Sub
    const initialProgress = {
      jobId,
      percent: 5,
      step: 'Tugas telah dijadwalkan di antrean server...',
      status: 'RUNNING',
      timestamp: Date.now(),
    } as const;
    await Promise.all(
      [
        this.redisService?.set(`job:progress:${tenantId}:${jobId}`, initialProgress, 3600),
        this.redisService?.emitUserProgress(tenantId, initialProgress),
      ].map((operation) =>
        operation?.catch((error: unknown) => {
          const message = error instanceof Error ? error.message : String(error);
          this.logger.warn(`Unable to publish initial studio progress for ${jobId}: ${message}`);
        })
      )
    );

    // 7. Kembalikan Respons Instan (< 200ms) dengan HTTP 202 Accepted semantics
    return {
      success: true,
      message:
        'Permintaan penyusunan naskah kebijakan telah diterima dan dijadwalkan di antrean server.',
      jobId,
      publicationId: publication.id,
      status: ContentStatus.GENERATING,
    };
  }

  async getJobStatus(jobId: string, tenantId: string) {
    const progressKey = `job:progress:${tenantId}:${jobId}`;
    const cached = await this.redisService?.get<Record<string, unknown>>(progressKey);
    if (cached) return cached;

    const job = await this.studioQueue.getJob(jobId);
    if (!job || job.data.tenantId !== tenantId) {
      throw new NotFoundException('Tugas tidak ditemukan.');
    }

    const state = await job.getState();
    return {
      jobId,
      state,
      progress: job.progress,
      status: state === 'completed' ? 'COMPLETED' : state === 'failed' ? 'FAILED' : 'RUNNING',
      failedReason: state === 'failed' ? job.failedReason : undefined,
    };
  }

  async regenerateArticlePoster(
    tenantId: string,
    articleId: string,
    prompt?: string,
    options?: {
      visualFormat?: 'poster' | 'infographic';
      forcedBlueprintId?: string;
      forcedArchetype?: string;
      layoutVariant?: number;
      partialRevision?: boolean;
    }
  ) {
    const article = await withTenantContext(tenantId, async (tx) => {
      const [record] = await tx
        .select({
          id: contentPublications.id,
          title: contentPublications.title,
          bodyContentMarkdown: contentPublications.bodyContentMarkdown,
          revisionUsed: contentPublications.revisionUsed,
          revisionLimit: contentPublications.revisionLimit,
        })
        .from(contentPublications)
        .where(
          and(
            eq(contentPublications.id, articleId),
            eq(contentPublications.tenantId, tenantId)
          )
        )
        .limit(1);
      return record;
    });

    if (!article || !article.bodyContentMarkdown.trim()) {
      throw new NotFoundException(
        'Naskah artikel tidak ditemukan atau belum siap untuk dibuatkan poster.'
      );
    }

    const revUsed = Number((article as any).revisionUsed ?? 0);
    const revLimit = Number((article as any).revisionLimit ?? 3);

    // Atomic conditional increment untuk mencegah race condition double-click
    const [reserved] = await withTenantContext(tenantId, (tx) =>
      tx
        .update(contentPublications)
        .set({
          revisionUsed: sql`${contentPublications.revisionUsed} + 1`,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(contentPublications.id, article.id),
            eq(contentPublications.tenantId, tenantId),
            lt(contentPublications.revisionUsed, contentPublications.revisionLimit)
          )
        )
        .returning({ id: contentPublications.id })
    );

    if (!reserved) {
      throw new ForbiddenException({
        statusCode: 403,
        errorCode: 'REVISION_LIMIT_EXCEEDED',
        message: `Batas revisi visual gratis (${revUsed}/${revLimit}) untuk materi ini telah habis. Silakan buat materi baru untuk men-generate poster baru.`,
        revisionUsed: revUsed,
        revisionLimit: revLimit,
      });
    }

    const jobId = randomUUID();
    try {
      await this.studioQueue.add(
        'regenerate-article-poster',
        {
          taskType: 'REGENERATE_POSTER',
          jobId,
          tenantId,
          publicationId: article.id,
          topic: article.title,
          prompt: prompt?.trim() || undefined,
          visualFormat: options?.visualFormat,
          style: options?.visualFormat,
          aspectRatio: '3:4',
          forcedBlueprintId: options?.forcedBlueprintId,
          forcedArchetype: options?.forcedArchetype,
          layoutVariant: options?.layoutVariant,
          partialRevision: options?.partialRevision,
          generateDallePoster: true,
          channel: 'WEB_STUDIO',
          activityType: 'POSTER_REVISION',
          requestId: jobId,
        },
        {
          jobId,
          attempts: 3,
          backoff: { type: 'exponential', delay: 3000 },
          removeOnComplete: { count: 100 },
          removeOnFail: { count: 200 },
        }
      );
    } catch (error: unknown) {
      // Compensating rollback agar kuota revisi tidak hangus bila BullMQ/Redis gagal
      await withTenantContext(tenantId, (tx) =>
        tx
          .update(contentPublications)
          .set({
            revisionUsed: sql`GREATEST(${contentPublications.revisionUsed} - 1, 0)`,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(contentPublications.id, article.id),
              eq(contentPublications.tenantId, tenantId)
            )
          )
      ).catch(() => {});

      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Failed to enqueue poster regeneration ${jobId}: ${message}`);
      throw new ServiceUnavailableException(
        'Antrean pembuatan poster sedang tidak tersedia. Silakan coba kembali.'
      );
    }

    const progress = {
      jobId,
      percent: 5,
      step: 'Pembuatan ulang poster telah dijadwalkan...',
      status: 'RUNNING',
      timestamp: Date.now(),
    } as const;
    await Promise.all(
      [
        this.redisService?.set(`job:progress:${tenantId}:${jobId}`, progress, 3600),
        this.redisService?.emitUserProgress(tenantId, progress),
      ].map((operation) =>
        operation?.catch((error: unknown) => {
          const message = error instanceof Error ? error.message : String(error);
          this.logger.warn(`Unable to publish poster regeneration progress ${jobId}: ${message}`);
        })
      )
    );

    return { success: true, jobId, publicationId: article.id, status: 'GENERATING_POSTER' };
  }
}
