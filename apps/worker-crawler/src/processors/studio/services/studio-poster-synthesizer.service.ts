import { and, eq, inArray, sql } from 'drizzle-orm';
import {
  contentPublications,
  mediaAssets,
  tenantQuotaLedgers,
  withTenantContext,
} from '@polaris/database';
import { OpenAIAIEngineAdapter } from '@polaris/ai-engine';
import { CloudflareR2StorageAdapter, PosterFooterCompositor } from '@polaris/storage';
import { AssetType, ContentStatus, isInfographicArchetype } from '@polaris/shared-types';
import { StudioContextHelper } from '../studio-context.helper.js';

export interface SynthesizePosterOptions {
  tenantId: string;
  publicationId: string;
  jobId: string;
  topic: string;
  customCopyText?: string;
  articleTitle?: string;
  articleExcerpt?: string;
  articleContent?: string;
  groundedEvidenceText?: string;
  member?: {
    fullName?: string | null;
    partyAffiliation?: string | null;
    photoUrl?: string | null;
    commissionName?: string | null;
    legislativeLevel?: string | null;
    customDapil?: string | null;
  } | null;
  dapilName: string;
  visualFormat?: 'poster' | 'infographic';
  isStandaloneVisual?: boolean;
  forcedBlueprintId?: string;
  forcedArchetype?: string;
  excludeBlueprintId?: string;
  layoutVariant?: number;
  enableImg2ImgPass?: boolean;
  img2ImgDenoisingStrength?: number;
  variationKey?: string;
  reuseRawCanvasUrl?: string;
  reuseBlueprintId?: string;
  reuseArchetype?: string;
  reuseLayout?: any;
  reuseMutation?: any;
  reuseImagePrompt?: string;
  userStyleReference?: { mimeType: string; base64: string };
  operatorId?: string;
  channel?: string;
  requestId?: string;
  aiEngine: OpenAIAIEngineAdapter;
  storageAdapter: CloudflareR2StorageAdapter;
  onProgress?: (step: string, pct: number) => Promise<void>;
}

export interface SynthesizePosterResult {
  succeeded: boolean;
  publicUrl?: string;
  headline?: string;
  archetype?: string;
  error?: string;
}

export class StudioPosterSynthesizerService {
  /**
   * Unified Visual Synthesis Engine untuk Poster & Infografis (ATM Pipeline):
   * 1. Resolusi warna tema identitas tokoh/partai/portal
   * 2. Pembuatan kanvas kolase AI + secondary cutouts tanpa teks (Art-Collage ATM Pipeline)
   * 3. Komposisi tipografi, micro-components, dan layout adaptif via headless Chromium
   * 4. AI Img2Img pass-through / ambient texture baking untuk kohesi pencahayaan
   * 5. Autonomous Vision Critic & Auto-Repair (khusus template infografis kompleks)
   * 6. Unggah berkas WebP + raw canvas ke Cloudflare R2 & simpan konsisten ke media_assets
   */
  public static async synthesizePoster(
    options: SynthesizePosterOptions
  ): Promise<SynthesizePosterResult> {
    const {
      tenantId,
      publicationId,
      jobId,
      topic,
      customCopyText,
      articleTitle,
      articleExcerpt,
      articleContent,
      groundedEvidenceText,
      member,
      dapilName,
      visualFormat,
      isStandaloneVisual = false,
      forcedBlueprintId,
      forcedArchetype,
      excludeBlueprintId,
      layoutVariant,
      enableImg2ImgPass,
      img2ImgDenoisingStrength,
      variationKey,
      reuseRawCanvasUrl,
      reuseBlueprintId,
      reuseArchetype,
      reuseLayout,
      reuseMutation,
      reuseImagePrompt,
      userStyleReference,
      operatorId,
      channel = 'WEB_STUDIO',
      requestId,
      aiEngine,
      storageAdapter,
      onProgress,
    } = options;

    try {
      const isInfographic =
        visualFormat === 'infographic' || isInfographicArchetype(forcedArchetype);
      const visualLabel = isInfographic ? 'Infografis' : 'Poster';

      // 1. Resolusi warna tema tokoh/partai/portal
      const tenantBrandHex = await StudioContextHelper.resolveTenantBrandColor(
        tenantId,
        member?.partyAffiliation
      );

      // 2. Bangun ringkasan konteks terpadu (dari artikel maupun grounding mandiri)
      const cleanTopic = (articleTitle || topic || '').trim();
      const excerpt = articleExcerpt || '';
      const articleSnippet = (articleContent || '').slice(0, 3500);
      const evidenceSnippet = (groundedEvidenceText || '').slice(0, 3000);

      const cleanContextSummary = [
        excerpt
          ? `JUDUL & RINGKASAN EKSEKUTIF: ${cleanTopic} — ${excerpt}`
          : `TOPIK UTAMA: ${cleanTopic}`,
        articleSnippet ? `INTISARI NASKAH ARTIKEL:\n${articleSnippet}` : '',
        evidenceSnippet ? `FAKTA RISET & SUMBER DATA TERVERIFIKASI:\n${evidenceSnippet}` : '',
      ]
        .filter(Boolean)
        .join('\n\n')
        .trim();

      const folderPrefix = isInfographic ? 'infographics' : 'posters';

      if (onProgress) {
        await onProgress(
          `Menghasilkan ${visualLabel} langsung dari prompt pengguna...`,
          45
        );
      }

      // 3. Direct AI Poster Generation Pipeline
      let artCollage: any = null;
      if (reuseRawCanvasUrl) {
        try {
          const rawRes = await fetch(reuseRawCanvasUrl);
          if (rawRes.ok) {
            const rawBuf = Buffer.from(await rawRes.arrayBuffer());
            if (rawBuf.length > 0) {
              const targetArchetype = (forcedArchetype || reuseArchetype || 'POP_OUT_HERO') as any;
              const basePalette = reuseMutation?.palette || {
                accentHex: tenantBrandHex || '#DC2626',
                secondaryHex: '#0F172A',
              };
              artCollage = {
                imageBuffer: rawBuf,
                imageMimeType: 'image/webp',
                archetype: targetArchetype,
                blueprintId: reuseBlueprintId || 'PARTIAL_REVISION',
                referenceFile: '',
                usedStyleReference: false,
                mutation: {
                  ...(reuseMutation || {}),
                  palette: basePalette,
                },
                copy: { headline: cleanTopic.slice(0, 120) },
                layout: reuseLayout || { textTone: 'DARK' },
                imagePrompt: reuseImagePrompt || cleanTopic,
                imageProvider: 'reuse-raw-canvas',
              };
            }
          }
        } catch (reuseErr: any) {
          console.warn(
            `[StudioVisualSynthesizer] Gagal memuat rawCanvasUrl, fallback ke generate baru: ${reuseErr?.message}`
          );
        }
      }

      if (!artCollage) {
        console.log(
          `[StudioVisualSynthesizer] Menjalankan Direct Poster Pipeline (${visualLabel}, isInfographic=${isInfographic})...`
        );
        artCollage = await aiEngine.generateArtCollagePoster({
          topic: cleanTopic,
          groundedContextSummary: cleanContextSummary,
          forcedBlueprintId,
          forcedArchetype: (forcedArchetype as any) || undefined,
          excludeBlueprintId,
          isInfographic,
          tenantBrandHex,
          tenantId,
          variationKey: variationKey || `${publicationId}:${jobId}`,
          userStyleReference,
          userName: member?.fullName,
          customCopyText,
        });
      }

      // 4. Tempelkan strip footer resmi deterministik (nama & dapil/jabatan) di bagian paling bawah via sharp
      const roleIdentity = StudioContextHelper.resolveSignatureAndHeader(member, dapilName);
      let posterBuffer: Buffer = artCollage.imageBuffer;
      let rawMimeType: string = artCollage.imageMimeType || 'image/png';
      try {
        const footerApplied = await PosterFooterCompositor.applyOfficialFooter({
          imageBuffer: artCollage.imageBuffer,
          mimeType: rawMimeType,
          authorName: member?.fullName,
          roleSubtitle: roleIdentity.headerTag || dapilName,
          accentHex: tenantBrandHex,
        });
        posterBuffer = footerApplied.buffer;
        rawMimeType = footerApplied.mimeType;
      } catch (footerErr: any) {
        console.warn(`[StudioVisualSynthesizer] Footer compositor dilewati: ${footerErr?.message}`);
      }

      const rawExt =
        rawMimeType === 'image/webp' ? 'webp' : rawMimeType === 'image/jpeg' ? 'jpg' : 'png';
      const destPath = `${folderPrefix}/${tenantId}/${Date.now()}-${publicationId}.${rawExt}`;

      const posterSizeBytes: number = posterBuffer.length;
      const img2ImgMetadata: Record<string, any> | null = null;
      const criticLogged = false;
      const rawCanvasPublicUrl = '';

      const promptUsedJson = JSON.stringify({
        engine: 'RAW_USER_PROMPT',
        renderer: 'gemini-direct',
        visualFormat: isInfographic ? 'infographic' : 'poster',
        img2ImgPass: img2ImgMetadata,
        rawCanvasUrl: rawCanvasPublicUrl || undefined,
        blueprintId: artCollage.blueprintId,
        archetype: artCollage.archetype,
        imagePrompt: artCollage.imagePrompt,
        imageProvider: artCollage.imageProvider,
      });

      // 9. Unggah hasil akhir ke Cloudflare R2
      if (onProgress) {
        await onProgress(`Menyimpan hasil akhir ${visualLabel} ke penyimpanan awan...`, 92);
      }

      let finalPublicUrl = '';
      const finalSizeBytes = posterSizeBytes;

      try {
        const uploadResult = await storageAdapter.uploadBuffer(posterBuffer, {
          destinationPath: destPath,
          contentType: rawMimeType,
          contentLength: posterSizeBytes,
        });
        finalPublicUrl = uploadResult.publicUrl;
      } catch (storageErr: any) {
        // Retry 1x sebelum melempar error (hindari menulis string base64 raksasa ke kolom URL DB)
        const retryResult = await storageAdapter.uploadBuffer(posterBuffer, {
          destinationPath: destPath,
          contentType: rawMimeType,
          contentLength: posterSizeBytes,
        });
        finalPublicUrl = retryResult.publicUrl;
      }

      const targetAssetType = isInfographic ? AssetType.INFOGRAPHIC_PNG : AssetType.DALLE_POSTER;
      const rawHeadline = artCollage.copy?.headline || cleanTopic || visualLabel;
      const headlineChars = Array.from(rawHeadline.trim());
      const finalHeadline =
        headlineChars.length <= 255
          ? headlineChars.join('')
          : `${headlineChars.slice(0, 252).join('').trimEnd()}...`;

      // 10. Transaksi penyimpanan asset, konsistensi relasi DB & ledger
      await withTenantContext(tenantId, async (tx) => {
        // Bersihkan aset visual utama lama (baik DALLE_POSTER maupun INFOGRAPHIC_PNG) agar tidak duplikat saat ganti format
        await tx
          .delete(mediaAssets)
          .where(
            and(
              eq(mediaAssets.publicationId, publicationId),
              inArray(mediaAssets.assetType, [AssetType.DALLE_POSTER, AssetType.INFOGRAPHIC_PNG])
            )
          );

        await tx.insert(mediaAssets).values({
          publicationId,
          assetType: targetAssetType,
          r2StorageUrl: finalPublicUrl,
          cdnPublicUrl: finalPublicUrl,
          promptUsed: promptUsedJson,
          mimeType: rawMimeType,
          fileSizeBytes: finalSizeBytes,
        });

        // Jika visual standalone (POSTER_ONLY / INFOGRAPHIC_ONLY), perbarui record contentPublications
        if (isStandaloneVisual) {
          const standalonePrefix = isInfographic ? 'Infografik Publik' : 'Poster Publik';
          await tx
            .update(contentPublications)
            .set({
              title: finalHeadline,
              excerpt: `${standalonePrefix}: ${finalHeadline}`,
              bodyContentMarkdown: `# ${finalHeadline}\n\n![${finalHeadline}](${finalPublicUrl})\n\n*Dipublikasikan melalui Studio Visual Polaris.*`,
              wordCount: 0,
              status: ContentStatus.DRAFT,
              generationCheckpoints: {
                taskType: isInfographic ? 'INFOGRAPHIC_ONLY' : 'POSTER_ONLY',
                visualFormat: isInfographic ? 'infographic' : 'poster',
                archetype: artCollage.archetype,
              },
              updatedAt: new Date(),
            })
            .where(eq(contentPublications.id, publicationId));
        }

        const currentMonth = new Date().toISOString().slice(0, 7);
        await tx
          .insert(tenantQuotaLedgers)
          .values({
            tenantId,
            billingCycleMonth: currentMonth,
            articleLimit: 0,
            articleUsed: 0,
            dalleLimit: 0,
            dalleUsed: 1,
            totalTokensConsumed: 0,
            estimatedCostUsd: '0.00000',
          })
          .onConflictDoUpdate({
            target: [tenantQuotaLedgers.tenantId, tenantQuotaLedgers.billingCycleMonth],
            set: {
              dalleUsed: sql`${tenantQuotaLedgers.dalleUsed} + 1`,
              updatedAt: new Date(),
            },
          });
      });

      if (criticLogged && finalPublicUrl) {
        await db
          .update(studioAiCriticLogs)
          .set({ finalImageUrl: finalPublicUrl })
          .where(
            and(
              eq(studioAiCriticLogs.publicationId, publicationId),
              eq(studioAiCriticLogs.jobId, jobId)
            )
          )
          .catch(() => null);
      }

      return {
        succeeded: true,
        publicUrl: finalPublicUrl,
        headline: finalHeadline,
        archetype: artCollage.archetype,
      };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`[StudioVisualSynthesizer] Kegagalan sintesis visual: ${message}`);
      return {
        succeeded: false,
        error: message,
      };
    }
  }
}
