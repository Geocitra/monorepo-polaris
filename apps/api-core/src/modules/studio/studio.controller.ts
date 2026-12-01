import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards
} from '@nestjs/common';
import { StudioService } from './studio.service.js';
import { StudioMagicLayersService } from './services/studio-magic-layers.service.js';
import { PromptAutocompleteService } from '@polaris/ai-engine';
import {
  GenerateArticleRequestDto,
  UpdateDraftArticleDto,
  UploadArticleImageDto,
  PublishInfographicDto,
  ExtractPosterManifestDto,
  InpaintPosterDto,
  SavePosterLayersDto,
  UploadMagicLayerAssetDto,
} from './dto/studio.dto.js';
import { CurrentTenant, AuthenticatedTenantPayload } from '../../common/decorators/current-tenant.decorator.js';
import { SubscriptionGuard } from '../../common/guards/subscription.guard.js';
import { TokenCircuitBreakerGuard } from '../../common/guards/token-circuit-breaker.guard.js';
import { SkipRlsContext } from '../../common/decorators/skip-rls-context.decorator.js';
import { B2cAccessGuard } from '../../common/guards/b2c-access.guard.js';

@UseGuards(B2cAccessGuard)
@Controller('studio')
export class StudioController {
  constructor(
    private readonly studioService: StudioService,
    private readonly magicLayersService: StudioMagicLayersService,
  ) { }

  // Ekstraksi 100% Manifest Asli Poster (OCR AI Vision & Layout Tanpa Dummy)
  @Post('magic-layers/extract-manifest')
  @SkipRlsContext()
  @UseGuards(SubscriptionGuard, TokenCircuitBreakerGuard)
  @HttpCode(HttpStatus.OK)
  async extractManifest(
    @CurrentTenant() user: AuthenticatedTenantPayload,
    @Body() dto: ExtractPosterManifestDto,
  ) {
    return await this.magicLayersService.getOrExtractPosterManifest({
      ...dto,
      tenantId: user.tenantId,
    });
  }

  // Inpainting Latar Belakang AI (Menambal area kosong dengan pola tekstur sekitar solid)
  @Post('magic-layers/inpaint')
  @SkipRlsContext()
  @UseGuards(SubscriptionGuard, TokenCircuitBreakerGuard)
  @HttpCode(HttpStatus.OK)
  async inpaintMagicLayers(
    @CurrentTenant() user: AuthenticatedTenantPayload,
    @Body() dto: InpaintPosterDto,
  ) {
    return await this.magicLayersService.inpaintPosterBackground({
      ...dto,
      tenantId: user.tenantId,
    });
  }

  // Upload aset gambar/cutout editor ke Cloudinary/CDN agar layersJson tetap ringan
  @Post('magic-layers/upload-asset')
  @SkipRlsContext()
  @HttpCode(HttpStatus.OK)
  async uploadMagicLayerAsset(
    @CurrentTenant() user: AuthenticatedTenantPayload,
    @Body() dto: UploadMagicLayerAssetDto,
  ) {
    return await this.magicLayersService.uploadEditorAsset(user.tenantId, dto);
  }

  // Pengecualian: morning-briefing dapat dibaca anggota terdaftar tanpa error 403
  @Get('morning-briefing')
  @HttpCode(HttpStatus.OK)
  async getMorningBriefing(@CurrentTenant() user: AuthenticatedTenantPayload) {
    return await this.studioService.getMorningBriefing(user.tenantId);
  }

  // Rekomendasi Isu Hangat Dapil Dinamis berbasis AI (Gemini Flash Lite)
  @Get('trending-topics')
  @SkipRlsContext()
  @UseGuards(SubscriptionGuard, TokenCircuitBreakerGuard)
  @HttpCode(HttpStatus.OK)
  async getTrendingTopics(@CurrentTenant() user: AuthenticatedTenantPayload) {
    return await this.studioService.getTrendingDapilTopics(user.tenantId);
  }

  // Generate konten AI WAJIB memiliki status langganan ACTIVE (Bebas Kuota Unlimited)
  @Post('generate')
  @SkipRlsContext()
  @UseGuards(SubscriptionGuard, TokenCircuitBreakerGuard)
  @HttpCode(HttpStatus.ACCEPTED) // HTTP 202 Accepted: Non-blocking asynchronous task
  async generateContent(
    @CurrentTenant() user: AuthenticatedTenantPayload,
    @Body() dto: GenerateArticleRequestDto
  ) {
    return await this.studioService.generateNewContentPackage(user.tenantId, dto, user);
  }

  // Parafrase & Penyempurnaan Prompt Cerdas menggunakan Gemini Flash Lite (Ultra-Cepat & Hemat)
  @Post('refine-prompt')
  @SkipRlsContext()
  @UseGuards(SubscriptionGuard, TokenCircuitBreakerGuard)
  @HttpCode(HttpStatus.OK)
  async refinePrompt(
    @CurrentTenant() user: AuthenticatedTenantPayload,
    @Body()
    dto: {
      prompt: string;
      style?: 'poster' | 'infographic' | 'article_agenda' | 'poster_copy';
      dapilName?: string;
      memberName?: string;
      partyAffiliation?: string;
      commissionName?: string;
    }
  ) {
    return await this.studioService.refinePrompt(user.tenantId, dto);
  }

  @Post('prompt-autocomplete')
  @SkipRlsContext()
  @HttpCode(HttpStatus.OK)
  async autocompletePrompt(
    @CurrentTenant() user: AuthenticatedTenantPayload,
    @Body()
    dto: {
      prefix: string;
      mode?: string;
      regionName?: string;
      unitName?: string;
    }
  ) {
    return await PromptAutocompleteService.complete({
      prefix: dto.prefix || '',
      mode: dto.mode,
      scope: 'B2C',
      regionName: dto.regionName,
      unitName: dto.unitName,
      tenantId: user.tenantId,
    });
  }

  @Get('templates')
  @SkipRlsContext()
  @HttpCode(HttpStatus.OK)
  async listVisualTemplates(@Query('format') format?: 'poster' | 'infographic') {
    return await this.studioService.listVisualTemplates(format);
  }

  @Get('jobs/:jobId')
  @HttpCode(HttpStatus.OK)
  async checkJobStatus(
    @CurrentTenant() user: AuthenticatedTenantPayload,
    @Param('jobId') jobId: string
  ) {
    return await this.studioService.getJobStatus(jobId, user.tenantId);
  }

  @Get('articles')
  @HttpCode(HttpStatus.OK)
  async listArticles(@CurrentTenant() user: AuthenticatedTenantPayload) {
    return await this.studioService.listArticles(user.tenantId);
  }

  @Get('articles/:id')
  @HttpCode(HttpStatus.OK)
  async getArticleDetail(
    @CurrentTenant() user: AuthenticatedTenantPayload,
    @Param('id') id: string
  ) {
    return await this.studioService.getArticleDetail(user.tenantId, id);
  }

  @Post('articles/:id/poster/regenerate')
  @SkipRlsContext()
  @UseGuards(SubscriptionGuard, TokenCircuitBreakerGuard)
  @HttpCode(HttpStatus.ACCEPTED)
  async regeneratePoster(
    @CurrentTenant() user: AuthenticatedTenantPayload,
    @Param('id') id: string,
    @Body()
    dto?: {
      prompt?: string;
      visualFormat?: 'poster' | 'infographic';
      forcedBlueprintId?: string;
      forcedArchetype?: string;
      layoutVariant?: number;
      partialRevision?: boolean;
    }
  ) {
    return await this.studioService.regenerateArticlePoster(user.tenantId, id, dto?.prompt, {
      visualFormat: dto?.visualFormat,
      forcedBlueprintId: dto?.forcedBlueprintId,
      forcedArchetype: dto?.forcedArchetype,
      layoutVariant: dto?.layoutVariant,
      partialRevision: dto?.partialRevision,
    });
  }

  @Post('articles/:id/poster/save-layers')
  @SkipRlsContext()
  @UseGuards(SubscriptionGuard)
  @HttpCode(HttpStatus.OK)
  async savePosterLayers(
    @CurrentTenant() user: AuthenticatedTenantPayload,
    @Param('id') id: string,
    @Body() dto: SavePosterLayersDto
  ) {
    return await this.magicLayersService.saveEditedPosterLayers(user.tenantId, id, dto);
  }

  @Put('articles/:id')
  @UseGuards(SubscriptionGuard)
  @HttpCode(HttpStatus.OK)
  async updateDraft(
    @CurrentTenant() user: AuthenticatedTenantPayload,
    @Param('id') id: string,
    @Body() dto: UpdateDraftArticleDto
  ) {
    return await this.studioService.updateDraftArticle(user.tenantId, id, dto);
  }

  @Post('articles/:id/publish')
  @UseGuards(SubscriptionGuard)
  @HttpCode(HttpStatus.OK)
  async publishArticle(
    @CurrentTenant() user: AuthenticatedTenantPayload,
    @Param('id') id: string
  ) {
    return await this.studioService.publishArticle(user.tenantId, id, user);
  }

  @Post('articles/:id/unpublish')
  @UseGuards(SubscriptionGuard)
  @HttpCode(HttpStatus.OK)
  async unpublishArticle(
    @CurrentTenant() user: AuthenticatedTenantPayload,
    @Param('id') id: string
  ) {
    return await this.studioService.unpublishArticle(user.tenantId, id);
  }

  @Delete('articles/:id')
  @UseGuards(SubscriptionGuard)
  @HttpCode(HttpStatus.OK)
  async deleteArticle(
    @CurrentTenant() user: AuthenticatedTenantPayload,
    @Param('id') id: string
  ) {
    return await this.studioService.deleteArticle(user.tenantId, id);
  }

  @Post('upload-image')
  @UseGuards(SubscriptionGuard)
  @HttpCode(HttpStatus.CREATED)
  async uploadImage(
    @CurrentTenant() user: AuthenticatedTenantPayload,
    @Body() dto: UploadArticleImageDto
  ) {
    return await this.studioService.uploadArticleImage(user.tenantId, dto);
  }

  @Get('articles/:id/research')
  @HttpCode(HttpStatus.OK)
  async getArticleResearch(
    @CurrentTenant() user: AuthenticatedTenantPayload,
    @Param('id') id: string
  ) {
    return await this.studioService.getArticleResearchAuditTrail(user.tenantId, id);
  }

  @Post('articles/:id/research/sources')
  @UseGuards(SubscriptionGuard)
  @HttpCode(HttpStatus.CREATED)
  async addManualSource(
    @CurrentTenant() user: AuthenticatedTenantPayload,
    @Param('id') id: string,
    @Body() dto: { url: string; title: string; publisherName: string; notes?: string }
  ) {
    return await this.studioService.addManualResearchSource(user.tenantId, id, dto);
  }

  @Delete('articles/:id/research/sources/:sourceId')
  @UseGuards(SubscriptionGuard)
  @HttpCode(HttpStatus.OK)
  async deleteSource(
    @CurrentTenant() user: AuthenticatedTenantPayload,
    @Param('id') id: string,
    @Param('sourceId') sourceId: string
  ) {
    return await this.studioService.deleteResearchSource(user.tenantId, id, sourceId);
  }

  // ─── INFOGRAFIS AI PUBLISH & MANAGEMENT ENDPOINTS ───
  @Post('infographics/publish')
  @UseGuards(SubscriptionGuard)
  @HttpCode(HttpStatus.OK)
  async publishInfographic(
    @CurrentTenant() user: AuthenticatedTenantPayload,
    @Body() dto: PublishInfographicDto
  ) {
    return await this.studioService.publishInfographic(user.tenantId, dto, user);
  }

  @Post('infographics/:id/publish')
  @UseGuards(SubscriptionGuard)
  @HttpCode(HttpStatus.OK)
  async publishInfographicById(
    @CurrentTenant() user: AuthenticatedTenantPayload,
    @Param('id') id: string,
    @Body() dto: Partial<PublishInfographicDto>
  ) {
    return await this.studioService.publishInfographic(
      user.tenantId,
      { ...dto, publicationId: id } as PublishInfographicDto,
      user
    );
  }

  @Post('infographics/:id/unpublish')
  @UseGuards(SubscriptionGuard)
  @HttpCode(HttpStatus.OK)
  async unpublishInfographic(
    @CurrentTenant() user: AuthenticatedTenantPayload,
    @Param('id') id: string
  ) {
    return await this.studioService.unpublishInfographic(user.tenantId, id);
  }

  @Get('infographics')
  @HttpCode(HttpStatus.OK)
  async listInfographics(@CurrentTenant() user: AuthenticatedTenantPayload) {
    return await this.studioService.listInfographics(user.tenantId);
  }

  @Get('infographics/:id')
  @HttpCode(HttpStatus.OK)
  async getInfographicDetail(
    @CurrentTenant() user: AuthenticatedTenantPayload,
    @Param('id') id: string
  ) {
    return await this.studioService.getInfographicDetail(user.tenantId, id);
  }
}
