import { isInfographicArchetype } from '@polaris/shared-types';
import type { CreativePosterArchetype } from '../types.js';
import type {
  ArtCollageAnchor,
  ArtCollageDna,
  ArtCollageInkPalette,
  ArtCollageMutation,
} from './art-collage.types.js';

// =============================================================================
// 1. DNA GAYA PER ARKETIPE (TETAP)
// =============================================================================
// Ditulis berdasarkan wujud visual file referensi di uploads/references/poster/,
// bukan dari deskripsi lama catalog.ts (yang terbukti melenceng untuk beberapa arketipe).
export const ART_COLLAGE_DNA: Record<CreativePosterArchetype, ArtCollageDna> = {
  POP_OUT_HERO: {
    style:
      'cinematic editorial print on warm grainy off-white paper with soft vignette; one rectangular documentary photograph placed as a clean panel, and the main subject physically breaking out of the photo frame edge, overlapping onto the paper with a soft contact shadow',
    anchors: ['TEXT_TOP', 'TEXT_BOTTOM'],
    paperTone: 'LIGHT',
  },
  STREET_JOURNALISM: {
    style:
      'retro street-journalism risograph collage on cream newsprint with faint ruled lines; black-and-white halftone photocopy cutouts of people and objects with rough scissor-cut edges, a bold distressed dry-brush paint splash behind the cutouts, fine topographic contour lines, and a strip of high-contrast halftone street buildings along one edge',
    anchors: ['TEXT_LEFT', 'TEXT_RIGHT', 'TEXT_TOP'],
    paperTone: 'LIGHT',
  },
  STATEMENT_PROFILE: {
    style:
      'dark moody biographical editorial print with heavy film grain; a single anonymous figure seen from behind or in silhouette standing in the center, a thin hand-drawn white timeline line curving across the lower area',
    anchors: ['TEXT_TOP', 'TEXT_BOTTOM'],
    paperTone: 'DARK',
  },
  RETRO_CAMPAIGN: {
    style:
      'textured blue vintage event poster with paper grain and subtle halftone; two anonymous figures as duotone photo cutouts, decorative retro ornaments, warm worn print texture',
    anchors: ['TEXT_TOP', 'TEXT_BOTTOM'],
    paperTone: 'DARK',
  },
  TORN_PAPER_NEWS: {
    style:
      'torn-paper broadsheet collage: a vertical rip through aged newsprint reveals a dramatic documentary photograph underneath, ragged white paper fibers along the torn edges, soft drop shadows, ink smudges and press grain',
    anchors: ['TEXT_LEFT', 'TEXT_RIGHT'],
    paperTone: 'LIGHT',
  },
  RETRO_SPLIT_MITIGATION: {
    style:
      'retro infographic print with horizontal color ribbons and a round magnifying-glass lens revealing a detailed halftone illustration, aged cream paper, 1970s offset printing texture',
    anchors: ['TEXT_TOP', 'TEXT_LEFT'],
    paperTone: 'LIGHT',
  },
  MODULAR_GRID_CARDS: {
    style:
      'cream paper editorial collage with several small black-and-white photographs arranged with generous gutters, each photo accented by a small solid color block, crisp offset print texture',
    anchors: ['TEXT_TOP', 'TEXT_LEFT'],
    paperTone: 'LIGHT',
  },
  CONSTRUCTIVIST_BAUHAUS: {
    style:
      'Bauhaus constructivist screenprint: bold geometric blocks, circles and diagonal bands, worn silkscreen texture with slight misregistration, aged paper',
    anchors: ['TEXT_TOP', 'TEXT_BOTTOM', 'TEXT_LEFT'],
    paperTone: 'LIGHT',
  },
  THRESHOLD_RISOGRAPH: {
    style:
      'comic-panel threshold print: three panels framed by thick black outlines, photos converted to hard threshold black-and-white with flat red and yellow fills, gritty photocopy noise',
    anchors: ['TEXT_TOP', 'TEXT_BOTTOM'],
    paperTone: 'LIGHT',
  },
  SWISS_DUOTONE_EDITORIAL: {
    style:
      'minimal black-and-white editorial: one half of the canvas is a high-contrast monochrome photograph, the other half is clean white paper, separated by a crisp vertical boundary',
    anchors: ['TEXT_LEFT', 'TEXT_RIGHT'],
    paperTone: 'LIGHT',
  },
  ISOMETRIC_CREATIVE_COLLAGE: {
    style:
      'top-down flat-lay of a creative work desk with tools and papers on a split diagonal background of black and cream, soft studio shadows, tactile paper texture',
    anchors: ['TEXT_BOTTOM', 'TEXT_RIGHT'],
    paperTone: 'LIGHT',
  },
  STORYBOOK_ILLUSTRATED: {
    style:
      'vintage hand-painted storybook illustration on old folded paper with crease marks, sketchy ink lines and soft gouache colors, wide open painted sky',
    anchors: ['TEXT_TOP'],
    paperTone: 'LIGHT',
  },
  TYPOGRAPHIC_MASK: {
    style:
      'ultra-minimal gallery print: one strong photograph occupying a compact area surrounded by large clean white paper margins, subtle paper grain',
    anchors: ['TEXT_TOP', 'TEXT_BOTTOM'],
    paperTone: 'LIGHT',
  },
  KINETIC_MOTION: {
    style:
      'grainy beige recycled-paper poster with dust specks; a rectangular photo panel of blue sky with white clouds and distressed print wear, a dynamic anonymous figure in mid-jump breaking out of the panel edge, a black grunge starburst shape and a small line-art globe icon on the paper',
    anchors: ['TEXT_TOP', 'TEXT_BOTTOM'],
    paperTone: 'LIGHT',
  },
  EXECUTIVE_SEMINAR: {
    style:
      'deep maroon seminar poster with a large faded double-exposure silhouette in the background, subtle grain and soft vignette, dignified and formal',
    anchors: ['TEXT_BOTTOM', 'TEXT_TOP'],
    paperTone: 'DARK',
  },
  TORN_VISION: {
    style:
      'horizontal torn-paper collage splitting two photographs, ragged white paper edges with fibers and shadows, high-contrast photographic treatment',
    anchors: ['TEXT_TOP', 'TEXT_BOTTOM'],
    paperTone: 'LIGHT',
  },
  GALLERY_EXHIBITION: {
    style:
      'classic damask wallpaper wall with an ornate gold picture frame, dramatic museum lighting, a shadow silhouette in front of the frame, rich warm tones',
    anchors: ['TEXT_BOTTOM', 'TEXT_TOP'],
    paperTone: 'DARK',
  },
  POP_MAGAZINE_COLLAGE: {
    style:
      'street-pop zine collage: halftone photo cutouts, sticker shapes, bold flat color blocks, tape strips and paper grain, energetic layered composition',
    anchors: ['TEXT_TOP', 'TEXT_BOTTOM', 'TEXT_LEFT'],
    paperTone: 'LIGHT',
  },
  POLAROID_ADVENTURE: {
    style:
      'adventure poster with a single white Polaroid-style instant photo frame tilted slightly on textured kraft paper, warm earth-tone landscape photo inside the frame, tape and soft shadows',
    anchors: ['TEXT_BOTTOM', 'TEXT_TOP'],
    paperTone: 'LIGHT',
  },
  VINTAGE_PERSONA_GAZETTE: {
    style:
      'antique cream newspaper page with sepia press texture, one framed central documentary photograph, wide empty paper columns on both sides, foxing stains and fold marks',
    anchors: ['TEXT_LEFT', 'TEXT_RIGHT'],
    paperTone: 'LIGHT',
  },
  BROADSHEET_NEWSPAPER: {
    style:
      'clean white newspaper page with a documentary photograph cropped inside a tilted diamond shape, fine ink press texture, generous empty paper margins',
    anchors: ['TEXT_TOP', 'TEXT_BOTTOM'],
    paperTone: 'LIGHT',
  },
    TECHNICAL_GRID_CALLOUT: {
    style:
      'off-white dotted grid paper; a black-and-white photo cutout of an anonymous figure at the bottom with a thick colored outline stroke around the silhouette, hand-drawn dashed curved arrows and highlighter marks',
    anchors: ['TEXT_TOP'],
    paperTone: 'LIGHT',
  },
  INFOGRAPHIC_NARRATIVE_WAVE: {
    style:
      'authentic Indonesian editorial broadsheet infographic artwork matching the gold reference standard (Humana / Sukabumi): warm textured cream newsprint paper (#F8F6F0), featuring a rich mixed-media editorial montage with 2 to 4 authentic Indonesian documentary photographs/cutouts: pure isolated silhouette cutout of citizen portrait at upper-left strictly a head/collar bust above Y=32% with zero rice stalks, zero crops, zero held plants, zero tools, zero books extending below chin, reaching hand at upper-right strictly at X >= 88% and above Y=30%, slender diagonal crowd faces ribbon across the center, and community figures in the lower section. The composition features dedicated content placement surfaces built directly into the artwork: a massive sweeping solid deep crimson-red color field (#991B1B) covering the right-hand flank with broad smooth ink surfaces prepared specifically for direct white typography without cards, and a completely flat clean cream paper clearing on the lower-left (Y: 32% down to 95%, X: 0% to 48%) strictly sterile and reserved for direct dark-ink data visualization and donut charts. The canvas has ZERO ghost numbers ("01", "02", "03", "04", "05", "06"), zero diagram digits ("1", "2", "3", "4"), zero watermark numerals, zero drawn horizontal bars, zero black stripes, zero floating cards, zero UI boxes, zero drop-shadow containers, zero text, zero numbers, and zero charts on the artwork background.',
    anchors: ['TEXT_TOP', 'TEXT_BOTTOM'],
    paperTone: 'LIGHT',
    allowMultiImage: true,
    targetPhotoCount: 3,
  },
  INFOGRAPHIC_CHRONICLE_GRID: {
    style:
      'authentic Indonesian newspaper chronicle multi-photo archival grid on warm cream newsprint paper matching template-02-biography-timeline-grid, featuring 4 distinct high-resolution authentic Indonesian documentary photographs arranged cleanly in a 2x2 quadrant grid (Top-Left, Top-Right, Bottom-Left, Bottom-Right) with clean thin cream borders and ZERO text on the photos',
    anchors: ['TEXT_RIGHT', 'TEXT_TOP'],
    paperTone: 'LIGHT',
    allowMultiImage: true,
    targetPhotoCount: 4,
  },
  INFOGRAPHIC_RADIAL_CLOCK: {
    style:
      'vintage educational radial chronicle multi-photo archival sheet on warm aged sepia parchment paper matching template-03-radial-clock-chronicle, featuring 4 distinct high-resolution authentic Indonesian documentary photographs arranged cleanly in a 2x2 quadrant grid (Top-Left, Top-Right, Bottom-Left, Bottom-Right) with warm parchment borders and ZERO text on the photos',
    anchors: ['TEXT_RIGHT', 'TEXT_TOP'],
    paperTone: 'LIGHT',
    allowMultiImage: true,
    targetPhotoCount: 4,
  },
  INFOGRAPHIC_ADVOCACY_PILLARS: {
    style:
      'civic advocacy editorial artwork on warm terracotta and golden amber backdrop (#C25E2B / #EA580C) with subtle traditional Indonesian batik motif watermark (zero generic outdoor drone scenery or empty rice terrace landscape), featuring a warm editorial illustration or portrait cutout of grassroots citizens anchored strictly in the middle-right window (between Y=32% and 56%), leaving the top 22%, middle-left, and entire lower 42% of the canvas as clean, unobstructed warm surfaces for direct data cards and 5 vertical action pillars',
    anchors: ['TEXT_TOP', 'TEXT_BOTTOM'],
    paperTone: 'DARK',
  },
  INFOGRAPHIC_VISIONARY_TIMELINE: {
    style:
      'contemporary minimal monochrome editorial artwork on cool light grey textured broadsheet paper with subtle horizontal milestone line, with ONLY 1 single compact documentary photograph anchored in the middle-left window (max 25% area), leaving 75% of the canvas (the entire top header band, lower half, and right-hand expanse) as a calm, clean, unobstructed open paper surface for direct timeline typography',
    anchors: ['TEXT_TOP', 'TEXT_BOTTOM'],
    paperTone: 'LIGHT',
  },
  INFOGRAPHIC_EDITORIAL_COLLAGE: {
    style:
      'risograph zine collage educational artwork on warm ivory paper with layered geometric teal and mustard color block accents, with ONLY 1 single compact documentary cutout anchored strictly in the middle-right margin (max 25% area), leaving 75% of the canvas (the entire top, entire lower section, and left-hand 70% of the canvas) as a clean, calm, unobstructed ivory paper surface for direct typography',
    anchors: ['TEXT_LEFT', 'TEXT_TOP'],
    paperTone: 'LIGHT',
  },
  INFOGRAPHIC_HISTORICAL_EXPEDITION: {
    style:
      'archival chronicle artwork on warm aged sepia parchment paper with an antique nautical compass and weathered cartographic textures, with ONLY 1 single compact documentary vignette in a subtle vintage frame in the middle-left window (max 25% area), leaving the entire top header/title/deck band, the entire right-hand column, and the entire lower parchment expanse (75% of the canvas) completely empty, clean, and unobstructed for direct archival ink typography',
    anchors: ['TEXT_RIGHT', 'TEXT_TOP'],
    paperTone: 'LIGHT',
  },
  INFOGRAPHIC_PUNK_ZINE: {
    style:
      'raw eco-punk zine halftone risograph artwork on deep charcoal textured paper with acid lime and hot pink ink splatters, ONLY 1 single compact high-contrast halftone documentary cutout anchored strictly in the lower-right corner (max 24% area), leaving 76% of the canvas (entire top, left, and center) as a clean, calm, unobstructed dark charcoal paper surface for direct typography',
    anchors: ['TEXT_LEFT', 'TEXT_TOP'],
    paperTone: 'DARK',
  },
  INFOGRAPHIC_HERITAGE_EDITORIAL: {
    style:
      'warm authentic Indonesian editorial documentary artwork on woven cream linen paper with elegant deep maroon borders, with ONLY 1 single compact documentary photograph neatly framed in the middle-left window (between 26% and 60% vertical height, max 25% total area), leaving 75% of the canvas (the entire top 25% header/headline/deck zone, the entire right-hand 58% column, and the entire lower 38% section) as a 100% flat, empty, clean, unobstructed warm cream linen paper surface for direct typography with zero corner ribbons and zero second photos',
    anchors: ['TEXT_LEFT', 'TEXT_TOP'],
    paperTone: 'LIGHT',
  },
  INFOGRAPHIC_INDIGENOUS_ADVOCACY: {
    style:
      'rich anthropological documentary editorial artwork on deep warm earthy espresso-brown textured paper with organic woven noken fiber accents, with ONLY 1 single authentic Indonesian community documentary cutout anchored strictly in the lower-left window (max 25% area), leaving 75% of the canvas (entire top header/deck band and entire right-hand expanse) as a calm, completely empty, unobstructed dark earth-toned paper surface for direct typography',
    anchors: ['TEXT_RIGHT', 'TEXT_TOP'],
    paperTone: 'DARK',
  },
  INFOGRAPHIC_CLASSICAL_MONUMENT: {
    style:
      'prestigious monumental editorial broadsheet on warm aged sandstone parchment paper with classical Roman arch and pillar textures, featuring ONLY 1 single authentic Indonesian documentary subject or civic architecture cutout anchored strictly in the lower-left corner (occupying at most 26% of the canvas area), leaving 74% of the canvas (the entire top header band, center, and entire right-hand expanse from top to bottom) as a completely empty, smooth, unobstructed warm sandstone parchment surface for direct typography',
    anchors: ['TEXT_RIGHT', 'TEXT_TOP'],
    paperTone: 'LIGHT',
  },
  INFOGRAPHIC_RETRO_SUNBURST: {
    style:
      'warm vintage chronicle editorial artwork on cream newsprint paper with bold radiating retro amber-orange sunburst rays, ONLY 1 single compact archival documentary cutout anchored strictly in the middle-left window (between 26% and 56% vertical height, max 25% area), leaving 75% of the canvas (entire top 25% band, entire right-hand half, and entire lower 42% half) as a clean, open, unobstructed warm cream paper surface for direct typography',
    anchors: ['TEXT_TOP', 'TEXT_BOTTOM'],
    paperTone: 'LIGHT',
  },
};

// =============================================================================
// 2. PALET TINTA CETAK (DIMUTASI)
// =============================================================================
export const ART_COLLAGE_INK_PALETTES: ArtCollageInkPalette[] = [
  { id: 'INK-TERRACOTTA', accentName: 'terracotta red', secondaryName: 'charcoal black', paperName: 'warm cream', accentHex: '#B83A1B', secondaryHex: '#1C1917' },
  { id: 'INK-OCHRE', accentName: 'ochre gold', secondaryName: 'charcoal black', paperName: 'aged ivory', accentHex: '#C98A12', secondaryHex: '#1C1917' },
  { id: 'INK-EMERALD', accentName: 'forest emerald green', secondaryName: 'deep ink black', paperName: 'warm sand', accentHex: '#1F6F50', secondaryHex: '#14201B' },
  { id: 'INK-COBALT', accentName: 'cobalt blue', secondaryName: 'deep navy', paperName: 'alabaster white', accentHex: '#1E4FA8', secondaryHex: '#0F1A33' },
  { id: 'INK-TEAL-MUSTARD', accentName: 'vintage teal', secondaryName: 'mustard yellow', paperName: 'soft beige', accentHex: '#1B6B6B', secondaryHex: '#D4A017' },
  { id: 'INK-BURGUNDY', accentName: 'burgundy red', secondaryName: 'bone white', paperName: 'bone white', accentHex: '#7A1E2C', secondaryHex: '#2A1A1C' },
  { id: 'INK-ORANGE-OLIVE', accentName: 'burnt orange', secondaryName: 'vintage olive', paperName: 'kraft beige', accentHex: '#D2601A', secondaryHex: '#4B5320' },
  { id: 'INK-SIGNAL-RED', accentName: 'signal red', secondaryName: 'jet black', paperName: 'grainy beige', accentHex: '#D7261E', secondaryHex: '#111111' },
];

// =============================================================================
// 3. MESIN MUTASI (SEEDED RNG)
// =============================================================================
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seedFromString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function pickArtCollageMutation(
  archetype: CreativePosterArchetype,
  seed: number = Math.floor(Math.random() * 2 ** 31),
  options?: { forcedPaletteId?: string; topic?: string }
): ArtCollageMutation {
  const rng = mulberry32(seed);
  const dna = ART_COLLAGE_DNA[archetype];
  const anchors = dna.anchors.length > 0 ? dna.anchors : (['TEXT_TOP'] as ArtCollageAnchor[]);
  const anchor = anchors[Math.floor(rng() * anchors.length)] ?? 'TEXT_TOP';
  
  let forced = options?.forcedPaletteId
    ? ART_COLLAGE_INK_PALETTES.find((p) => p.id === options.forcedPaletteId)
    : undefined;

  // Cerdas kontekstual & anti-monoton: pilih palet berdasarkan domain topik jika tidak dipaksa
  if (!forced && options?.topic) {
    const t = options.topic.toLowerCase();
    if (/pangan|tani|panen|produksi|swasembada|bibit|pupuk|sawah|hutan|lingkungan|iklim|hijau|alam/.test(t)) {
      // Pertanian / Pangan / Lingkungan -> Forest Emerald Green (#1F6F50), Burnt Orange Olive (#D2601A), atau Ochre Gold
      const greenPalettes = ['INK-EMERALD', 'INK-ORANGE-OLIVE', 'INK-OCHRE'];
      const pickId = greenPalettes[Math.floor(rng() * greenPalettes.length)];
      forced = ART_COLLAGE_INK_PALETTES.find((p) => p.id === pickId);
    } else if (/sekolah|guru|siswa|kuliah|didik|pendidikan|beasiswa|riset|laut|maritim|air|nelayan|bahari/.test(t)) {
      // Pendidikan / Riset / Kelautan -> Cobalt Blue (#1E4FA8) atau Vintage Teal (#1B6B6B)
      const bluePalettes = ['INK-COBALT', 'INK-TEAL-MUSTARD'];
      const pickId = bluePalettes[Math.floor(rng() * bluePalettes.length)];
      forced = ART_COLLAGE_INK_PALETTES.find((p) => p.id === pickId);
    } else if (/jalan|rusak|jembatan|aspal|infrastruktur|transportasi|konstruksi|proyek|tata ruang/.test(t)) {
      // Infrastruktur / Jalan / Konstruksi -> Burgundy Red (#7A1E2C) atau Signal Red (#D7261E)
      const redPalettes = ['INK-BURGUNDY', 'INK-SIGNAL-RED', 'INK-TERRACOTTA'];
      const pickId = redPalettes[Math.floor(rng() * redPalettes.length)];
      forced = ART_COLLAGE_INK_PALETTES.find((p) => p.id === pickId);
    } else if (/umkm|pasar|ekonomi|anggaran|dana|pajak|investasi|dagang|wisata|budaya|seni/.test(t)) {
      // Ekonomi / UMKM / Budaya -> Terracotta (#B83A1B) atau Ochre Gold (#C98A12)
      const warmPalettes = ['INK-TERRACOTTA', 'INK-OCHRE', 'INK-BURGUNDY'];
      const pickId = warmPalettes[Math.floor(rng() * warmPalettes.length)];
      forced = ART_COLLAGE_INK_PALETTES.find((p) => p.id === pickId);
    }
  }

  const palette =
    forced ?? ART_COLLAGE_INK_PALETTES[Math.floor(rng() * ART_COLLAGE_INK_PALETTES.length)]!;
  return { seed, anchor, palette };
}

// =============================================================================
// 4. BAHASA SPASIAL ALAMI (TANPA ANGKA)
// =============================================================================
const ANCHOR_SPATIAL_PHRASE: Record<ArtCollageAnchor, { art: string; clearing: string }> = {
  TEXT_LEFT: {
    art: 'Concentrate all imagery, cutouts and paint marks in the right half of the composition.',
    clearing:
      'The entire left half is a calm, wide, empty stretch of the plain paper itself: no figures, no objects, no paint, no lines, no marks.',
  },
  TEXT_RIGHT: {
    art: 'Concentrate all imagery, cutouts and paint marks in the left half of the composition.',
    clearing:
      'The entire right half is a calm, wide, empty stretch of the plain paper itself: no figures, no objects, no paint, no lines, no marks.',
  },
  TEXT_TOP: {
    art: 'Concentrate all imagery, cutouts and paint marks in the lower part of the composition.',
    clearing:
      'The upper part, roughly the top third, is a calm, wide, empty band of the plain paper itself: no figures, no objects, no paint, no lines, no marks.',
  },
  TEXT_BOTTOM: {
    art: 'Concentrate all imagery, cutouts and paint marks in the upper part of the composition.',
    clearing:
      'The lower part, roughly the bottom third, is a calm, wide, empty band of the plain paper itself: no figures, no objects, no paint, no lines, no marks.',
  },
};

export function compileArtCollageImagePrompt(params: {
  archetype: CreativePosterArchetype;
  mutation: ArtCollageMutation;
  visualSubject: string;
  withStyleReference: boolean;
  remedyPrompt?: string;
  styleDirection?: string;
  mustIncludeObjects?: string[];
  blueprintName?: string;
  blueprintDescription?: string;
}): string {
  const dna = ART_COLLAGE_DNA[params.archetype];
  const spatial = ANCHOR_SPATIAL_PHRASE[params.mutation.anchor];
  const p = params.mutation.palette;
  const isInfographic = isInfographicArchetype(params.archetype);

  const userDirectiveParts: string[] = [];
  if (params.styleDirection) {
    userDirectiveParts.push(`USER REQUESTED ART DIRECTION: ${params.styleDirection}`);
  }
  if (params.mustIncludeObjects && params.mustIncludeObjects.length > 0) {
    userDirectiveParts.push(`USER REQUESTED SUBJECTS/OBJECTS: ${params.mustIncludeObjects.join(', ')}`);
  }
  const userDirectiveClause = userDirectiveParts.length > 0 ? `${userDirectiveParts.join('\n')}\n` : '';

  const remedyClause = params.remedyPrompt
    ? `${userDirectiveClause}CRITICAL CORRECTIVE MANDATE FROM AI CRITIC (PRIORITY OVERRIDE):\n${params.remedyPrompt}\n`
    : userDirectiveClause;

  if (isInfographic) {
    if (params.archetype === 'INFOGRAPHIC_CHRONICLE_GRID' || params.archetype === 'INFOGRAPHIC_RADIAL_CLOCK') {
      const isRadialClock = params.archetype === 'INFOGRAPHIC_RADIAL_CLOCK';
      const chronicleRefClause = params.withStyleReference
        ? isRadialClock
          ? 'The attached reference image (template-03-radial-clock-chronicle.jpg) is a MULTI-IMAGE RADIAL CLOCK CHRONICLE reference. Borrow its authentic warm archival documentary photography mood, rich editorial storytelling, and multi-scene visual depth. Do NOT copy any foreign flags, foreign soldiers, text, letters, or numbers from the reference.'
          : 'The attached reference image (template-02-biography-timeline-grid.jpg) is a MULTI-PHOTO BROADSHEET CHRONICLE reference. Borrow its authentic vintage Indonesian archival documentary photography mood, warm cream newsprint tone, and multi-photo journalistic storytelling. Do NOT copy any text, letters, numbers, or QR codes from the reference.'
        : '';

      return [
        remedyClause,
        `Create a high-resolution, print-quality 2x2 MULTI-PHOTO ARCHIVAL DOCUMENTARY CONTACT SHEET (vertical 4:5 ratio) specifically about: ${params.visualSubject}.`,
        `Artistic Style & Surface: ${dna.style}.`,
        `MULTI-IMAGE GENERATION MANDATE FOR ${isRadialClock ? 'RADIAL CLOCK CHRONICLE (TEMPLATE 03)' : 'CHRONICLE BROADSHEET GRID (TEMPLATE 02)'}:`,
        `- MULTIPLE DOCUMENTARY PHOTOS REQUIRED (4 DISTINCT SCENES IN A 2x2 QUADRANT GRID): Unlike single-photo templates, this template REQUIRES 4 distinct, authentic Indonesian documentary photographs arranged cleanly in 4 equal quadrants (Top-Left, Top-Right, Bottom-Left, Bottom-Right) separated by thin warm parchment/cream borders (#F4EFE6):`,
        `  1. TOP-LEFT QUADRANT (Photo 1 - Hero Field Portrait): Close-up or medium-shot authentic Indonesian documentary photograph of citizens, field workers, or technical officers actively engaged in: ${params.visualSubject}.`,
        `  2. TOP-RIGHT QUADRANT (Photo 2 - Site & Infrastructure Overview): Wide-angle documentary photograph showing the real-world Indonesian location, public facility, road/building/land, or regional environment of: ${params.visualSubject}.`,
        `  3. BOTTOM-LEFT QUADRANT (Photo 3 - Technical Implementation & Action): Documentary photograph capturing the operational process, equipment, service delivery, or hands-on work in progress for: ${params.visualSubject}.`,
        `  4. BOTTOM-RIGHT QUADRANT (Photo 4 - Community Impact & Oversight): Documentary photograph showing local Indonesian residents, beneficiaries, or joint field inspection benefiting from: ${params.visualSubject}.`,
        chronicleRefClause,
        `STRICT QUALITY & PURITY MANDATES:`,
        `- Each of the 4 quadrants MUST contain a complete, sharp, realistic photojournalistic documentary photograph (NO empty boxes, NO blank paper quadrants, NO cartoon/anime/3D clipart).`,
        `- ABSOLUTELY ZERO TEXT OR SIGNAGE: No words, no letters, no numbers, no charts, no UI cards, no banners, no logos, and no watermarks anywhere on any of the 4 photographs.`,
      ].filter(Boolean).join('\n');
    }

    const referenceClause = params.withStyleReference
      ? 'The attached image is a COLOR PALETTE, PAPER TEXTURE, AND ARTISTIC MOOD reference ONLY. Do NOT copy its scattered multi-box layout, small circular frames, or multiple photo panels, and do NOT copy any irrelevant foreign statues or subjects from the reference! Instead, depict ONLY authentic Indonesian subjects related to the topic strictly confined to a compact 25% to 30% focal corner/margin, and leave 70% of the canvas as a completely empty, clean, unobstructed paper clearing reserved for direct typography.'
      : '';

    let negativeSpaceMandate = '';
    if (
      params.archetype === 'INFOGRAPHIC_CLASSICAL_MONUMENT' ||
      params.archetype === 'INFOGRAPHIC_INDIGENOUS_ADVOCACY'
    ) {
      negativeSpaceMandate = [
        `CRITICAL NEGATIVE SPACE MANDATE (74% OPEN CANVAS FOR DIRECT TYPOGRAPHY):`,
        `- Visual Subject Placement: Place ONLY 1 compact documentary visual cutout/vignette strictly in the LOWER-LEFT corner (occupying AT MOST 24% to 26% of the canvas area, and NEVER extending horizontally past 36% of the canvas width from the left edge — all roofs, eaves, trees, and objects must fade smoothly into empty paper well before the horizontal midpoint).`,
        `- Dedicated Open Space: The ENTIRE TOP HEADER BAND (top 50% on the left) AND the ENTIRE RIGHT-HAND 62% OF THE CANVAS (from top to bottom) MUST be a 100% EMPTY, CALM, UNOBSTRUCTED, EVENLY-LIT paper/parchment surface with ZERO photos, ZERO cutouts, ZERO stone reliefs, ZERO maps, ZERO circles, and ZERO objects. Infographic text and data will be printed directly onto this open paper surface without any cards.`,
      ].join('\n');
    } else if (
      params.archetype === 'INFOGRAPHIC_EDITORIAL_COLLAGE' ||
      params.archetype === 'INFOGRAPHIC_PUNK_ZINE'
    ) {
      negativeSpaceMandate = [
        `CRITICAL NEGATIVE SPACE MANDATE (74% OPEN CANVAS FOR DIRECT TYPOGRAPHY):`,
        `- Visual Subject Placement: Place ONLY 1 compact documentary visual cutout strictly in the LOWER-RIGHT corner (occupying AT MOST 24% to 26% of the canvas area, and NEVER extending horizontally past 36% of the canvas width from the right edge).`,
        `- Dedicated Open Space: The ENTIRE TOP BAND AND the ENTIRE LEFT-HAND 64% OF THE CANVAS (from top to bottom) MUST be a 100% EMPTY, CALM, UNOBSTRUCTED, EVENLY-LIT paper surface with ZERO photos, ZERO cutouts, and ZERO clutter. Infographic text and data will be printed directly onto this open surface without any cards.`,
      ].join('\n');
    } else if (params.archetype === 'INFOGRAPHIC_ADVOCACY_PILLARS') {
      negativeSpaceMandate = [
        `CRITICAL ARCHITECTURAL MANDATE FOR 5-PILLAR ADVOCACY (TEMPLATE 04 GOLD STANDARD):`,
        `- FULL BLEED EDGE-TO-EDGE: 100% full bleed with ZERO white borders, ZERO margins, and ZERO frame perspective mockup!`,
        `- GHOST NUMBERS & DIGITS BAN: ABSOLUTELY ZERO painted digits ("01", "02", "03", "04", "05", "1", "2", "3", "4", "5"), ZERO letters ("P", "U", "T", "U", "S"), ZERO badges, and ZERO text on the background!`,
        `- WARM TERRACOTTA BATIK BACKDROP: Base background is a rich warm terracotta, burnt ochre, and golden amber earth tone (#C25E2B / #B45309) with delicate traditional Indonesian batik pattern watermark subtly textured into the backdrop.`,
        `- DOCUMENTARY SUBJECT IN CENTER-RIGHT: Anchored in the center-right window (between Y=32% and Y=56%, width approx 40%), feature a poignant, respectful, dignified documentary scene of Indonesian grassroots citizens, workers, farmers, or community members in natural daylight.`,
        `- DEDICATED OPEN SURFACES FOR COMPOSITING: Top 22% (masthead), middle-left zone (Y=24% to 58%, X=0% to 55% for green data cards), and lower 42% (Y=58% to 100% across full width for the 5 vertical solution pillars) MUST be clean, unobstructed, calm surfaces with ZERO clutter.`,
      ].join('\n');
    } else if (params.archetype === 'INFOGRAPHIC_NARRATIVE_WAVE') {
      negativeSpaceMandate = [
        `CRITICAL ARCHITECTURAL MANDATE FOR S-CURVE NARRATIVE WAVE (GOLD REFERENCE STANDARD):`,
        `- TOP 18% HEADER ZONE IS 100% STERILIZED BLANK CREAM BROADSHEET PAPER: The entire top 18% of the canvas (from vertical 0% down to 18%, across full width) MUST be completely blank, unprinted, flat warm cream paper (#F8F6F0) with ZERO photos, ZERO ribbons, and ZERO text. The masthead headline, kicker, and deck will be printed programmatically here.`,
        `- MULTIPLE DOCUMENTARY PHOTOGRAPHS PERMITTED (2 TO 4 HUMAN CUTOUTS): You are explicitly authorized and encouraged to use MORE THAN 1 IMAGE (2 to 4 high-contrast black-and-white or muted documentary photo cutouts) seamlessly integrated into the editorial montage: A PURE ISOLATED SILHOUETTE CUTOUT of Indonesian citizen/worker/student at upper-left floating directly on cream paper with ZERO rectangular background photo boxes and ZERO room backgrounds, strictly above Y=34%; reaching hand at upper-right strictly above Y=30% and at extreme far-right X >= 88%; NARROW SLENDER diagonal black-and-white crowd ribbon across the center (strictly confined between X: 34% and X: 48%, and STRICTLY starting BELOW Y=38%); and a small compact community figure in the center-bottom. NEVER draw giant vehicle chassis, full-bleed landscape rectangles, or room background boxes! NEVER label the figures with digits or diagram numbers!`,
        `- UPPER-RIGHT RED WAVE IS 100% SOLID CRIMSON RED (X: 42% to 85%, Y: 18% to 38%): The upper red wave MUST be 100% pure, solid, smooth crimson-red ink (#991B1B) with ABSOLUTELY ZERO crowd faces, ZERO heads, and ZERO cutouts! The crowd faces ribbon MUST strictly start BELOW Y=38% (below the middle horizontal KPI belt)! This guarantees 100% pristine readability for Point 01 and Point 02 white typography.`,
        `- SWEEPING SOLID CRIMSON COLOR FIELD (ENTIRE RIGHT FLANK): A bold, graceful, deep crimson-red color field (#991B1B) flows continuously down the right-hand half of the canvas (from vertical 18% down to 92% height, occupying the right 52% width from X=48% to 100%). The crimson surface must be a smooth, solid deep crimson ink clearing prepared specifically for direct white typography without any cards and ZERO crowd faces on the right!`,
        `- CRITICAL GHOST NUMBERS & DIGIT BAN: ABSOLUTELY ZERO NUMBERS, ZERO DIGITS, ZERO NUMBERED WATERMARKS, ZERO GHOST TEXT ("01", "02", "03", "04", "05", "06", etc.) PAINTED ANYWHERE ON THE ARTWORK! The crimson-red color field MUST be 100% solid, smooth, pure unnumbered red ink. ZERO airbrushed numbers, zero decorative numerals, zero ghost digits!`,
        `- NO DRAWN HORIZONTAL BARS OR STRIPES: ABSOLUTELY ZERO horizontal dark bars, zero black stripes, zero lines, and zero rectangular boxes drawn on the canvas! The artwork must be a pure natural blend of warm cream newsprint paper, flowing crimson organic wave, and photo cutouts.`,
        `- PRISTINE LOWER-LEFT DATA CLEARING (vertical 36% to 92%, horizontal 0% to 46% width): The entire lower-left area MUST be 100% COMPLETELY BLANK, CLEAN, FLAT, UNPRINTED WARM CREAM BROADSHEET PAPER (#F8F6F0). ABSOLUTELY ZERO vehicle parts, ZERO roller wheels, ZERO machinery, ZERO red ribbons, ZERO dark bars, ZERO dirt/grain spills, ZERO photo cutouts, and ZERO text anywhere in this clearing! It is strictly reserved for programmatic donut charts and data typography.`,
        `- BALANCED DENSITY & ZERO AWKWARD EMPTY SPACE: Every quadrant of the poster must be purposeful, active, and dense matching the Humana master reference: Upper-left has the portrait cutout and title, upper-right has the solid red wave with Points 01-02, middle has the KPI belt, lower-left has the data clearing with donut chart and Point 04, lower-right has Points 03, 05, 06 in the crimson wave, and lower-center has the citizen anchor cutout.`,
        `- ZERO FLOATING CARDS MANDATE: ABSOLUTELY ZERO floating cards, zero white boxes, zero container rectangles, zero drop shadows! The artwork itself must provide the flat ink surfaces so typography can be printed directly on the canvas.`,
        `- FOOTER MARGIN (y=90% to 100%): Clean flat margin for closing callout and official signature.`,
        `- ABSOLUTELY NO CARTOON STICK FIGURES OR DOODLES: Zero stick figures, zero tiny human sketches, zero random floating silhouettes anywhere on the canvas.`,
      ].join('\n');
    } else {
      // INFOGRAPHIC_HERITAGE_EDITORIAL, INFOGRAPHIC_RETRO_SUNBURST, INFOGRAPHIC_NARRATIVE_WAVE, INFOGRAPHIC_VISIONARY_TIMELINE, INFOGRAPHIC_HISTORICAL_EXPEDITION
      negativeSpaceMandate = [
        `CRITICAL NEGATIVE SPACE MANDATE (75% OPEN CANVAS FOR DIRECT TYPOGRAPHY):`,
        `- SINGLE VISUAL WINDOW ONLY (NO STACKED OR DUPLICATE PHOTOS): Place ONLY 1 single compact, authentic Indonesian documentary photograph/cutout strictly in the MIDDLE-LEFT window (between 26% and 58% vertical height, and NEVER extending horizontally past 38% of the canvas width from the left edge).`,
        `- STRICT FORBIDDEN ZONES FOR PHOTOGRAPHS: NEVER draw a second photograph in the lower half of the canvas! NEVER let any photograph rise into the top 25% header/headline/deck zone, and NEVER let any photograph extend below 60% vertical height (the entire lower 40% from left to right is reserved for 3-column text Points 04-06 and must be 100% plain empty paper!).`,
        `- Dedicated Open Space: At least 75% of the canvas (the entire top 25% header/title/deck expanse, the entire right-hand 60% width, and the entire lower 40% full-width reading area) MUST be a 100% EMPTY, FLAT, CALM, UNOBSTRUCTED, EVENLY-LIT paper/parchment surface with ZERO photos, ZERO cutouts, ZERO ribbons, and ZERO boxes.`,
      ].join('\n');
    }

    const isNarrativeWave = params.archetype === 'INFOGRAPHIC_NARRATIVE_WAVE';
    const pal = params.mutation.palette;
    const waveColorName = pal?.accentName || 'deep crimson-red';
    const waveHex = pal?.accentHex || '#991B1B';

    const dynamicReferenceClause = isNarrativeWave
      ? `CRITICAL REFERENCE MANDATE: The attached image is the MASTER STRUCTURAL & ARTISTIC REFERENCE (Humana y sus Dimensiones / S-Curve Narrative Wave). FAITHFULLY REPRODUCE ITS EXACT SPATIAL ARCHITECTURE: (1) warm unprinted textured cream newsprint paper background (#F8F6F0), (2) sweeping, massive, solid deep ${waveColorName} color field (${waveHex}) covering the right flank with smooth unencumbered colored surfaces for typography, (3) a lower-left clean cream clearing for data charts, and (4) black-and-white documentary photo cutouts tailored to the given topic. Do NOT invent a different layout!`
      : referenceClause;

    if (isNarrativeWave) {
      return [
        remedyClause,
        `Master Fine-Art Mixed-Media Editorial Collage Background (vertical 4:5 ratio) on authentic warm textured cream broadsheet paper (#F8F6F0) specifically about: ${params.visualSubject}.`,
        `CRITICAL FULL-BLEED ZERO-MOCKUP MANDATE: The composition MUST BE 100% FULL BLEED EDGE-TO-EDGE across the entire image frame. ABSOLUTELY ZERO white borders, ZERO white padding, ZERO outer margins, ZERO surrounding white frame, ZERO drop shadow canvas edges, and ZERO poster mockup perspective! DO NOT draw a sheet of paper lying on a white background, desk, or studio table! The background paper texture (#F8F6F0) and the deep ${waveColorName} wave (${waveHex}) must bleed all the way to the absolute pixel edges of the image (coordinates 0,0 to 100%,100%) without any surrounding white border or desk!`,
        `Grounded Reference Architecture: Exact spatial composition of the master infographic reference (Humana y sus Dimensiones / template-01):`,
        `1. BASE CANVAS: Warm unprinted textured cream newsprint paper (#F8F6F0) with subtle paper fiber grain bleeding to all edges. Top 18% header band (full width) and the entire lower-left quadrant (from Y=38% down to 92%, horizontal 0% to 46% width) MUST remain 100% flat, clean, unprinted, pristine cream paper.`,
        `2. SWEEPING SOLID ${waveColorName.toUpperCase()} COLOR FIELD (RIGHT FLANK): A massive, bold, organic deep ${waveColorName} color field (${waveHex}) sweeping down the entire right-hand half of the canvas (from vertical 18% down to 92% height, covering the right 52% width from X=48% to 100% FULL BLEED TO THE RIGHT EDGE). The ${waveColorName} field MUST have wide, smooth, unencumbered solid colored surfaces prepared for direct white typography. It must bleed all the way to the right border of the canvas with ZERO white margin on the right!`,
        `3. PHOTO COLLAGE MONTAGE (2 TO 4 HIGH-CONTRAST B&W CUTOUTS - ZERO NUMBER LABELS): Integrate 2 to 4 authentic documentary black-and-white or muted duotone photographic cutouts relating to: ${params.visualSubject}:`,
        `   - Citizen Portrait Cutout (Upper-Left Quadrant, strictly X: 5% to 35%, Y: 14% to 34% height MAX): Authentic high-contrast black-and-white documentary photo cutout of a smiling Indonesian citizen, student, or worker (real photographic portrait cutout with visible realistic facial features and clothing texture — NOT a flat black shadow silhouette!). Head and collar/chest only, floating seamlessly on cream paper. ABSOLUTELY NO RECTANGULAR BOX BACKGROUND PHOTOS (no classroom/library room photo box, no furniture), strictly above Y=34%.`,
        `   - Marginal Detail Cutout (Upper-Right Margin, strictly X: 88% to 98%, Y: 18% to 30% height): A small photographic cutout detail (such as a hand reaching, small tool, or botanical element) strictly hugging the extreme far-right border and strictly above Y=30%. MUST NEVER EXTEND BELOW Y=30% or to the left past X=88% so it stays completely away from Point 02 text and the middle KPI belt!`,
        `   - Center Crowd Montage Ribbon (strictly X: 34% to 48%, strictly Y: 38% to 65%): CRITICAL: MUST START STRICTLY BELOW Y=38% (below the middle horizontal KPI belt)! MUST BE A THIN, NARROW, SLENDER diagonal ribbon of black-and-white crowd faces / everyday Indonesian citizens (maximum 14% canvas width). NEVER RISE ABOVE Y=38% INTO THE UPPER WAVE! NEVER FAN OUT WIDE TO THE RIGHT! NEVER DRAW CROWD FACES PAST X=50%! The entire right flank (from X: 52% to 100%, and Y: 38% down to 92%) MUST BE 100% UNBROKEN, SOLID, SMOOTH DEEP ${waveColorName.toUpperCase()} COLOR FIELD (${waveHex}) WITH ZERO FACES, ZERO HEADS, AND ZERO BODIES! Narrative text will be printed programmatically here, so this surface must be 100% clear, completely blank, and unnumbered.`,
        `   - Base Grounding Motif (Lower-Center, strictly X: 44% to 56%, Y: 80% to 92%): A small, low-profile seated citizen figure or symbolic botanical mixed-media cutout. Must not spread to the left or right.`,
        `4. DEDICATED CONTENT CLEARINGS (ZERO TEXT & ZERO CARDS ON ARTWORK):`,
        `   - Top 18%: Completely unprinted cream paper for headline and deck.`,
        `   - Upper-right wave (X: 42% to 85%, Y: 18% to 38%): Smooth, blank, 100% solid deep ${waveColorName} surface reserved for direct white typography. ABSOLUTELY ZERO CROWD FACES, ZERO HEADS, ZERO CUTOUTS, AND ZERO NUMBERS HERE!`,
        `   - Entire lower-left quadrant (X: 0% to 46%, Y: 34% to 92%): MUST BE 100% PURE, CLEAN, FLAT, COMPLETELY BLANK UNPRINTED WARM CREAM BROADSHEET PAPER (#F8F6F0). ABSOLUTELY ZERO PHOTOS, ZERO WORKERS, ZERO PEOPLE, ZERO ASPHALT, ZERO ROAD SURFACES, ZERO MACHINERY, ZERO VEHICLES, ZERO DIRT, ZERO LINES, and ZERO PHOTO SPILLS IN THIS ENTIRE LOWER-LEFT HALF! ONLY the upper-left portrait cutout (strictly above Y=34%) is permitted on the left half of the poster. Below Y=34% on the left, the paper is 100% STERILE AND EMPTY, reserved strictly for programmatically rendered donut charts and data typography.`,
        `   - Entire lower-right wave (X: 52% to 100%, Y: 42% to 92%): Completely solid, smooth ${waveColorName} surface with ZERO crowd faces reserved for narrative text. DO NOT DRAW ANY NUMBERS OR LABELS HERE.`,
        `CRITICAL GHOST NUMBERS & DIGIT BAN: ABSOLUTELY ZERO NUMBERS, ZERO DIGITS, ZERO NUMBERED WATERMARKS, ZERO GHOST TEXT ("01", "02", "03", "04", "05", "06", etc.) AND ZERO DIAGRAM LABELS ("1", "2", "3", "4") PAINTED ANYWHERE ON THE ARTWORK! The ${waveColorName} color field MUST be 100% solid, smooth, pure unnumbered ink. ZERO airbrushed numbers, zero decorative numerals, zero ghost digits! The canvas must be 100% sterile of all typography, letters, digits, and numbers.`,
        `ABSOLUTELY ZERO TEXT, ZERO LETTERS, ZERO NUMBERS, ZERO WORDS ANYWHERE ON THE ARTWORK.`,
        `ABSOLUTELY ZERO FLOATING CARDS, ZERO UI CONTAINERS, ZERO DROP-SHADOW BOXES.`,
        `ABSOLUTELY NO DRAWN HORIZONTAL DARK BARS OR BLACK STRIPES ACROSS THE CANVAS.`,
        `ABSOLUTELY NO FULL-BLEED FULL-COLOR LANDSCAPE PHOTOS. ALL PHOTOGRAPHIC ELEMENTS MUST BE BLACK-AND-WHITE CUTOUTS INTEGRATED INTO THE CREAM AND ${waveColorName.toUpperCase()} COLLAGE.`,
        dynamicReferenceClause,
      ].filter(Boolean).join('\n');
    }

    // Untuk infografis non-NarrativeWave selain Chronicle/Radial (04-12), Gemini cukup menghasilkan
    // 1 FOTO DOKUMENTER MURNI full-bleed tanpa teks/kotak/kertas kosong.
    // Seluruh kertas latar, bingkai, grafik SVG, dan tipografi digambar 100% deterministik oleh Chromium.
    return [
      remedyClause,
      `Create a high-resolution, authentic Indonesian photojournalistic documentary PHOTOGRAPH (vertical 4:5 ratio, 100% full-bleed edge-to-edge) specifically depicting: ${params.visualSubject}.`,
      `Photographic Tone & Color Grading: ${dna.style}. Use subtle natural contrast and authentic Indonesian field lighting matching ${p.accentName} and ${p.secondaryName} accents.`,
      `SUBJECT MANDATE: Show 1 clear, dignified, real-world Indonesian documentary scene (farmers, citizens, workers, public facilities, or field infrastructure) directly related to ${params.visualSubject}.`,
      `CRITICAL PURITY & ZERO-LAYOUT MANDATE:`,
      `- FULL-BLEED PHOTOGRAPH ONLY: Fill 100% of the frame with the photograph itself. Do NOT draw paper borders, parchment margins, corner ribbons, flags, or collage frames.`,
      `- ABSOLUTELY ZERO TEXT OR NUMBERS: No words, no letters, no digits, no building signs, no banners, no labels, no logos, and no watermarks anywhere.`,
      `- ABSOLUTELY ZERO UI BOXES OR CHARTS: Do NOT draw any cards, boxes, circles, icons, donut charts, pie charts, timelines, or infographic diagrams.`,
      `- ABSOLUTELY NO CARTOON, ANIME, 3D RENDER, CLIPART, OR STICK FIGURES.`,
    ].filter(Boolean).join('\n');
  }

  const referenceClause = params.withStyleReference
    ? 'ATM DESIGN DNA MANDATE (OBSERVE, EMULATE THEME, MODIFY EXECUTION): The attached reference image defines the target Pinterest-grade design aesthetic. EMULATE its artistic medium, print texture, halftone/cutout collage craft, lighting contrast, and graphic mood. MODIFY the subject matter to depict the Indonesian topic below, apply the mutated ink palette, and arrange the spatial clearing as instructed so the result feels like a fresh, original sister-piece from the same art director—never a literal copy, and with zero text.'
    : '';

  const blueprintClause = params.blueprintName
    ? `Target Poster Template Blueprint: "${params.blueprintName}" — ${params.blueprintDescription || dna.style}. Adapt the composition, framing, and mood specifically to distinguish this template!`
    : '';

  return [
    remedyClause,
    `Create a finished, print-quality graphic poster ARTWORK (vertical 4:5 ratio, 100% full-bleed edge-to-edge) about: ${params.visualSubject}.`,
    blueprintClause,
    `Artistic Medium & Design DNA: ${dna.style}.`,
    `Mutated Ink Palette (ATM Color Adaptation): Use ${p.accentName} as the dominant graphic accent paired with ${p.secondaryName}, printed on ${p.paperName} surface.`,
    `Subject Treatment: Depict authentic Indonesian scenes, objects, or anonymous everyday citizens/workers matching the topic. Integrate dynamic graphic elements (cutout edges, bold color blocks, light beams, or tactile paper layers) faithful to the style DNA.`,
    `Spatial Composition & Negative Space: ${spatial.art} ${spatial.clearing} Keep this designated clearing calm, evenly lit, and unobstructed so expressive display typography can be layered cleanly on top.`,
    referenceClause,
    'CRITICAL PURITY MANDATE: Absolutely no text of any kind anywhere on the image: no letters, no words, no numbers, no signage, no labels, no logos, no watermarks, and no fake writing.',
  ]
    .filter(Boolean)
    .join('\n');
}

