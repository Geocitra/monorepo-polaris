/**
 * POLARIS Creative Poster Engine v2.0 - ART-COLLAGE POSTER PIPELINE
 *
 * Alur terpadu:
 * 1. Selector memilih archetype + blueprint referensi.
 * 2. ArtCollageDirector:
 *    - Sintesis copywriter kontekstual via LLM (headline, subhead, 3-5 points).
 *    - Compile image prompt deterministik berbasis ART_COLLAGE_DNA + variasi mutasi.
 *    - Membaca reference image (base64) dari disk jika ada.
 * 3. Imagen 3 generate poster art utuh (kertas, subjek kolase, visual, margin kosong).
 * 4. VisionLayoutLocator (Gemini Vision OCR):
 *    - Menganalisis gambar hasil render, mendeteksi zona teks kosong, warna background lokal,
 *      dan merekomendasikan koordinat box / layout Satori yang tepat.
 * 5. Composite Satori Zero-Box (HTML/CSS) -> SVG -> PNG (transparan, tanpa border/kotak).
 * 6. Sharp ink-blend overlay di atas base visual poster.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { GoogleImagenAdapter } from '../../adapters/google-imagen.adapter.js';
import { PosterBlueprintSelector } from '../selector.js';
import type { CreativePosterArchetype } from '../types.js';
import { isInfographicArchetype } from '@polaris/shared-types';
import {
  ART_COLLAGE_DNA,
  pickArtCollageMutation,
  seedFromString,
  synthesizeArtCollageCopy,
} from './art-collage-director.js';
import { DirectPosterPromptBuilder } from '../direct-poster-prompt.builder.js';
import { anchorFallbackLayout } from './vision-layout-locator.js';
import type { ArtCollagePosterResult, ArtCollageCopy } from './art-collage.types.js';

const REFERENCE_DIR_CANDIDATES = [
  process.env.POSTER_REFERENCE_DIR,
  path.resolve(process.cwd(), 'uploads/references/poster'),
  path.resolve(process.cwd(), '../uploads/references/poster'),
  path.resolve(process.cwd(), '../../uploads/references/poster'),
  path.resolve(process.cwd(), '../../../uploads/references/poster'),
  path.resolve(process.cwd(), 'uploads/references/infografis'),
  path.resolve(process.cwd(), '../uploads/references/infografis'),
  path.resolve(process.cwd(), '../../uploads/references/infografis'),
  path.resolve(process.cwd(), '../../../uploads/references/infografis'),
  path.resolve(process.cwd(), 'apps/web-dashboard/public/templates/infografis'),
  path.resolve(process.cwd(), '../apps/web-dashboard/public/templates/infografis'),
  path.resolve(process.cwd(), '../../apps/web-dashboard/public/templates/infografis'),
  path.resolve(process.cwd(), '../../../apps/web-dashboard/public/templates/infografis'),
  path.resolve(process.cwd(), 'apps/web-dashboard/public/templates/poster'),
  path.resolve(process.cwd(), '../apps/web-dashboard/public/templates/poster'),
  path.resolve(process.cwd(), '../../apps/web-dashboard/public/templates/poster'),
  path.resolve(process.cwd(), '../../../apps/web-dashboard/public/templates/poster'),
].filter((d): d is string => !!d);

async function loadStyleReference(
  referenceFile: string
): Promise<{ mimeType: string; base64: string } | undefined> {
  if (process.env.POSTER_STYLE_REFERENCE === 'off' || !referenceFile) return undefined;
  if (/^https?:\/\//i.test(referenceFile)) {
    try {
      const res = await fetch(referenceFile);
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        const mimeType = res.headers.get('content-type')?.split(';')[0] || 'image/jpeg';
        return { mimeType, base64: buf.toString('base64') };
      }
    } catch {}
  }
  for (const dir of REFERENCE_DIR_CANDIDATES) {
    try {
      const buf = await fs.readFile(path.join(dir, referenceFile));
      const ext = path.extname(referenceFile).toLowerCase();
      const mimeType = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
      return { mimeType, base64: buf.toString('base64') };
    } catch {
      // coba direktori berikutnya
    }
  }
  console.warn(`[ArtCollagePipeline] Referensi gaya "${referenceFile}" tidak ditemukan; lanjut tanpa referensi.`);
  return undefined;
}

export class ArtCollagePosterPipeline {
  private static readonly imageAdapter = new GoogleImagenAdapter();

  /**
   * Sintesis teks/copywriting saja tanpa memanggil generator gambar AI (untuk Revisi Parsial).
   */
  public static async synthesizeCopyOnly(params: {
    topic: string;
    groundedContextSummary?: string;
    archetype?: CreativePosterArchetype;
    tenantId?: string;
    userLockedCopy?: Partial<ArtCollageCopy>;
  }): Promise<ArtCollageCopy> {
    const copy = await synthesizeArtCollageCopy({
      topic: params.topic,
      groundedContext: params.groundedContextSummary,
      archetype: params.archetype,
      tenantId: params.tenantId,
    });
    return params.userLockedCopy
      ? {
        ...copy,
        ...params.userLockedCopy,
        headline: params.userLockedCopy.headline || copy.headline,
      }
      : copy;
  }

  public static async generate(params: {
    topic: string;
    groundedContextSummary?: string;
    forcedBlueprintId?: string;
    forcedArchetype?: CreativePosterArchetype;
    excludeBlueprintId?: string;
    tenantBrandHex?: string;
    tenantId?: string;
    /** Mis. jobId/publicationId: membuat mutasi reproducible untuk audit. */
    variationKey?: string;
    isInfographic?: boolean;
    candidateIndex?: number;
    remedyPrompt?: string;
    reuseCopy?: ArtCollageCopy;
    paletteOverride?: { accentHex: string; secondaryHex: string };
    styleDirection?: string;
    mustIncludeObjects?: string[];
    userLockedCopy?: Partial<ArtCollageCopy>;
    enableMultiPhotoCollage?: boolean;
    userStyleReference?: { mimeType: string; base64: string };
    userName?: string | null;
    customCopyText?: string | null;
    aspectRatio?: '3:4' | '4:5' | '1:1' | '9:16' | '16:9';
  }): Promise<ArtCollagePosterResult> {
    const blueprint = await PosterBlueprintSelector.selectBestBlueprintAsync({
      topic: params.topic,
      groundedContextSummary: params.groundedContextSummary,
      forcedBlueprintId: params.forcedBlueprintId,
      forcedArchetype: params.forcedArchetype,
      excludeBlueprintId: params.excludeBlueprintId,
      forcedBrandHex: params.paletteOverride?.accentHex || params.tenantBrandHex,
      isInfographic: params.isInfographic,
    });
    const archetype = blueprint.archetype;
    const dna = ART_COLLAGE_DNA[archetype];

    const seedKey = params.candidateIndex && params.candidateIndex > 1
      ? `${params.variationKey || Date.now()}:c${params.candidateIndex}:${archetype}`
      : `${params.variationKey || Date.now()}:${archetype}`;
    const seed = seedFromString(seedKey);
    const baseMutation = pickArtCollageMutation(archetype, seed, { topic: params.topic });
    const mutation = params.paletteOverride
      ? {
        ...baseMutation,
        palette: {
          ...baseMutation.palette,
          accentHex: params.paletteOverride.accentHex,
          secondaryHex: params.paletteOverride.secondaryHex,
        },
      }
      : baseMutation;

    const isInfographic = params.isInfographic || isInfographicArchetype(archetype);

    const loadedStyleReference = params.userStyleReference
      ? undefined
      : await loadStyleReference(blueprint.referenceFile);
    const styleReference = params.userStyleReference ?? loadedStyleReference;

    const copy: ArtCollageCopy = params.reuseCopy || {
      kicker: '',
      headline: params.topic.slice(0, 120),
      deck: '',
      points: [],
      closingLine: '',
      visualSubject: params.topic,
      ...(params.userLockedCopy || {}),
    };

    const imagePrompt = DirectPosterPromptBuilder.build({
      topic: params.topic,
      userName: params.userName,
      customCopyText: params.customCopyText,
      visualFormat: isInfographic ? 'infographic' : 'poster',
    });

    const image = await this.imageAdapter.generateArtCollage({
      prompt: imagePrompt,
      aspectRatio: params.aspectRatio || '3:4',
      tenantId: params.tenantId,
      styleReference,
    });

    const secondaryImageBuffers: Buffer[] = [];
    const layout = anchorFallbackLayout(mutation.anchor, dna.paperTone, isInfographic);

    return {
      imageBuffer: image.imageBuffer,
      secondaryImageBuffers: secondaryImageBuffers.length > 0 ? secondaryImageBuffers : undefined,
      imageMimeType: image.mimeType,
      archetype,
      blueprintId: blueprint.id,
      slotManifest: blueprint.slotManifest,
      referenceFile: blueprint.referenceFile,
      usedStyleReference: image.usedStyleReference,
      mutation,
      copy,
      layout,
      imagePrompt,
      imageProvider: image.provider,
    };
  }
}
