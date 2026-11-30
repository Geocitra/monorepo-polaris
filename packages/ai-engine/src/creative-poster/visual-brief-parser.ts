import { getTextCompletionClient } from '../client.js';
import { AiTelemetryService } from '../telemetry/ai-telemetry.service.js';

export interface ParsedVisualBrief {
  visualFormat: 'poster' | 'infographic';
  paletteOverride?: {
    accentHex: string;
    secondaryHex: string;
  };
  styleDirection?: string;
  mustIncludeObjects?: string[];
  requestedPointCount?: number;
}

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

/**
 * Menerjemahkan prompt bahasa alami user menjadi Design Spec JSON terstruktur
 * (warna pilihan, gaya visual, objek wajib, jumlah poin) sebelum image AI dipanggil.
 */
export class VisualBriefParser {
  public static async parse(params: {
    prompt: string;
    explicitFormat?: 'poster' | 'infographic';
    tenantId?: string;
  }): Promise<ParsedVisualBrief> {
    const cleanPrompt = (params.prompt || '').trim();
    const fallbackFormat: 'poster' | 'infographic' =
      params.explicitFormat ||
      (/\b(infografis|grafik|chart|statistik|apbd|lkpj|persen|pilar|timeline)\b/i.test(cleanPrompt)
        ? 'infographic'
        : 'poster');

    if (cleanPrompt.length < 15) {
      return { visualFormat: fallbackFormat };
    }

    const telemetry = AiTelemetryService.startTrace({
      operation: 'visual-brief-parser',
      channel: 'WEB_STUDIO',
      activityType: 'PROMPT_BRIEF_PARSING',
      model: 'gpt-4o-mini',
      tenantId: params.tenantId,
      metadata: { promptLength: cleanPrompt.length },
    });

    try {
      const { client, isRouter, resolveModel } = getTextCompletionClient();
      const model = isRouter
        ? resolveModel('gpt-4o-mini', process.env.POSTER_COPY_MODEL || 'gemini-3.8-flash')
        : 'gpt-4o-mini';

      const res = await client.chat.completions.create({
        model,
        temperature: 0.1,
        max_tokens: 350,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: [
              'You extract structured visual design preferences from an Indonesian user prompt.',
              'Return JSON with optional keys:',
              '- visualFormat: "poster" | "infographic"',
              '- paletteOverride: { accentHex: "#RRGGBB", secondaryHex: "#RRGGBB" } ONLY if user explicitly requests a color/palette (e.g. hijau toska, biru navy, merah marun).',
              '- styleDirection: concise English art-direction phrase if user specifies a visual style (e.g. minimalist modern editorial, documentary photography, retro risograph).',
              '- mustIncludeObjects: string[] of specific visual subjects/objects user asks to show (in English, max 4 items).',
              '- requestedPointCount: integer 3..6 ONLY if user explicitly mentions how many points/pillars.',
              'If user does not specify a preference, omit that key.',
            ].join('\n'),
          },
          { role: 'user', content: cleanPrompt },
        ],
      });

      const raw = res.choices[0]?.message?.content || '{}';
      const parsed = JSON.parse(raw) as Record<string, any>;

      await telemetry.endTrace({
        inputTokens: res.usage?.prompt_tokens || 0,
        outputTokens: res.usage?.completion_tokens || 0,
        status: 'SUCCESS',
      });

      const paletteOverride =
        parsed.paletteOverride &&
        HEX_RE.test(String(parsed.paletteOverride.accentHex || '')) &&
        HEX_RE.test(String(parsed.paletteOverride.secondaryHex || ''))
          ? {
              accentHex: String(parsed.paletteOverride.accentHex),
              secondaryHex: String(parsed.paletteOverride.secondaryHex),
            }
          : undefined;

      const requestedPointCount =
        typeof parsed.requestedPointCount === 'number' &&
        parsed.requestedPointCount >= 3 &&
        parsed.requestedPointCount <= 6
          ? Math.round(parsed.requestedPointCount)
          : undefined;

      return {
        visualFormat:
          params.explicitFormat ||
          (parsed.visualFormat === 'infographic' || parsed.visualFormat === 'poster'
            ? parsed.visualFormat
            : fallbackFormat),
        paletteOverride,
        styleDirection:
          typeof parsed.styleDirection === 'string' && parsed.styleDirection.trim()
            ? parsed.styleDirection.trim().slice(0, 180)
            : undefined,
        mustIncludeObjects: Array.isArray(parsed.mustIncludeObjects)
          ? parsed.mustIncludeObjects
              .map((s: unknown) => String(s || '').trim())
              .filter(Boolean)
              .slice(0, 4)
          : undefined,
        requestedPointCount,
      };
    } catch {
      await telemetry.endTrace({
        inputTokens: 0,
        outputTokens: 0,
        status: 'FAILED',
      }).catch(() => {});
      return { visualFormat: fallbackFormat };
    }
  }
}
