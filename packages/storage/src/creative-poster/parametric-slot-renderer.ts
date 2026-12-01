import { esc, safeHex, FIXED_POSTER_WIDTH, FIXED_POSTER_HEIGHT, type ChromiumPosterCopy } from './compositor-types.js';

export interface ParametricPosterRenderParams {
  slotManifest: any;
  copy: ChromiumPosterCopy;
  headlineText: string;
  primaryColor: string;
  accentColor: string;
  secondaryColor: string;
  isLightPaper: boolean;
  textShadow: string;
  currentYear: number;
  signature?: string;
  headerTag?: string;
  editionTag?: string;
  secondaryCanvasBuffers?: Buffer[];
}

function getPhotoTreatmentCss(treatment?: string): string {
  switch (treatment) {
    case 'BW_HALFTONE_CUTOUT':
      return 'filter: grayscale(100%) contrast(1.22);';
    case 'DUOTONE_RED_BLACK':
      return 'filter: grayscale(100%) contrast(1.3) sepia(35%) hue-rotate(-35deg) saturate(1.8);';
    case 'VINTAGE_WARM':
      return 'filter: sepia(25%) contrast(1.08) saturate(0.92);';
    default:
      return '';
  }
}

/**
 * Parametric 1-to-1 Blueprint Renderer:
 * Merender layout poster langsung berdasarkan koordinat & token di slotManifest
 * milik masing-masing dari 22 blueprint poster (atau blueprint dinamis dari DB).
 */
export function renderParametricPosterFromManifest(
  params: ParametricPosterRenderParams
): { html: string; css: string } {
  const {
    slotManifest,
    copy,
    headlineText,
    primaryColor,
    accentColor,
    secondaryColor,
    isLightPaper,
    textShadow,
    signature,
    headerTag,
    editionTag,
    secondaryCanvasBuffers,
  } = params;

  const slots = slotManifest?.slots || {};
  const W = FIXED_POSTER_WIDTH;
  const H = FIXED_POSTER_HEIGHT;

  const headlineSlot = slots.headlineBlock || { x: 0.08, y: 0.08, w: 0.84, fontSizePx: 88 };
  const quoteSlot = slots.quoteStatement || { x: 0.08, y: 0.72, w: 0.84, fontSizePx: 20 };
  const memberSlot = slots.memberIdentity || { x: 0.08, y: 0.89, w: 0.55 };

  const hX = Math.round((headlineSlot.x ?? 0.08) * W);
  const hY = Math.round((headlineSlot.y ?? 0.08) * H);
  const hW = Math.round((headlineSlot.w ?? 0.84) * W);
  const hFont = esc(headlineSlot.fontFamily || 'Bebas Neue');
  const hSize = Math.min(100, Math.max(46, Number(headlineSlot.fontSizePx) || 78));
  // Adaptif terhadap luminansi aktual gambar: jangan pernah taruh teks gelap di atas kanvas gelap!
  const hColor = isLightPaper
    ? safeHex(headlineSlot.textColor, '#0F172A')
    : '#FFFFFF';
  const hAlign = headlineSlot.textAlign || 'left';
  const hTransform = headlineSlot.isUppercase !== false ? 'uppercase' : 'none';

  const qX = Math.round((quoteSlot.x ?? 0.08) * W);
  const rawQY = Math.round((quoteSlot.y ?? 0.72) * H);
  // Pastikan body zone tidak pernah menabrak headline (estimasi tinggi headline ~210px)
  const qY =
    rawQY >= hY - 40 && rawQY <= hY + 220
      ? (hY > 520 ? 110 : Math.min(820, hY + 240))
      : Math.min(rawQY, 840);
  const qMaxH = Math.max(180, Math.min(340, 1200 - qY));
  const qW = Math.round((quoteSlot.w ?? 0.84) * W);
  const qSize = Math.min(24, Math.max(15, Number(quoteSlot.fontSizePx) || 19));
  const qColor = isLightPaper ? '#1E293B' : '#F8FAFC';
  const pointLabelColor = isLightPaper ? '#0F172A' : '#FFFFFF';
  const pointTextColor = isLightPaper ? '#334155' : '#E2E8F0';
  const effectiveShadow = isLightPaper
    ? '0 1px 2px rgba(255,255,255,0.9), 0 0 12px rgba(255,255,255,0.75)'
    : '0 2px 10px rgba(0,0,0,0.92), 0 0 22px rgba(0,0,0,0.75)';
  const effectiveAccent = isLightPaper ? accentColor : '#FBBF24';

  // Render slot foto tambahan jika blueprint memiliki multi visualSlots
  const visualSlots: Array<any> = Array.isArray(slotManifest?.visualSlots)
    ? slotManifest.visualSlots.slice(0, 4)
    : [];
  const multiSlotHtml = visualSlots
    .map((vs, idx) => {
      const buf = secondaryCanvasBuffers?.[idx];
      if (!buf || !vs?.coordinate) return '';
      const sx = Math.round((vs.coordinate.x ?? 0.1) * W);
      const sy = Math.round((vs.coordinate.y ?? 0.2) * H);
      const sw = Math.round((vs.coordinate.w ?? 0.4) * W);
      const sh = Math.round((vs.coordinate.h ?? 0.35) * H);
      const dataUrl = `data:image/webp;base64,${buf.toString('base64')}`;
      const filterCss = getPhotoTreatmentCss(vs.photoTreatment);
      return `<div class="parametric-photo-slot" style="left:${sx}px;top:${sy}px;width:${sw}px;height:${sh}px;"><img src="${dataUrl}" style="${filterCss}" /></div>`;
    })
    .join('\n');

  const points = Array.isArray(copy.points) ? copy.points.slice(0, 3) : [];
  const pointsHtml =
    points.length > 0
      ? `<div class="parametric-points">${points
          .map(
            (pt, i) => `
          <div class="parametric-point-item">
            <span class="parametric-point-idx" style="color:${accentColor};">0${i + 1}</span>
            <div>
              <div class="parametric-point-label">${esc(pt.label)}</div>
              <div class="parametric-point-text">${esc(pt.text)}</div>
            </div>
          </div>`
          )
          .join('')}</div>`
      : '';

  const scrimBg = isLightPaper
    ? 'linear-gradient(180deg, rgba(255,255,255,0.82) 0%, rgba(255,255,255,0.22) 38%, rgba(255,255,255,0.86) 100%)'
    : 'linear-gradient(180deg, rgba(10,15,28,0.84) 0%, rgba(10,15,28,0.34) 42%, rgba(10,15,28,0.88) 100%)';

  const html = `
    <div class="parametric-scrim"></div>
    ${multiSlotHtml}
    ${copy.kicker ? `<div class="parametric-kicker">${esc(copy.kicker)}</div>` : ''}
    <h1 class="parametric-headline">${esc(headlineText)}</h1>
    <div class="parametric-body-zone">
      ${copy.deck ? `<p class="parametric-deck">${esc(copy.deck)}</p>` : ''}
      ${pointsHtml}
    </div>
  `;

  const css = `
    .parametric-scrim {
      position: absolute;
      inset: 0;
      background: ${scrimBg};
      pointer-events: none;
      z-index: 1;
    }
    .parametric-photo-slot {
      position: absolute;
      z-index: 2;
      overflow: hidden;
      border-radius: 10px;
      border: 4px solid rgba(255,255,255,0.92);
      box-shadow: 0 14px 30px rgba(0,0,0,0.28);
    }
    .parametric-photo-slot img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .parametric-kicker {
      position: absolute;
      left: ${hX}px;
      top: ${Math.max(70, hY - 34)}px;
      z-index: 5;
      font-family: 'Space Mono', monospace;
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: ${effectiveAccent};
      text-shadow: ${effectiveShadow};
    }
    .parametric-headline {
      position: absolute;
      left: ${hX}px;
      top: ${hY}px;
      width: ${hW}px;
      z-index: 5;
      font-family: '${hFont}', 'Bebas Neue', sans-serif;
      font-size: ${hSize}px;
      line-height: 0.96;
      letter-spacing: -0.01em;
      color: ${hColor};
      text-align: ${hAlign};
      text-transform: ${hTransform};
      text-shadow: ${effectiveShadow};
      overflow: hidden;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
    }
    .parametric-body-zone {
      position: absolute;
      left: ${qX}px;
      top: ${qY}px;
      width: ${qW}px;
      max-height: ${qMaxH}px;
      z-index: 5;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 12px 16px;
      border-radius: 10px;
      background: ${isLightPaper ? 'rgba(255,255,255,0.72)' : 'rgba(10,15,28,0.68)'};
      backdrop-filter: blur(4px);
    }
    .parametric-deck {
      font-size: ${qSize}px;
      line-height: 1.42;
      font-weight: 700;
      color: ${qColor};
      text-shadow: ${effectiveShadow};
    }
    .parametric-points {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .parametric-point-item {
      display: flex;
      align-items: flex-start;
      gap: 10px;
    }
    .parametric-point-idx {
      font-family: 'Space Mono', monospace;
      font-size: 14px;
      font-weight: 800;
      padding-top: 2px;
      color: ${effectiveAccent};
    }
    .parametric-point-label {
      font-size: 15px;
      font-weight: 800;
      color: ${pointLabelColor};
      line-height: 1.25;
      text-shadow: ${effectiveShadow};
    }
    .parametric-point-text {
      font-size: 13.5px;
      line-height: 1.35;
      font-weight: 600;
      color: ${pointTextColor};
      text-shadow: ${effectiveShadow};
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
  `;

  return { html, css };
}
