import type { PosterLayerManifest } from './poster-layer-manifest.js';

export const FIXED_POSTER_WIDTH = 1080;
export const FIXED_POSTER_HEIGHT = 1350;
export const FIXED_POSTER_ASPECT_RATIO = '4:5' as const;

/** Escape teks dinamis (hasil AI / input user) sebelum disisipkan ke HTML. */
export function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/\s*\/\/+\s*/g, ' • ')
    .replace(/\(\s*POIN\s*0?\d+\s*[-–—]\s*POIN\s*0?\d+\s*\)/gi, '')
    .replace(/\s*(?:&|\/|-|•)\s*$/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Validasi warna hex agar nilai dari AI tidak bisa menyuntik CSS. */
export function safeHex(value: string | undefined, fallback: string): string {
  return value && /^#[0-9a-fA-F]{3,8}$/.test(value) ? value : fallback;
}

/** Validasi aman untuk src <img> (data URI base64 atau HTTP/HTTPS) tanpa merusak karakter base64 `//`. */
export function safeImgSrc(value: string | undefined): string {
  if (!value) return '';
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(value)) {
    return value;
  }
  if (/^https?:\/\/[^\s"'<>]+$/.test(value)) {
    return value;
  }
  return '';
}

export interface ChromiumPosterPoint {
  label: string;
  text: string;
  badge?: string;
  metric?: string;
}

export interface ChromiumPosterStat {
  value: string;
  label: string;
}

export interface ChromiumPosterChartSlice {
  label: string;
  percentage: number;
}

export interface ChromiumPosterChartData {
  title: string;
  type?: 'PIE' | 'DONUT';
  centerDominantNumber?: string;
  centerDominantLabel?: string;
  slices: ChromiumPosterChartSlice[];
}

export interface ChromiumPosterCopy {
  kicker?: string;
  headline: string;
  deck?: string;
  stats?: ChromiumPosterStat[];
  chart?: ChromiumPosterChartData;
  sectionHeading?: string;
  points?: ChromiumPosterPoint[];
  closingLine?: string;
  banner?: string;
  callout?: string;
}

export interface ChromiumPosterBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ChromiumPosterComposeParams {
  canvasBuffer: Buffer;
  copy: ChromiumPosterCopy;
  zones: {
    headline?: ChromiumPosterBox;
    body?: ChromiumPosterBox;
    footer?: ChromiumPosterBox;
    textTone?: 'LIGHT' | 'DARK';
  };
  palette?: {
    accentHex?: string;
    secondaryHex?: string;
  };
  signature?: string;
  editionTag?: string;
  headerTag?: string;
  badgeTag?: string;
  textToneHint?: 'LIGHT' | 'DARK';
  archetype?: string;
  slotManifest?: any;
  layoutVariant?: number;
  secondaryCanvasBuffers?: Buffer[];
}

export interface ChromiumPosterComposeResult {
  buffer: Buffer;
  sizeBytes: number;
  detectedLuminance: number;
  blendModeUsed: 'multiply' | 'normal';
  /** Peta elemen poster (kartu, badge, judul, paragraf) untuk Magic Layers. Null bila gagal diekstrak. */
  layoutManifest: PosterLayerManifest | null;
}

export interface InfographicLayoutConfig {
  html: string;
  css: string;
}
