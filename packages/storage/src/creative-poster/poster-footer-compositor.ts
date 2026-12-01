import sharp from 'sharp';

export interface ComposeFooterOptions {
  imageBuffer: Buffer;
  mimeType?: string;
  authorName?: string | null;
  roleSubtitle?: string | null;
  accentHex?: string;
}

export interface ComposeFooterResult {
  buffer: Buffer;
  mimeType: string;
  applied: boolean;
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function normalizeHex(hex?: string): string {
  if (hex && /^#[0-9a-fA-F]{6}$/.test(hex.trim())) {
    return hex.trim();
  }
  return '#0F172A';
}

/**
 * Menempelkan strip footer deterministik di bagian paling bawah gambar poster/infografis
 * menggunakan sharp + SVG tanpa menyentuh atau menutupi konten visual utama.
 */
export class PosterFooterCompositor {
  public static async applyOfficialFooter(
    options: ComposeFooterOptions
  ): Promise<ComposeFooterResult> {
    const cleanAuthor = (options.authorName || '').trim();
    const cleanRole = (options.roleSubtitle || '').trim();
    const fallbackMime = options.mimeType || 'image/png';

    if (!cleanAuthor) {
      return { buffer: options.imageBuffer, mimeType: fallbackMime, applied: false };
    }

    const img = sharp(options.imageBuffer);
    const meta = await img.metadata();
    const width = meta.width || 960;
    const height = meta.height || 1280;

    const stripHeight = Math.max(54, Math.round(height * 0.068));
    const padX = Math.round(width * 0.045);
    const accentHex = normalizeHex(options.accentHex);
    const bgColor = '#0F172A';
    const fontFamily = 'DejaVu Sans, Liberation Sans, Noto Sans, Arial, sans-serif';

    const nameFontSize = Math.max(15, Math.round(stripHeight * 0.34));
    const roleFontSize = Math.max(12, Math.round(stripHeight * 0.25));
    const centerY = Math.round(stripHeight * 0.56);

    const safeAuthor = escapeXml(cleanAuthor);
    const safeRole = cleanRole ? escapeXml(cleanRole) : '';

    const svgOverlay = Buffer.from(
      `<svg width="${width}" height="${stripHeight}" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="${width}" height="${stripHeight}" fill="${bgColor}" />
        <rect x="0" y="0" width="${width}" height="${Math.max(3, Math.round(stripHeight * 0.06))}" fill="${accentHex}" />
        <text x="${padX}" y="${centerY}" font-family="${fontFamily}" font-size="${nameFontSize}" font-weight="700" fill="#FFFFFF" dominant-baseline="middle">${safeAuthor}</text>
        ${
          safeRole
            ? `<text x="${width - padX}" y="${centerY}" font-family="${fontFamily}" font-size="${roleFontSize}" font-weight="600" fill="#CBD5E1" text-anchor="end" dominant-baseline="middle">${safeRole}</text>`
            : ''
        }
      </svg>`
    );

    const pipeline = img
      .extend({
        bottom: stripHeight,
        background: bgColor,
      })
      .composite([
        {
          input: svgOverlay,
          top: height,
          left: 0,
        },
      ]);

    let outBuffer: Buffer;
    let outMime = fallbackMime;
    if (fallbackMime === 'image/webp') {
      outBuffer = await pipeline.webp({ quality: 92 }).toBuffer();
    } else if (fallbackMime === 'image/jpeg') {
      outBuffer = await pipeline.jpeg({ quality: 92 }).toBuffer();
    } else {
      outBuffer = await pipeline.png().toBuffer();
      outMime = 'image/png';
    }

    return {
      buffer: outBuffer,
      mimeType: outMime,
      applied: true,
    };
  }
}
