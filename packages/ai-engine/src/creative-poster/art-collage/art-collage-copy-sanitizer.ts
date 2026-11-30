import { MasterEditorialSanitizer } from '../../master-editorial-sanitizer.js';
import type { CreativePosterArchetype } from '../types.js';
import { isInfographicArchetype } from '@polaris/shared-types';
import type { ArtCollageCopy } from './art-collage.types.js';

// =============================================================================
// 5. OTAK TEKS: COPY AI DARI TOPIK YANG SAMA
// =============================================================================
export const COPY_LIMITS = {
  kicker: 64,
  headline: 58,
  deck: 380,
  pointLabel: 54,
  pointText: 350,
  closing: 220,
};

function stripTrailingConnectors(text: string): string {
  return text
    .replace(/\s*(?:&|\/|-|•|,|:|;|\bdan\b|\batau\b|\bdi\b|\bke\b|\bdari\b|\buntuk\b|\bpada\b|\bdengan\b|\bbagi\b|\bdalam\b|\boleh\b|\bserta\b|\byang\b)\s*$/gi, '')
    .trim();
}

export function clampWords(text: string, max: number): string {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return stripTrailingConnectors(clean) || clean;
  const words = clean.split(' ');
  let out = '';
  for (const w of words) {
    const next = out ? `${out} ${w}` : w;
    if (next.length > max) break;
    out = next;
  }
  const stripped = stripTrailingConnectors(out);
  return stripped || out || clean.slice(0, max);
}

function clampSentence(text: string, max: number): string {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const sliced = clean.slice(0, max);
  const stop = Math.max(sliced.lastIndexOf('.'), sliced.lastIndexOf(';'));
  if (stop >= max * 0.55) return sliced.slice(0, stop + 1).trim();
  return `${clampWords(clean, max - 1).replace(/[,;:\s]+$/, '')}.`;
}

/**
 * Membersihkan judul poin (label) dari kata-kata instruksi template / meta-label kaku
 * agar judul poin selalu terdengar alami, luwes, jurnalistik, dan relevan langsung dengan topik.
 */
function cleanEditorialPointLabel(rawLabel: string, fallbackIdx: number, topic?: string): string {
  const safeTopic = String(topic || 'Advokasi');
  let cleaned = String(rawLabel || '')
    .replace(/\s*\/\/+\s*/g, ' ')
    .replace(/^\s*(?:POIN|INDIKATOR|TONGGAK|FASE|TAHAP|DIMENSI|PILAR|FOKUS|BUTIR)\s*(?:0?\d+|[IVX]+)\s*[:.•\-–—]*\s*/i, '')
    .replace(/^\s*0?\d+\s*[:.•\-–—]+\s*/, '')
    .replace(/\(\s*POIN\s*0?\d+\s*[-–—]\s*POIN\s*0?\d+\s*\)/gi, '')
    .replace(/\b(?:CLOSINGLINE|CLOSING\s*LINE|VISUALSUBJECT|VISUAL\s*SUBJECT|PROMPT)\b/gi, '')
    .trim();

  // Hilangkan frasa meta-prompt kaku bila AI tidak sengaja menyalinnya
  const metaReplacements: Array<[RegExp, string]> = [
    [/^DIAGNOSA\s+MASALAH\s+(?:DAN\s+KESENJANGAN\s*)?/i, 'PEMETAAN KEBUTUHAN '],
    [/^PETA\s+SEBARAN\s+WILAYAH\s+PRIORITAS$/i, `FOKUS WILAYAH ${safeTopic.split(' ').slice(0, 2).join(' ')}`],
    [/^PETA\s+SEBARAN\s+/i, 'CAKUPAN WILAYAH '],
    [/^SKEMA\s+PROGRAM\s+INTERVENSI\s*/i, 'MEKANISME LAYANAN '],
    [/^PROYEKSI\s+DAMPAK\s+JANGKA\s+PANJANG$/i, `TARGET KEBERHASILAN ${safeTopic.split(' ').slice(0, 2).join(' ')}`],
    [/^PROYEKSI\s+DAMPAK\s+/i, 'TARGET CAPAIAN '],
    [/^LANJUTAN\s+ANALISIS\s*(?:&\s*RENCANA\s+AKSI)?\s*/i, 'STRATEGI PELAKSANAAN '],
  ];

  for (const [pattern, replacement] of metaReplacements) {
    if (pattern.test(cleaned)) {
      cleaned = cleaned.replace(pattern, replacement).trim();
    }
  }

  cleaned = MasterEditorialSanitizer.cleanHeadline(cleaned);
  if (!cleaned || cleaned.length < 4) {
    const topicShort = clampWords(MasterEditorialSanitizer.cleanHeadline(safeTopic), 24).toUpperCase();
    const naturalFallbacks = [
      `AKSES & KEBUTUHAN ${topicShort}`,
      `PRIORITAS WILAYAH SASARAN`,
      `MEKANISME PELAKSANAAN PROGRAM`,
      `PENINGKATAN FASILITAS LAYANAN`,
      `PENGAWASAN & AKUNTABILITAS DATA`,
      `TARGET MANFAAT MASYARAKAT`,
    ];
    cleaned = naturalFallbacks[fallbackIdx % naturalFallbacks.length]!;
  }

  return clampWords(cleaned, COPY_LIMITS.pointLabel).toUpperCase();
}

function cleanEditorialSectionHeading(rawHeading: string | undefined, topic?: string): string {
  const safeTopic = String(topic || 'Advokasi');
  let cleaned = String(rawHeading || '')
    .replace(/\s*\/\/+\s*/g, ' ')
    .replace(/\(\s*POIN\s*0?\d+\s*[-–—]\s*POIN\s*0?\d+\s*\)/gi, '')
    .replace(/\bLANJUTAN\s+ANALISIS\s*(?:&|DAN)?\s*RENCANA\s+AKSI\b/gi, '')
    .replace(/\bPOIN\s*0?\d+\b/gi, '')
    .replace(/^[\s✦◈•:.\-–—]+|[\s✦◈•:.\-–—]+$/g, '')
    .trim();

  if (!cleaned || cleaned.length < 6) {
    const topicCore = clampWords(MasterEditorialSanitizer.cleanHeadline(safeTopic), 28).toUpperCase();
    cleaned = `STRATEGI IMPLEMENTASI & TARGET ${topicCore}`;
  }
  return clampWords(cleaned, 52).toUpperCase();
}

export function finalizeCopy(
  raw: Partial<ArtCollageCopy> & Record<string, any>,
  topic: string,
  archetype?: CreativePosterArchetype
): ArtCollageCopy {
  const s = (t?: string) => MasterEditorialSanitizer.sanitize(t || '');

  // 1. Ambil array points dari berbagai kemungkinan key (points, items, pillars, steps, keyPoints, butir)
  const rawPointsCandidate =
    raw.points || raw.items || raw.pillars || raw.steps || raw.keyPoints || raw.butir || [];

  const pointsArray = Array.isArray(rawPointsCandidate)
    ? rawPointsCandidate
    : typeof rawPointsCandidate === 'object' && rawPointsCandidate !== null
    ? Object.values(rawPointsCandidate)
    : [];

  const isInfographic = isInfographicArchetype(archetype);
  const isAdvocacyPillars = archetype === 'INFOGRAPHIC_ADVOCACY_PILLARS';
  const targetPoints = isAdvocacyPillars ? 5 : (isInfographic ? 6 : 3);
  const maxPoints = targetPoints;

  const points = pointsArray
    .map((pt: any, idx: number) => {
      if (typeof pt === 'string') {
        if (pt.includes(':')) {
          const colonIdx = pt.indexOf(':');
          const lbl = pt.slice(0, colonIdx).trim();
          const txt = pt.slice(colonIdx + 1).trim();
          return {
            label: cleanEditorialPointLabel(lbl, idx, topic),
            text: clampSentence(s(txt), COPY_LIMITS.pointText),
          };
        }
        return {
          label: cleanEditorialPointLabel('', idx, topic),
          text: clampSentence(s(pt), COPY_LIMITS.pointText),
        };
      }
      if (typeof pt === 'object' && pt !== null) {
        const rawLabel = String(pt.label || pt.title || pt.name || pt.step || pt.pilar || pt.heading || '').replace(/\s*\/\/+\s*/g, ' ');
        const rawText = String(pt.text || pt.description || pt.desc || pt.content || pt.detail || pt.uraian || '').replace(/\s*\/\/+\s*/g, ' ');
        return {
          label: cleanEditorialPointLabel(rawLabel, idx, topic),
          text: clampSentence(s(rawText), COPY_LIMITS.pointText),
        };
      }
      return null;
    })
    .filter((pt): pt is { label: string; text: string } => {
      if (!pt || (!pt.label && !pt.text)) return false;
      const lblLower = (pt.label || '').toLowerCase();
      const txtLower = (pt.text || '').toLowerCase();
      if (
        lblLower.includes('closingline') ||
        lblLower.includes('closing line') ||
        lblLower.includes('visualsubject') ||
        lblLower.includes('visual subject') ||
        lblLower.includes('prompt') ||
        txtLower.includes('closingline') ||
        txtLower.includes('visualsubject') ||
        txtLower.includes('a farmer inspecting') ||
        txtLower.includes('documentary photograph')
      ) {
        return false;
      }
      return true;
    });

  // Parse stats (3 sampai 4 KPI highlight metrics) untuk infografis — label ringkas 2-3 kata (maks 24 karakter) agar tidak berdesakan
  const rawStatsCandidate = raw.stats || raw.kpis || raw.metrics || [];
  let stats: Array<{ value: string; label: string }> = [];
  if (Array.isArray(rawStatsCandidate) && rawStatsCandidate.length > 0) {
    const seenStatValues = new Set<string>();
    stats = rawStatsCandidate
      .map((st: any) => ({
        value: clampWords(String(st.value || st.angka || st.metric || '').replace(/\s*\/\/+\s*/g, ' ').toUpperCase(), 14),
        label: clampWords(String(st.label || st.title || st.keterangan || '').replace(/\s*\/\/+\s*/g, ' '), 24),
      }))
      .filter((st) => {
        if (!st.value || !st.label) return false;
        const key = `${st.value}|${st.label.toLowerCase()}`;
        if (seenStatValues.has(key)) return false;
        seenStatValues.add(key);
        return true;
      })
      .slice(0, 4);
  }

  // Jika stats belum lengkap dari AI, gunakan indikator makro yang BEDA dari points
  if (isInfographic && stats.length < 4) {
    const fallbackMacroStats = [
      { value: '27 KAB/KOTA', label: 'Cakupan Evaluasi Wilayah' },
      { value: 'TRIWULAN IV', label: 'Siklus Pemantauan Data' },
      { value: 'PRIORITAS A', label: 'Klasifikasi Intervensi' },
      { value: 'TERPADU', label: 'Integrasi Lintas Sektor' },
    ];
    for (const fb of fallbackMacroStats) {
      if (stats.length >= 4) break;
      if (!stats.some((s) => s.value === fb.value)) {
        stats.push(fb);
      }
    }
  }

  // DEDUPLIKASI KETAT ANTAR POINTS & ANTARA STATS VS POINTS
  const statTokens = new Set(
    stats.map((st) => `${st.value} ${st.label}`.toUpperCase().replace(/[^A-Z0-9%.,]/g, ' ').trim())
  );
  const seenLabels = new Set<string>();
  const seenTexts = new Set<string>();
  const uniquePoints: Array<{ label: string; text: string; badge?: string }> = [];

  for (const pt of points) {
    const normLabel = pt.label.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const normText = pt.text.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 55);
    if (!normLabel || !normText) continue;
    if (seenLabels.has(normLabel) || seenTexts.has(normText)) {
      continue; // Buang poin duplikat!
    }
    // Cek apakah label poin persis menyalin salah satu KPI stat
    let finalLabel = pt.label;
    for (const st of stats) {
      if (
        st.value.length >= 2 &&
        finalLabel.includes(st.value) &&
        finalLabel.toLowerCase().includes(st.label.split(' ')[0]?.toLowerCase() || '___')
      ) {
        // Ubah fokus judul poin agar tidak kembar dengan KPI di atas
        finalLabel = clampWords(
          `PEMERATAAN ${finalLabel.replace(st.value, '').replace(/^[\s•/-]+/, '').trim()}`,
          COPY_LIMITS.pointLabel
        ).toUpperCase();
      }
    }
    seenLabels.add(normLabel);
    seenTexts.add(normText);
    uniquePoints.push({ label: finalLabel, text: pt.text, badge: (pt as any).badge });
    if (uniquePoints.length >= maxPoints) break;
  }

  const finalPoints = uniquePoints;

  // Jika butir data unik kurang dari targetPoints, lengkapi dengan dimensi analisis berbeda yang lengkap, relevan & alami
  if (isInfographic && finalPoints.length < targetPoints) {
    const topicShort = clampWords(MasterEditorialSanitizer.cleanHeadline(topic), 22).toUpperCase();
    const supplementals: Array<{ label: string; text: string; badge?: string }> = [
      {
        label: `CAKUPAN AKSES & PRIORITAS WILAYAH`,
        text: `Identifikasi kecamatan dan desa dengan tingkat kebutuhan tertinggi terkait ${topic} guna memastikan distribusi kuota program dan intervensi anggaran tersalurkan tepat sasaran ke wilayah yang paling membutuhkan.`,
        badge: 'INDIKATOR KUNCI',
      },
      {
        label: `VALIDASI DATA PENERIMA MANFAAT`,
        text: 'Pemutakhiran basis data warga sasaran secara berkala setiap semester lintas instansi daerah untuk menutup celah ketidaktepatan penyaluran serta menjamin akurasi layanan di lapangan.',
        badge: 'PROGRAM INTERVENSI',
      },
      {
        label: `STANDARISASI SARANA & FASILITAS`,
        text: 'Peningkatan kapasitas fasilitas pelayanan publik, rehabilitasi sarana penunjang, serta pemerataan akses konektivitas warga di zona prioritas agar standar pelayanan minimum terpenuhi secara merata.',
      },
      {
        label: `PENGAWASAN REALISASI ANGGARAN`,
        text: 'Pelaksanaan pengawasan berlapis terhadap serapan pagu anggaran daerah dan capaian fisik program agar setiap alokasi dana memberikan dampak terukur bagi peningkatan kesejahteraan warga.',
        badge: 'TARGET PENURUNAN',
      },
      {
        label: `PELIBATAN WARGA & KANAL PENGADUAN`,
        text: 'Pembukaan kanal pelaporan masyarakat dan pelibatan komunitas lokal secara transparan dalam mengawal mutu pelaksanaan program serta mempercepat tindak lanjut kendala teknis di lapangan.',
      },
      {
        label: `TARGET KEBERLANJUTAN ${topicShort}`,
        text: 'Pengukuran indikator kinerja utama secara berkala sebagai landasan penyempurnaan regulasi daerah, perluasan cakupan manfaat, dan penguatan kemandirian masyarakat jangka panjang.',
      },
    ];
    for (const sup of supplementals) {
      if (finalPoints.length >= targetPoints) break;
      const normLbl = sup.label.replace(/[^A-Z0-9]/g, '');
      if (!seenLabels.has(normLbl)) {
        seenLabels.add(normLbl);
        finalPoints.push(sup);
      }
    }
  }

  // Lengkapi badge tematik untuk arketipe Gelombang Naratif Merah jika belum disediakan oleh AI
  if (archetype === 'INFOGRAPHIC_NARRATIVE_WAVE') {
    if (finalPoints[0] && !finalPoints[0].badge) finalPoints[0].badge = 'INDIKATOR KUNCI';
    if (finalPoints[1] && !finalPoints[1].badge) finalPoints[1].badge = 'PROGRAM INTERVENSI';
    if (finalPoints[3] && !finalPoints[3].badge) {
      const t = `${topic} ${finalPoints[3].label || ''}`.toLowerCase();
      if (/stunting|kemiskinan|rusak|sampah|pengangguran|kriminal|inflasi|banjir/.test(t)) {
        finalPoints[3].badge = 'TARGET PENURUNAN';
      } else if (/pangan|tani|panen|produksi|swasembada|bibit|pupuk|sawah/.test(t)) {
        finalPoints[3].badge = 'TARGET PRODUKSI & DISTRIBUSI';
      } else if (/sekolah|guru|siswa|kuliah|didik|pendidikan/.test(t)) {
        finalPoints[3].badge = 'STANDAR MUTU PENDIDIKAN';
      } else if (/sehat|rsud|puskesmas|medis|kesehatan/.test(t)) {
        finalPoints[3].badge = 'STANDAR LAYANAN MEDIS';
      } else if (/anggaran|dana|hibah|bansos|bantuan/.test(t)) {
        finalPoints[3].badge = 'ALOKASI SASARAN BANTUAN';
      } else {
        finalPoints[3].badge = 'SASARAN PRIORITAS';
      }
    }
  }

  // Jika setelah diparse finalPoints masih kurang dari 2, lengkapi dari topik agar tidak gagal
  if (finalPoints.length < 2) {
    if (finalPoints.length === 1) {
      finalPoints.push({
        label: 'ARAH SOLUSI KEBIJAKAN',
        text: `Implementasi kebijakan terukur dan pengawasan komprehensif atas ${topic}.`,
      });
    } else {
      finalPoints.push(
        { label: 'URGENSI PENANGANAN ISU', text: `Persoalan ${topic} memerlukan perhatian dan penanganan berbasis data riil.` },
        { label: 'ARAH SOLUSI KEBIJAKAN', text: 'Penyusunan regulasi komprehensif dan alokasi sumber daya tepat sasaran.' }
      );
    }
  }

  // 2. Normalisasi headline
  const rawHeadline = raw.headline || raw.title || raw.judul || raw.mainTitle || topic;

  let sanitizedKicker = s(raw.kicker || raw.rubrik || raw.category || 'TELAAH ISU');
  sanitizedKicker = sanitizedKicker
    .replace(/\s*\/\/+\s*/g, ' • ')
    .replace(/\b(?:catatan|langkah|agenda|fokus|kabar)\s+parlemen\b/gi, 'TELAAH KEBIJAKAN')
    .replace(/\bparlemen(?:\s+ri)?\b/gi, 'KEBIJAKAN PUBLIK');

  // 3. Parse & normalisasi chart (Pie / Donut Chart 4 segmen yang jumlahnya 100%)
  // PANTANGAN: DILARANG MEMBUAT CHART UNTUK TEMPLATE TANPA DIAGRAM (ADVOCACY PILLARS, RADIAL CLOCK)
  const allowsChart =
    isInfographic &&
    !isAdvocacyPillars &&
    archetype !== 'INFOGRAPHIC_RADIAL_CLOCK';
  const rawChartCandidate = (raw as any).chart || (raw as any).pieChart || (raw as any).grafik;
  let chart: ArtCollageCopy['chart'] = undefined;
  if (allowsChart) {
    const rawSlices = Array.isArray(rawChartCandidate?.slices || rawChartCandidate?.data || rawChartCandidate?.items)
      ? rawChartCandidate.slices || rawChartCandidate.data || rawChartCandidate.items
      : [];
    const parsedSlices = rawSlices
      .map((sl: any) => ({
        label: clampWords(String(sl.label || sl.name || sl.kategori || '').replace(/\s*\/\/+\s*/g, ' '), 24).toUpperCase(),
        percentage: Math.max(5, Math.round(Number(String(sl.percentage ?? sl.value ?? sl.persen ?? 0).replace(/[^0-9.]/g, '')) || 0)),
      }))
      .filter((sl: { label: string; percentage: number }) => Boolean(sl.label) && sl.percentage > 0)
      .slice(0, 4);

    if (parsedSlices.length >= 3) {
      const sum = parsedSlices.reduce((acc: number, s: { percentage: number }) => acc + s.percentage, 0) || 100;
      const normalized = parsedSlices.map((s: { label: string; percentage: number }) => ({
        label: s.label,
        percentage: Math.max(5, Math.round((s.percentage / sum) * 100)),
      }));
      const diff = 100 - normalized.reduce((acc: number, s: { percentage: number }) => acc + s.percentage, 0);
      if (normalized[0]) normalized[0].percentage += diff;

      // Ensure all slice percentages are strictly unique to prevent duplicate chart numbers
      const seenPcts = new Set<number>();
      for (let i = 0; i < normalized.length; i++) {
        while (seenPcts.has(normalized[i]!.percentage)) {
          normalized[i]!.percentage += 1;
          if (normalized[0] && i !== 0 && normalized[0]!.percentage > 10) normalized[0]!.percentage -= 1;
        }
        seenPcts.add(normalized[i]!.percentage);
      }

      chart = {
        title: clampWords(
          String(rawChartCandidate?.title || 'PROPORSI DISTRIBUSI & ALOKASI PROGRAM').replace(/\s*\/\/+\s*/g, ' '),
          38
        ).toUpperCase(),
        type: 'DONUT',
        slices: normalized,
      };
    } else {
      chart = {
        title: 'PROPORSI ALOKASI & FOKUS INTERVENSI',
        type: 'DONUT',
        slices: [
          { label: 'LAYANAN UTAMA', percentage: 44 },
          { label: 'BANTUAN SASARAN', percentage: 26 },
          { label: 'SARANA PENDUKUNG', percentage: 18 },
          { label: 'EVALUASI BERKALA', percentage: 12 },
        ],
      };
    }
  }

  const sectionHeading = isInfographic
    ? cleanEditorialSectionHeading((raw as any).sectionHeading || (raw as any).subHeading || (raw as any).lowerHeading, topic)
    : undefined;

  return {
    kicker: clampWords(sanitizedKicker, COPY_LIMITS.kicker).toUpperCase(),
    headline: clampWords(
      MasterEditorialSanitizer.cleanHeadline(rawHeadline, topic),
      COPY_LIMITS.headline
    ).toUpperCase(),
    deck: clampSentence(s(raw.deck || raw.summary || raw.ringkasan || `Telaah substansial mengenai ${topic}.`), COPY_LIMITS.deck),
    stats,
    chart,
    sectionHeading,
    points: finalPoints,
    closingLine: clampSentence(s(raw.closingLine || raw.closing || 'Komitmen terukur bagi transparansi dan kemaslahatan publik.'), COPY_LIMITS.closing),
    visualSubject:
      (raw.visualSubject || '').trim() ||
      (isInfographic
        ? `authentic realistic documentary photograph of everyday Indonesian citizens, workers, and public environment directly related to: ${topic}`
        : `everyday Indonesian civic life directly related to: ${topic}`),
  };
}
