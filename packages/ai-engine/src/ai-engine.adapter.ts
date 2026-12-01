import {
  ILLMProviderPort,
  GenerateArticleParams,
  GeneratedArticleResult,
  GeneratedSocialPackResult,
  GenerateCivicAnswerParams,
  GeneratePublicConciergeParams,
  GeneratedConciergeResult,
} from '@polaris/core-domain';
import { InfographicDataSpecDto } from '@polaris/shared-types';
import { openaiClient, routerClient, isRouterEnabled, normalizeGeminiModel } from './client.js';
import { PromptTemplates } from './prompts.js';
import { PromptSanitizer } from './guardrails/prompt-sanitizer.js';
import { AiTelemetryService } from './telemetry/ai-telemetry.service.js';
import { TwoStageArticleEngine } from './two-stage-article.engine.js';
import {
  PosterBlueprintSelector,
  PosterPromptCompiler,
  CreativePosterArchetype,
  PreAnalyzedPosterBlueprint,
  CompiledPosterPrompt,
  ArtCollagePosterPipeline,
  ArtCollagePosterResult,
} from './creative-poster/index.js';
import { GoogleImagenAdapter } from './adapters/google-imagen.adapter.js';
import { Img2ImgPassAdapter, Img2ImgPassOptions, Img2ImgPassResult } from './adapters/img2img-pass.adapter.js';
import { getActiveImageProvider } from './config/image-provider.config.js';
import { MasterEditorialSanitizer } from './master-editorial-sanitizer.js';

export class OpenAIAIEngineAdapter implements ILLMProviderPort {
  private readonly googleImagenAdapter = new GoogleImagenAdapter();


  public async generatePublicConcierge(
    params: GeneratePublicConciergeParams
  ): Promise<GeneratedConciergeResult> {
    const inspection = PromptSanitizer.inspect(params.userMessage);

    // Jika tertolak oleh pre-inference guardrail, catat sebagai REFUSAL (0 token, 0 cost)
    if (!inspection.isValid) {
      const telemetry = AiTelemetryService.startTrace({
        operation: 'public-concierge-chat',
        channel: 'PUBLIC_CHAT',
        activityType: 'PUBLIC_CHAT_CONCIERGE',
        model: 'heuristic-guardrail',
        visitorIpHash: params.visitorIpHash,
        metadata: { rejectionReason: inspection.rejectionReason },
      });

      await telemetry.endTrace({
        inputTokens: 0,
        outputTokens: 0,
        status: 'REFUSAL',
        errorMessage: inspection.rejectionReason,
        outputPreview: inspection.preBakedReply,
      });

      return {
        reply: inspection.preBakedReply || 'Pertanyaan tidak dapat diproses.',
        suggestedAction: inspection.suggestedAction,
        isSafeRefusal: true,
        tokensUsed: 0,
        canonicalTraceId: telemetry.canonicalTraceId,
      };
    }

    const telemetry = AiTelemetryService.startTrace({
      operation: 'public-concierge-chat',
      channel: 'PUBLIC_CHAT',
      activityType: 'PUBLIC_CHAT_CONCIERGE',
      model: 'gpt-4o-mini',
      visitorIpHash: params.visitorIpHash,
      metadata: { rawInputLength: params.userMessage.length },
    });

    try {
      const historyContext = (params.history || [])
        .slice(-3)
        .map((h) => `${h.role === 'user' ? 'Pengunjung' : 'Asisten'}: ${h.content.slice(0, 150)}`)
        .join('\n');

      const systemPrompt = PromptTemplates.getPublicConciergePrompt(
        inspection.sanitizedText,
        historyContext
      );

      const response = await openaiClient.chat.completions.create({
        model: 'gpt-4o-mini',
        temperature: 0.25,
        max_tokens: 300,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: inspection.sanitizedText },
        ],
      });

      const reply = response.choices[0]?.message?.content?.trim() || '';
      const inputTokens = response.usage?.prompt_tokens || 0;
      const outputTokens = response.usage?.completion_tokens || 0;

      const isRefusal = reply.toLowerCase().includes('hanya dapat membantu menjawab pertanyaan seputar') ||
                        reply.toLowerCase().includes('diprogram khusus untuk memberikan informasi seputar');

      await telemetry.endTrace({
        inputTokens,
        outputTokens,
        status: isRefusal ? 'REFUSAL' : 'SUCCESS',
        outputPreview: reply,
      });

      return {
        reply,
        suggestedAction: inspection.suggestedAction,
        isSafeRefusal: isRefusal,
        tokensUsed: inputTokens + outputTokens,
        canonicalTraceId: telemetry.canonicalTraceId,
      };
    } catch (error: any) {
      await telemetry.endTrace({
        inputTokens: 0,
        outputTokens: 0,
        status: 'FAILED',
        errorMessage: error.message,
      });

      return {
        reply: 'Mohon maaf, sistem asisten POLARIS sedang mengalami antrean jaringan. Silakan segarkan halaman.',
        suggestedAction: 'NONE',
        isSafeRefusal: true,
        tokensUsed: 0,
        canonicalTraceId: telemetry.canonicalTraceId,
      };
    }
  }

  public async generateArticle(params: GenerateArticleParams): Promise<GeneratedArticleResult> {
    return TwoStageArticleEngine.execute(params);
  }

  public async generateDalleImage(
    englishPrompt: string,
    tenantId?: string,
    size: '1024x1792' | '1024x1024' | '1792x1024' = '1024x1792'
  ): Promise<{ temporaryImageUrl: string; canonicalTraceId: string }> {
    // Local dev mode (`AI_USE_ROUTER=true`): gunakan 9Router
    if (isRouterEnabled && routerClient) {
      const model = normalizeGeminiModel(process.env.GOOGLE_IMAGE_MODEL || 'gemini-3.1-flash-image');
      const telemetry = AiTelemetryService.startTrace({
        operation: '9router-image-generation',
        channel: 'WEB_STUDIO',
        activityType: 'STUDIO_INFOGRAPHIC_GENERATION',
        model,
        tenantId,
        metadata: { promptLength: englishPrompt.length, requestedSize: size },
      });

      try {
        console.log(`[AIEngineAdapter] Menghasilkan gambar via 9Router (${model})...`);
        const response = await routerClient.images.generate({
          model,
          prompt: `${englishPrompt}. Strict negative constraint: clean background, no text, no typography.`,
        });
        const b64 = response.data?.[0]?.b64_json;
        if (!b64) {
          throw new Error('9Router tidak mengembalikan data gambar yang valid.');
        }
        const temporaryImageUrl = `data:image/jpeg;base64,${b64}`;
        await telemetry.endTrace({
          inputTokens: 0,
          outputTokens: 0,
          status: 'SUCCESS',
          actualModel: model,
          imageCalls: 1,
          outputPreview: { temporaryImageUrl: temporaryImageUrl.slice(0, 100), model },
        });
        return {
          temporaryImageUrl,
          canonicalTraceId: telemetry.canonicalTraceId,
        };
      } catch (err: any) {
        await telemetry.endTrace({
          inputTokens: 0,
          outputTokens: 0,
          status: 'FAILED',
          errorMessage: err.message || String(err),
        });
        throw new Error(`[9RouterImageError] Gagal generate gambar via 9Router: ${err.message}`);
      }
    }

    // Production mode: gunakan OpenAI Images API langsung
    const preferredModel = process.env.OPENAI_IMAGE_MODEL || 'chatgpt-image-latest';
    const telemetry = AiTelemetryService.startTrace({
      operation: 'dalle-image-generation',
      channel: 'WEB_STUDIO',
      activityType: 'STUDIO_INFOGRAPHIC_GENERATION',
      model: preferredModel,
      tenantId,
      metadata: { promptLength: englishPrompt.length, requestedSize: size },
    });

    // Urutan model yang dicoba secara adaptif jika model utama tidak tersedia pada API key
    const candidateModels = [preferredModel];
    if (preferredModel !== 'chatgpt-image-latest') {
      candidateModels.push('chatgpt-image-latest');
    }
    if (preferredModel !== 'dall-e-3') {
      candidateModels.push('dall-e-3');
    }

    let lastError: Error | null = null;
    let activeModel = preferredModel;

    for (const modelToTry of candidateModels) {
      try {
        activeModel = modelToTry;

        let resolvedSize: any = size;
        if (modelToTry === 'chatgpt-image-latest') {
          if (size === '1024x1792') {
            resolvedSize = '1024x1536';
          } else if (size === '1792x1024') {
            resolvedSize = '1536x1024';
          } else {
            resolvedSize = '1024x1024';
          }
        }

        const requestParams: any = {
          model: modelToTry,
          prompt: englishPrompt,
          size: resolvedSize,
          n: 1,
        };

        if (modelToTry === 'dall-e-3') {
          requestParams.quality = 'standard';
        }

        const response = await openaiClient.images.generate(requestParams);
        const first = response.data?.[0];

        let temporaryImageUrl: string | undefined;
        if (first?.url) {
          temporaryImageUrl = first.url;
        } else if (first?.b64_json) {
          temporaryImageUrl = `data:image/png;base64,${first.b64_json}`;
        }

        if (!temporaryImageUrl) {
          throw new Error('AI Generator tidak mengembalikan URL atau data gambar yang valid.');
        }

        await telemetry.endTrace({
          inputTokens: 0,
          outputTokens: 0,
          status: 'SUCCESS',
          actualModel: activeModel,
          imageCalls: 1,
          outputPreview: { temporaryImageUrl: temporaryImageUrl.slice(0, 100), model: activeModel },
        });
        return {
          temporaryImageUrl,
          canonicalTraceId: telemetry.canonicalTraceId,
        };
      } catch (err: any) {
        lastError = err instanceof Error ? err : new Error(String(err));
        console.warn(`[AIEngineAdapter] Model ${modelToTry} gagal (${lastError.message}), mencoba fallback...`);
      }
    }

    await telemetry.endTrace({
      inputTokens: 0,
      outputTokens: 0,
      status: 'FAILED',
      errorMessage: lastError?.message || 'Semua model image generation gagal.',
    });
    throw new Error(`[AIEngineImageError] ${lastError?.message || 'Gagal menghasilkan gambar.'}`);
  }

  public async generateGoogleImagen(params: {
    prompt: string;
    aspectRatio?: '4:5' | '1:1' | '16:9' | '9:16' | '3:4' | '4:3';
    tenantId?: string;
    channel?: string;
    organizationId?: string;
    organizationUnitId?: string;
    activityType?: string;
    stylePromptSuffix?: string;
    imageNegativeAllow?: string[];
  }): Promise<{ temporaryImageUrl: string; canonicalTraceId: string }> {
    return await this.googleImagenAdapter.generateImage(params);
  }

  /**
   * generateCreativePosterBackground memilih template secara Constrained RNG,
   * mengompilasi prompt fotografi clean-art tanpa teks, dan menghasilkan background AI
   * menggunakan provider aktif (Google Imagen 3 atau OpenAI DALL-E) dengan failover otomatis.
   */
  public async generateCreativePosterBackground(params: {
    topic: string;
    groundedContextSummary?: string;
    compositionMode?: import('./creative-poster/types.js').SubjectCompositionMode;
    forcedArchetype?: CreativePosterArchetype;
    excludeBlueprintId?: string;
    tenantBrandHex?: string;
    tenantId?: string;
    telemetryContext?: {
      channel?: 'WEB_STUDIO' | 'INSTITUTIONAL_WORKSPACE';
      organizationId?: string;
      organizationUnitId?: string;
      activityType?: string;
    };
  }): Promise<{
    temporaryImageUrl: string;
    blueprint: PreAnalyzedPosterBlueprint;
    compiledPrompt: CompiledPosterPrompt;
    canonicalTraceId: string;
  }> {
    const blueprint = await PosterBlueprintSelector.selectBestBlueprintAsync({
      topic: params.topic,
      forcedArchetype: params.forcedArchetype,
      excludeBlueprintId: params.excludeBlueprintId,
      forcedBrandHex: params.tenantBrandHex,
    });

    const activeProvider = getActiveImageProvider();

    const compiledPrompt = await PosterPromptCompiler.compileScenePrompt({
      topic: params.topic,
      groundedContextSummary: params.groundedContextSummary,
      compositionMode: params.compositionMode,
      blueprint,
      tenantBrandHex: params.tenantBrandHex,
      imageProvider: activeProvider,
      tenantId: params.tenantId,
    });

    const targetSize =
      compiledPrompt.aspectRatio === '9:16' || compiledPrompt.aspectRatio === '4:5'
        ? '1024x1792'
        : '1024x1024';

    let imageResult: { temporaryImageUrl: string; canonicalTraceId: string };

    if (activeProvider === 'GOOGLE_IMAGEN') {
      try {
        console.log(
          `[AIEngineAdapter] Menghasilkan kanvas seni Layer 1 via Google Imagen 3 (aspek rasio: ${compiledPrompt.aspectRatio || '3:4'})...`
        );
        imageResult = await this.generateGoogleImagen({
          prompt: compiledPrompt.englishPrompt,
          aspectRatio: (compiledPrompt.aspectRatio as any) || '3:4',
          tenantId: params.tenantId,
          channel: params.telemetryContext?.channel,
          organizationId: params.telemetryContext?.organizationId,
          organizationUnitId: params.telemetryContext?.organizationUnitId,
          activityType: params.telemetryContext?.activityType,
          stylePromptSuffix: blueprint.scenePromptHint
            ? PosterPromptCompiler.sanitizeImageGenerationPrompt(blueprint.scenePromptHint)
            : undefined,
          imageNegativeAllow: blueprint.fixedConstraints?.imageNegativeAllow,
        });
      } catch (googleError: any) {
        console.error(
          `[AIEngineAdapter] Google Imagen / 9Router gagal (${googleError.message}). Failover OpenAI dinonaktifkan.`
        );
        throw googleError;
      }
    } else {
      console.log(
        `[AIEngineAdapter] Menghasilkan kanvas seni Layer 1 via 9Router (target size: ${targetSize})...`
      );
      imageResult = await this.generateGoogleImagen({
        prompt: compiledPrompt.englishPrompt,
        aspectRatio: (compiledPrompt.aspectRatio as any) || '3:4',
        tenantId: params.tenantId,
        channel: params.telemetryContext?.channel,
        organizationId: params.telemetryContext?.organizationId,
        organizationUnitId: params.telemetryContext?.organizationUnitId,
        activityType: params.telemetryContext?.activityType,
        stylePromptSuffix: blueprint.scenePromptHint
          ? PosterPromptCompiler.sanitizeImageGenerationPrompt(blueprint.scenePromptHint)
          : undefined,
        imageNegativeAllow: blueprint.fixedConstraints?.imageNegativeAllow,
      });
    }

    return {
      temporaryImageUrl: imageResult.temporaryImageUrl,
      blueprint,
      compiledPrompt,
      canonicalTraceId: imageResult.canonicalTraceId,
    };
  }

  /**
   * Pipeline Baru: ART-COLLAGE POSTER GENERATION
   * Alur: AI Copywriter (teks) + AI Image (kolase seni utuh) -> AI Vision Layout Locator
   *       -> Satori Zero-Box (transparan, tanpa kotak) -> Sharp Ink-Blend.
   */
  public async generateArtCollagePoster(params: {
    topic: string;
    groundedContextSummary?: string;
    forcedBlueprintId?: string;
    forcedArchetype?: CreativePosterArchetype;
    excludeBlueprintId?: string;
    tenantBrandHex?: string;
    tenantId?: string;
    variationKey?: string;
    isInfographic?: boolean;
    candidateIndex?: number;
    remedyPrompt?: string;
    reuseCopy?: any;
    paletteOverride?: { accentHex: string; secondaryHex: string };
    styleDirection?: string;
    mustIncludeObjects?: string[];
    userLockedCopy?: any;
    enableMultiPhotoCollage?: boolean;
    userStyleReference?: { mimeType: string; base64: string };
    userName?: string | null;
    customCopyText?: string | null;
    aspectRatio?: '3:4' | '4:5' | '1:1' | '9:16' | '16:9';
  }): Promise<ArtCollagePosterResult> {
    return ArtCollagePosterPipeline.generate(params);
  }

  public async synthesizeArtCollageCopyOnly(params: {
    topic: string;
    groundedContextSummary?: string;
    archetype?: CreativePosterArchetype;
    tenantId?: string;
    userLockedCopy?: any;
  }) {
    return ArtCollagePosterPipeline.synthesizeCopyOnly(params);
  }

  public async applyImg2ImgPass(params: Img2ImgPassOptions): Promise<Img2ImgPassResult> {
    return Img2ImgPassAdapter.executePass(params);
  }

  public async generateCivicAnswer(
    params: GenerateCivicAnswerParams
  ): Promise<{ answer: string; canonicalTraceId: string }> {
    const telemetry = AiTelemetryService.startTrace({
      operation: 'generate-civic-answer-grounded',
      channel: 'CIVIC_ASSISTANT',
      activityType: 'CIVIC_ASSISTANT_QUERY',
      model: 'gpt-4o-mini',
      tenantId: params.tenantId,
      visitorIpHash: params.visitorIpHash,
      metadata: { representative: params.representativeName, dapil: params.dapilName },
    });

    try {
      const systemPrompt = PromptTemplates.getCivicAssistantPrompt(
        params.groundedRegulations,
        params.representativeName,
        params.partyAffiliation,
        params.dapilName
      );

      const response = await openaiClient.chat.completions.create({
        model: 'gpt-4o-mini',
        temperature: 0.2,
        max_tokens: 300,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: params.citizenQuestion },
        ],
      });

      const answer = response.choices[0]?.message?.content?.trim() || '';
      const inputTokens = response.usage?.prompt_tokens || 0;
      const outputTokens = response.usage?.completion_tokens || 0;

      await telemetry.endTrace({
        inputTokens,
        outputTokens,
        status: 'SUCCESS',
        outputPreview: answer,
      });

      return {
        answer,
        canonicalTraceId: telemetry.canonicalTraceId,
      };
    } catch (error: any) {
      await telemetry.endTrace({
        inputTokens: 0,
        outputTokens: 0,
        status: 'FAILED',
        errorMessage: error.message,
      });

      throw new Error(`[AIEngineCivicAnswerError] Gagal menyusun respon warga: ${error.message}`);
    }
  }

  public async generateEmbedding(
    text: string,
    tenantId?: string
  ): Promise<{ embedding: number[]; canonicalTraceId: string }> {
    const cleanText = text.trim();
    if (!cleanText) {
      throw new Error('[EmbeddingError] Teks input untuk embedding tidak boleh kosong.');
    }

    const telemetry = AiTelemetryService.startTrace({
      operation: 'text-embedding-rag',
      model: 'text-embedding-3-small',
      tenantId,
      metadata: { textLength: cleanText.length },
    });

    try {
      const response = await openaiClient.embeddings.create({
        model: 'text-embedding-3-small',
        input: cleanText,
      });

      const embedding = response.data[0]?.embedding;
      if (!embedding || embedding.length !== 1536) {
        throw new Error('Dimensi embedding yang dikembalikan tidak sesuai.');
      }

      await telemetry.endTrace({
        inputTokens: response.usage.total_tokens,
        outputTokens: 0,
        status: 'SUCCESS',
        outputPreview: { dimensions: embedding.length },
      });

      return {
        embedding,
        canonicalTraceId: telemetry.canonicalTraceId,
      };
    } catch (error: any) {
      await telemetry.endTrace({
        inputTokens: 0,
        outputTokens: 0,
        status: 'FAILED',
        errorMessage: error.message,
      });

      throw new Error(`[AIEngineEmbeddingError] Gagal menghasilkan embedding: ${error.message}`);
    }
  }

  public async generateInfographicSpec(articleContent: string, tenantId?: string): Promise<InfographicDataSpecDto> {
    const telemetry = AiTelemetryService.startTrace({
      operation: 'generate-infographic-spec',
      channel: 'WEB_STUDIO',
      activityType: 'STUDIO_INFOGRAPHIC_GENERATION',
      model: 'gpt-4o-mini',
      tenantId,
      metadata: { contentLength: articleContent.length },
    });

    try {
      const response = await openaiClient.chat.completions.create({
        model: 'gpt-4o-mini',
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: PromptTemplates.getInfographicSystemPrompt() },
          { role: 'user', content: `Artikel rujukan:\n\n${articleContent}` },
        ],
      });

      const rawContent = response.choices[0]?.message?.content || '{}';
      const parsed = JSON.parse(rawContent) as InfographicDataSpecDto;

      await telemetry.endTrace({
        inputTokens: response.usage?.prompt_tokens || 0,
        outputTokens: response.usage?.completion_tokens || 0,
        status: 'SUCCESS',
        outputPreview: { headline: parsed.headline },
      });

      return parsed;
    } catch (error: any) {
      await telemetry.endTrace({
        inputTokens: 0,
        outputTokens: 0,
        status: 'FAILED',
        errorMessage: error.message,
      });
      throw error;
    }
  }

  public async generateDallePrompt(infographicSpec: InfographicDataSpecDto): Promise<string> {
    return PromptTemplates.getDalleVisualPrompt(infographicSpec.headline, infographicSpec.policyTakeaway);
  }

  public async generateSocialSnippets(
    articleContent: string,
    tenantId?: string,
    telemetryContext?: {
      channel?: 'WEB_STUDIO' | 'INSTITUTIONAL_WORKSPACE';
      organizationId?: string;
      organizationUnitId?: string;
      activityType?: string;
    }
  ): Promise<GeneratedSocialPackResult> {
    const telemetry = AiTelemetryService.startTrace({
      operation: 'generate-social-snippets',
      channel: telemetryContext?.channel || 'WEB_STUDIO',
      organizationId: telemetryContext?.organizationId,
      organizationUnitId: telemetryContext?.organizationUnitId,
      activityType: telemetryContext?.activityType || 'STUDIO_ARTICLE_GENERATION',
      model: 'gpt-4o-mini',
      tenantId,
      metadata: { contentLength: articleContent.length },
    });

    try {
      const response = await openaiClient.chat.completions.create({
        model: 'gpt-4o-mini',
        temperature: 0.4,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: PromptTemplates.getSocialSnippetSystemPrompt() },
          { role: 'user', content: `Artikel rujukan:\n\n${articleContent}` },
        ],
      });

      const parsed = JSON.parse(response.choices[0]?.message?.content || '{}') as GeneratedSocialPackResult;
      const result: GeneratedSocialPackResult = {
        instagramCaption: MasterEditorialSanitizer.sanitize(parsed.instagramCaption || ''),
        twitterThreads: (parsed.twitterThreads || []).map((t) =>
          MasterEditorialSanitizer.sanitize(t || '')
        ),
        whatsappBroadcast: MasterEditorialSanitizer.sanitize(parsed.whatsappBroadcast || ''),
      };

      await telemetry.endTrace({
        inputTokens: response.usage?.prompt_tokens || 0,
        outputTokens: response.usage?.completion_tokens || 0,
        status: 'SUCCESS',
        outputPreview: {
          instagramLength: result.instagramCaption.length,
          threadsCount: result.twitterThreads.length,
        },
      });

      return result;
    } catch (error: any) {
      await telemetry.endTrace({
        inputTokens: 0,
        outputTokens: 0,
        status: 'FAILED',
        errorMessage: error.message,
      });
      throw error;
    }
  }

  public async performVisionOCR(params: {
    base64Data: string;
    mimeType: string;
    fileName: string;
    tenantId?: string;
  }): Promise<string> {
    const telemetry = AiTelemetryService.startTrace({
      operation: 'openai-vision-ocr',
      channel: 'WEB_STUDIO',
      activityType: 'VISION_OCR',
      model: 'gpt-4o',
      tenantId: params.tenantId,
      metadata: { fileName: params.fileName, mimeType: params.mimeType },
    });

    try {
      const imageUrl = params.base64Data.startsWith('data:')
        ? params.base64Data
        : `data:${params.mimeType};base64,${params.base64Data}`;

      const response = await openaiClient.chat.completions.create({
        model: 'gpt-4o',
        temperature: 0.1,
        max_tokens: 2000,
        messages: [
          {
            role: 'system',
            content: 'Ekstrak seluruh teks dan data tabel dari dokumen lampiran ke dalam format Markdown rapi.',
          },
          {
            role: 'user',
            content: [
              { type: 'text', text: `Transkripsikan isi dokumen "${params.fileName}":` },
              { type: 'image_url', image_url: { url: imageUrl, detail: 'high' } },
            ],
          },
        ],
      });

      const extractedText = response.choices[0]?.message?.content || 'Tidak ada teks yang terdeteksi.';

      await telemetry.endTrace({
        inputTokens: response.usage?.prompt_tokens || 0,
        outputTokens: response.usage?.completion_tokens || 0,
        status: 'SUCCESS',
        outputPreview: { extractedLength: extractedText.length },
      });

      return extractedText;
    } catch (error: any) {
      await telemetry.endTrace({
        inputTokens: 0,
        outputTokens: 0,
        status: 'FAILED',
        errorMessage: error.message,
      });
      throw error;
    }
  }
}
