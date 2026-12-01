import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { isInfographicArchetype } from '@polaris/shared-types';
import { BrowserSingleton } from './browser-singleton.js';
import { ChromiumFontFace } from './chromium-font-face.js';
import type { PosterLayerManifest } from './poster-layer-manifest.js';
import { PosterColorHarmonizer, isColorDark } from './poster-color-harmonizer.js';
import { renderPosterArchetypeLayout } from './chromium-poster-layouts.js';
import { renderParametricPosterFromManifest } from './parametric-slot-renderer.js';
import { renderInfographicArchetypeLayout, extractInfographicPhotoSlots } from './infographic-archetype-layouts.js';
import {
  esc,
  safeHex,
  FIXED_POSTER_WIDTH,
  FIXED_POSTER_HEIGHT,
  FIXED_POSTER_ASPECT_RATIO,
  type ChromiumPosterPoint,
  type ChromiumPosterStat,
  type ChromiumPosterChartSlice,
  type ChromiumPosterChartData,
  type ChromiumPosterCopy,
  type ChromiumPosterBox,
  type ChromiumPosterComposeParams,
  type ChromiumPosterComposeResult,
} from './compositor-types.js';

export {
  FIXED_POSTER_WIDTH,
  FIXED_POSTER_HEIGHT,
  FIXED_POSTER_ASPECT_RATIO,
  type ChromiumPosterPoint,
  type ChromiumPosterStat,
  type ChromiumPosterChartSlice,
  type ChromiumPosterChartData,
  type ChromiumPosterCopy,
  type ChromiumPosterBox,
  type ChromiumPosterComposeParams,
  type ChromiumPosterComposeResult,
};
function getInfographicCleanPaperCss(archetype: string | undefined, isLightPaper: boolean): string {
  switch (archetype) {
    case 'INFOGRAPHIC_PUNK_ZINE':
      return isLightPaper
        ? 'background-color: #F8FAFC; background-image: radial-gradient(rgba(15,23,42,0.06) 1px, transparent 1px); background-size: 16px 16px;'
        : 'background-color: #09090B; background-image: radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px); background-size: 16px 16px;';
    case 'INFOGRAPHIC_HERITAGE_EDITORIAL':
      return isLightPaper
        ? 'background-color: #F6F1E7; background-image: linear-gradient(180deg, rgba(153,27,27,0.03) 0%, rgba(246,241,231,0) 30%);'
        : 'background-color: #1C1917;';
    case 'INFOGRAPHIC_INDIGENOUS_ADVOCACY':
      return isLightPaper
        ? 'background-color: #FDF6E3; background-image: radial-gradient(circle at 80% 20%, rgba(180,83,9,0.06), transparent 55%);'
        : 'background-color: #1C1917;';
    case 'INFOGRAPHIC_CLASSICAL_MONUMENT':
    case 'INFOGRAPHIC_HISTORICAL_EXPEDITION':
      return isLightPaper
        ? 'background-color: #F5EBD6; background-image: radial-gradient(circle at 50% 45%, rgba(146,64,14,0.05), rgba(214,193,155,0.22));'
        : 'background-color: #1C1917;';
    case 'INFOGRAPHIC_RETRO_SUNBURST':
      return isLightPaper
        ? 'background-color: #FFF7ED; background-image: repeating-conic-gradient(from 0deg at 30% 45%, rgba(234,88,12,0.04) 0deg 12deg, transparent 12deg 24deg);'
        : 'background-color: #2A1205;';
    case 'INFOGRAPHIC_ADVOCACY_PILLARS':
      return 'background-color: #B45309; background-image: radial-gradient(circle at 70% 40%, rgba(251,191,36,0.18), rgba(154,52,18,0.88));';
    case 'INFOGRAPHIC_EDITORIAL_COLLAGE':
      return isLightPaper ? 'background-color: #F4EFE6;' : 'background-color: #0F172A;';
    case 'INFOGRAPHIC_VISIONARY_TIMELINE':
      return isLightPaper ? 'background-color: #F8FAFC;' : 'background-color: #0F172A;';
    default:
      return isLightPaper ? 'background-color: #F8F6F0;' : 'background-color: #0F172A;';
  }
}

export class ChromiumPosterCompositor {
  public static async compose(
    params: ChromiumPosterComposeParams
  ): Promise<ChromiumPosterComposeResult> {
    const {
      canvasBuffer,
      copy,
      zones,
      palette = {},
      signature = 'POLARIS // REPUBLIK INDONESIA',
      editionTag = 'POLARIS // EDISI KHUSUS',
      headerTag,
      badgeTag,
      textToneHint,
      archetype,
    } = params;

    // 0. Auto-Trim White Mockup Margins: Pastikan kanvas selalu 100% FULL-BLEED tanpa border putih
    let effectiveCanvasBuffer = canvasBuffer;
    try {
      const origMeta = await sharp(canvasBuffer).metadata();
      if (origMeta.width && origMeta.height) {
        const trimmed = await sharp(canvasBuffer)
          .trim({ background: { r: 255, g: 255, b: 255 }, threshold: 30 })
          .toBuffer({ resolveWithObject: true });
        if (
          origMeta.width - trimmed.info.width > 15 ||
          origMeta.height - trimmed.info.height > 15
        ) {
          // Crop 6px ke dalam untuk membersihkan sisa drop shadow, fringe putih, atau mockup border
          const cropInset = 6;
          const cropW = Math.max(10, trimmed.info.width - cropInset * 2);
          const cropH = Math.max(10, trimmed.info.height - cropInset * 2);
          effectiveCanvasBuffer = await sharp(trimmed.data)
            .extract({ left: cropInset, top: cropInset, width: cropW, height: cropH })
            .resize(1080, 1350, { fit: 'cover' })
            .webp({ quality: 95 })
            .toBuffer();
        }
      }
    } catch {
      // Fallback aman ke canvasBuffer asli
    }

    // 1. Deteksi Luminansi Rata-rata Kanvas menggunakan Sharp
    const [stats, meta] = await Promise.all([
      sharp(effectiveCanvasBuffer).stats(),
      sharp(effectiveCanvasBuffer).metadata(),
    ]);
    const [r, g, b] = stats.channels.map((c) => c.mean);
    const luminance = 0.299 * r + 0.587 * g + 0.114 * b;

    const isLightPaper = textToneHint
      ? textToneHint === 'DARK'
      : luminance > 135;

    const isInfographic = isInfographicArchetype(archetype);
    const blendModeUsed: 'multiply' | 'normal' = isInfographic
      ? 'normal'
      : isLightPaper
        ? 'multiply'
        : 'normal';

    const primaryColor = isLightPaper ? '#111827' : '#FFFFFF';
    const accentColor = safeHex(palette.accentHex, isLightPaper ? '#DC2626' : '#FBBF24');
    const secondaryColor = safeHex(palette.secondaryHex, isLightPaper ? '#334155' : '#E2E8F0');
    const textShadow = isLightPaper
      ? 'none'
      : '0 2px 14px rgba(0, 0, 0, 0.85), 0 1px 3px rgba(0, 0, 0, 0.9)';

    // Bounding Box Koordinat Aman dari AI Vision (persen -> pixel)
    const hl = zones.headline || { x: 0.08, y: 0.06, w: 0.84, h: 0.18 };
    const bd = zones.body || { x: 0.08, y: 0.26, w: 0.84, h: 0.28 };
    const ft = zones.footer || { x: 0.08, y: 0.88, w: 0.84, h: 0.07 };

    const hlTop = Math.round(hl.y * 1350);
    const hlLeft = Math.round(hl.x * 1080);
    const hlWidth = Math.round(hl.w * 1080);

    const bdLeft = Math.round(bd.x * 1080);
    const bdWidth = Math.round(bd.w * 1080);

    const ftTop = isInfographic ? 1250 : Math.round(ft.y * 1350);
    const ftLeft = isInfographic ? 54 : Math.round(ft.x * 1080);
    const ftWidth = isInfographic ? 972 : Math.round(ft.w * 1080);

    // Unified Editorial Column bounds (mencegah collision antar elemen 100%):
    let flowLeft = Math.max(40, Math.min(hlLeft, bdLeft));
    let flowTop = isInfographic
      ? (hl.y >= 0.35 ? Math.min(hlTop, 600) : Math.max(70, hlTop))
      : Math.max(105, hlTop);

    let rawFlowWidth = Math.round(Math.max(hlWidth, bdWidth));
    if (isInfographic && rawFlowWidth > 700) {
      // Infografis top/bottom: beri ruang lebar simetris dan lega
      flowLeft = Math.min(flowLeft, 54);
      rawFlowWidth = Math.max(rawFlowWidth, 972);
    }
    const safeFlowWidth = Math.min(rawFlowWidth, 1040 - flowLeft);
    const flowMaxHeight = isInfographic
      ? Math.max(620, ftTop - flowTop - 15)
      : Math.max(250, ftTop - flowTop - 20);

    // Dynamic Font Sizing berdasarkan panjang judul
    const headlineText = (copy.headline || 'ADVOKASI PUBLIK').toUpperCase();
    const titleFontSize = isInfographic
      ? (headlineText.length > 28 ? 48 : headlineText.length > 18 ? 58 : 68)
      : (headlineText.length > 28 ? 64 : headlineText.length > 18 ? 76 : 90);

    const bgMime =
      meta.format === 'png' ? 'image/png' : meta.format === 'jpeg' ? 'image/jpeg' : 'image/webp';
    const bgBase64 = `data:${bgMime};base64,${effectiveCanvasBuffer.toString('base64')}`;
    const fontFaceCss = await ChromiumFontFace.getCss();
    const currentYear = new Date().getFullYear();
    const resolvedBadgeTag = badgeTag || `TELAAH PUBLIK // ${currentYear}`;

    // Bangun poin-poin HTML dan CSS dinamis adaptif terhadap arketipe
    let mainContentHtml = '';
    let customLayoutCss = '';

    if (isInfographic) {
      const photoSlots: [string, string, string, string] | undefined =
        archetype === 'INFOGRAPHIC_CHRONICLE_GRID' || archetype === 'INFOGRAPHIC_RADIAL_CLOCK'
          ? await extractInfographicPhotoSlots(effectiveCanvasBuffer, bgBase64, params.secondaryCanvasBuffers)
          : archetype !== 'INFOGRAPHIC_NARRATIVE_WAVE'
            ? [bgBase64, bgBase64, bgBase64, bgBase64]
            : undefined;

      const infoLayout = renderInfographicArchetypeLayout({
        layoutVariant: params.layoutVariant,
        archetype,
        copy,
        headlineText,
        primaryColor,
        accentColor,
        secondaryColor,
        isLightPaper,
        textShadow,
        currentYear,
        bgBase64,
        photoSlots,
        signature: params.signature,
        editionTag: params.editionTag,
        headerTag: params.headerTag,
      });
      mainContentHtml = infoLayout.html;
      customLayoutCss = infoLayout.css;
    } else if (params.slotManifest?.slots) {
      const posterLayout = renderParametricPosterFromManifest({
        slotManifest: params.slotManifest,
        copy,
        headlineText,
        primaryColor,
        accentColor,
        secondaryColor,
        isLightPaper,
        textShadow,
        currentYear,
        signature: params.signature,
        editionTag: params.editionTag,
        headerTag: params.headerTag,
        secondaryCanvasBuffers: params.secondaryCanvasBuffers,
      });
      mainContentHtml = posterLayout.html;
      customLayoutCss = posterLayout.css;
    } else {
      const posterLayout = renderPosterArchetypeLayout({
        archetype,
        layoutVariant: params.layoutVariant,
        copy,
        headlineText,
        primaryColor,
        accentColor,
        secondaryColor,
        isLightPaper,
        textShadow,
        flowTop,
        flowLeft,
        safeFlowWidth,
        flowMaxHeight,
        titleFontSize,
        currentYear,
      });
      mainContentHtml = posterLayout.html;
      customLayoutCss = posterLayout.css;
    }

    const useCleanPaperBackdrop =
      isInfographic &&
      archetype !== 'INFOGRAPHIC_NARRATIVE_WAVE' &&
      archetype !== 'INFOGRAPHIC_CHRONICLE_GRID' &&
      archetype !== 'INFOGRAPHIC_RADIAL_CLOCK';

    const isParametricPoster = !isInfographic && Boolean(params.slotManifest?.slots);
    const effectiveBlendMode = isParametricPoster ? 'normal' : blendModeUsed;

    const bodyBackgroundCss = useCleanPaperBackdrop
      ? getInfographicCleanPaperCss(archetype, isLightPaper)
      : `background-image: url('${bgBase64}');\n      background-size: cover;\n      background-position: center;`;

    const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <style>
    ${fontFaceCss}

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      width: 1080px;
      height: 1350px;
      overflow: hidden;
      position: relative;
      ${bodyBackgroundCss}
      font-family: 'Plus Jakarta Sans', sans-serif;
      -webkit-font-smoothing: antialiased;
    }

    /* Container Tipografi Zero-Box: Tinta Meresap Langsung ke Kertas */
    .ink-layer {
      position: absolute;
      top: 0;
      left: 0;
      width: 1080px;
      height: 1350px;
      mix-blend-mode: ${effectiveBlendMode};
      pointer-events: none;
    }

    /* Top Running Header / Edition Tag */
    .edition-tag {
      position: absolute;
      top: ${archetype === 'INFOGRAPHIC_HISTORICAL_EXPEDITION' ? '14px' : (archetype === 'INFOGRAPHIC_NARRATIVE_WAVE' ? '16px' : (isInfographic ? '24px' : '36px'))};
      left: ${archetype === 'INFOGRAPHIC_HISTORICAL_EXPEDITION' ? '330px' : (isInfographic ? '48px' : '86px')};
      right: ${isInfographic ? '48px' : '86px'};
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 2px;
      color: ${archetype === 'INFOGRAPHIC_NARRATIVE_WAVE' ? '#0F172A' : (isInfographic ? '#FFFFFF' : (isLightPaper ? '#0F172A' : '#FFFFFF'))};
      text-transform: uppercase;
      z-index: 20;
    }

    ${customLayoutCss}

    /* Footer Zone */
    .footer-zone {
      position: absolute;
      top: ${ftTop}px;
      left: ${ftLeft}px;
      width: ${ftWidth}px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: ${isInfographic ? 'rgba(11, 15, 25, 0.94)' : (isLightPaper ? 'rgba(255, 255, 255, 0.95)' : 'rgba(15, 23, 42, 0.92)')};
      border: 1px solid ${isInfographic ? `${accentColor}55` : (isLightPaper ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.12)')};
      border-radius: 6px;
      padding: 8px 18px;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
      backdrop-filter: blur(8px);
      z-index: 20;
    }

    .signature-title {
      font-family: 'Bebas Neue', sans-serif;
      font-size: 22px;
      letter-spacing: 1.5px;
      color: ${isInfographic ? '#FFFFFF' : (isLightPaper ? '#0F172A' : '#FFFFFF')};
    }

    .footer-year {
      font-family: 'Bebas Neue', sans-serif;
      font-size: 24px;
      letter-spacing: 2px;
      color: ${accentColor};
    }

    /* Master Paper Grain Overlay (Menghilangkan kesan plastik pada kotak HTML) */
    .master-noise-overlay {
      position: absolute;
      top: 0;
      left: 0;
      width: 1080px;
      height: 1350px;
      pointer-events: none;
      mix-blend-mode: multiply;
      z-index: 99;
    }
  </style>
</head>
<body>
  <!-- Master Paper Grain & Fiber Noise Overlay (Bakes into every card, text, and photo) -->
  <svg class="master-noise-overlay" width="1080" height="1350" xmlns="http://www.w3.org/2000/svg">
    <filter id="paperGrain">
      <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" stitchTiles="stitch" />
      <feColorMatrix type="matrix" values="0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0 0 0 1 0" />
    </filter>
    <rect width="100%" height="100%" filter="url(#paperGrain)" opacity="0.035" />
  </svg>

  <div class="ink-layer">
    <div class="edition-tag">
      <span style="color: ${accentColor}; font-weight: 900; background: ${archetype === 'INFOGRAPHIC_NARRATIVE_WAVE' ? 'rgba(255,255,255,0.85)' : 'transparent'}; padding: ${archetype === 'INFOGRAPHIC_NARRATIVE_WAVE' ? '2px 8px' : '0'}; border-radius: 3px;">${esc(editionTag)}</span>
      <span style="color: ${archetype === 'INFOGRAPHIC_NARRATIVE_WAVE' ? '#0F172A' : (isLightPaper ? '#475569' : '#CBD5E1')}; font-weight: 800; background: ${archetype === 'INFOGRAPHIC_NARRATIVE_WAVE' ? 'rgba(255,255,255,0.85)' : 'transparent'}; padding: ${archetype === 'INFOGRAPHIC_NARRATIVE_WAVE' ? '2px 8px' : '0'}; border-radius: 3px;">${esc(headerTag || 'DOKUMEN ANALISIS PUBLIK')}</span>
    </div>

    ${mainContentHtml}

    <div class="footer-zone">
      <div class="signature-title">${esc(signature)}</div>
      <div class="footer-year">${currentYear}</div>
    </div>
  </div>

  <script>
    (function() {
      function fitEditorialFlow() {
        const flow = document.querySelector('.editorial-flow-zone');
        if (!flow) return;
        flow.style.transform = 'none';
        flow.style.width = '${safeFlowWidth}px';

        const maxH = ${flowMaxHeight};
        const baseW = ${safeFlowWidth};
        if (flow.scrollHeight > maxH) {
          const ratio = Math.max(0.65, (maxH / flow.scrollHeight) * 0.98);
          flow.style.transform = 'scale(' + ratio + ')';
          flow.style.transformOrigin = 'top left';
          flow.style.width = (baseW / ratio) + 'px';
        }
      }
      fitEditorialFlow();
      if (document.fonts) {
        document.fonts.ready.then(fitEditorialFlow);
      }
    })();
  </script>
</body>
</html>`;

    // 2. Render melalui Singleton Chromium Ephemeral Context
    const { buffer: renderedWebpBuffer, layoutManifest } = await BrowserSingleton.renderHtmlWithLayers(html, {
      width: 1080,
      height: 1350,
      quality: 90,
    });

    return {
      buffer: renderedWebpBuffer,
      sizeBytes: renderedWebpBuffer.length,
      detectedLuminance: luminance,
      blendModeUsed,
      layoutManifest: layoutManifest || null,
    };
  }
}

