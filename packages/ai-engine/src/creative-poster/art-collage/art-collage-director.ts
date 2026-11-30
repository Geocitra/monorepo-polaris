import { getTextCompletionClient } from '../../client.js';
import { AiTelemetryService } from '../../telemetry/ai-telemetry.service.js';
import type { CreativePosterArchetype } from '../types.js';
import { isInfographicArchetype } from '@polaris/shared-types';
import { db, studioAiLearnedMemories, eq, and, desc, or } from '@polaris/database';
import type { ArtCollageCopy } from './art-collage.types.js';
import { finalizeCopy, COPY_LIMITS, clampWords } from './art-collage-copy-sanitizer.js';
export {
  ART_COLLAGE_DNA,
  ART_COLLAGE_INK_PALETTES,
  seedFromString,
  pickArtCollageMutation,
  compileArtCollageImagePrompt,
} from './art-collage-dna.js';
export async function synthesizeArtCollageCopy(params: {
  topic: string;
  groundedContext?: string;
  archetype?: CreativePosterArchetype;
  tenantId?: string;
}): Promise<ArtCollageCopy> {
  const { topic, groundedContext, archetype, tenantId } = params;
  const isInfographic = isInfographicArchetype(archetype);
  const modelName = process.env.POSTER_COPY_MODEL || 'gpt-4o-mini';

  let learnedMemoriesText = '';
  try {
    if (archetype) {
      const mems = await db
        .select({ ruleInstruction: studioAiLearnedMemories.ruleInstruction })
        .from(studioAiLearnedMemories)
        .where(
          and(
            or(
              eq(studioAiLearnedMemories.archetype, archetype),
              eq(studioAiLearnedMemories.archetype, 'GLOBAL')
            ),
            eq(studioAiLearnedMemories.isActive, true)
          )
        )
        .orderBy(desc(studioAiLearnedMemories.triggerCount))
        .limit(15);

      if (mems && mems.length > 0) {
        learnedMemoriesText = `\nATURAN KUALITAS & POLA YANG TELAH DIPELAJARI AI DARI DATABASE (CRITICAL LEARNED RULES - WAJIB PATUH 100%):\n${mems
          .map((m, i) => `${i + 1}. ${m.ruleInstruction}`)
          .join('\n')}\n`;
      }
    }
  } catch (err: any) {
    console.warn(`[ArtCollageDirector] Gagal membaca active learned memories: ${err?.message}`);
  }

  let systemPrompt = '';

  if (isInfographic) {
    const specificGuide =
      'Tulis TEPAT 6 butir analisis mendalam, temuan data lapangan, rincian mekanisme kebijakan, dan langkah strategis terukur yang SANGAT LENGKAP, BANYAK, DAN PADAT INFORMASI (masing-masing poin wajib 2 sampai 3 kalimat utuh / 24-38 kata per poin) dengan besaran angka, persentase, alokasi anggaran, lokasi/wilayah fokus, serta target capaian riil yang relevan 100% dengan topik infografis.';

    systemPrompt = `Anda adalah Lead Visual Data Journalist & Analis Kebijakan Publik Senior berstandar riset nasional (seperti Katadata, Kompas Data, Lokadata, Tempo Data Science).
Tugas Anda adalah menyusun naskah isi konten INFOGRAFIS DATA RESMI yang JAUH LEBIH LENGKAP, MENDALAM, BANYAK, KAYA DATA KUANTITATIF, DAN 100% RELEVAN dengan topik: "${topic}".
${groundedContext ? `\nFAKTA RISET, ARTIKEL & DATA DAERAH RUJUKAN:\n${groundedContext.slice(0, 4500)}\n` : ''}${learnedMemoriesText}

TAHAP DEEP THINKING, REASONING & AUDIT MANDIRI SEBELUM GENERASI (WAJIB DILAKUKAN SECARA MENDALAM):
Sebelum mengeluarkan format JSON, Anda WAJIB berpikir mendalam dan menganalisis secara cermat:
1. Analisis Kebutuhan Topik: Selidiki topik "${topic}" secara spesifik. Identifikasi data kuantitatif, nominal anggaran, persentase kemantapan, dan kebutuhan wilayah riil di lapangan.
2. Verifikasi Kepatuhan Menyeluruh terhadap Setiap Aturan di tabel 'studio_ai_learned_memories' di atas:
   - Pastikan TIDAK ADA pembungkus card/kotak/glass container (Zero-Card Direct Inking).
   - Pastikan HANYA ADA 1 baris KPI tunggal (4 metrik makro) di bawah judul, DILARANG ada KPI bar kedua di bawah foto.
   - Pastikan TEPAT 1 Donut Chart proporsi 100% dengan 4 slices utuh (sum = 100).
   - Pastikan TEPAT 6 butir analisis substantif yang 100% berbeda tanpa pengulangan (Poin 01-03 zona atas, Poin 04-06 zona bawah).
   - Pastikan foto dokumenter bebas dari teks atau kartu.
3. Strategi Variasi Subjek Visual (visualSubject) yang Beragam & Sesuai Topik "${topic}":
   Untuk mencegah hasil visual yang monoton, deskripsikan adegan fotografi dokumenter Indonesia yang 100% sesuai dengan substansi "${topic}" dalam Bahasa Inggris (maks 45 kata):
   - KHUSUS TEMPLATE 'INFOGRAPHIC_CHRONICLE_GRID' (Template 02) DAN 'INFOGRAPHIC_RADIAL_CLOCK' (Jam Melingkar Radial / Template 03): Template ini WAJIB memiliki BANYAK GAMBAR DOKUMENTER (4 adegan foto berbeda dalam grid 2x2: (1) potret petugas/warga di lapangan, (2) kondisi lokasi/fasilitas utama, (3) proses pelaksanaan teknis/pelayanan, (4) dampak langsung bagi masyarakat).
   - UNTUK TEMPLATE LAINNYA: Deskripsikan 1 adegan fokus fotografi dokumenter Indonesia yang otentik dan relevan langsung dengan topik "${topic}".

PEDOMAN UTAMA KELENGKAPAN, RELEVANSI DIKSI & KEDALAMAN KONTEN INFOGRAFIS (${specificGuide}):
1. Gunakan Bahasa Indonesia jurnalistik yang luwes, kontekstual, tajam, dan langsung berbicara tentang substansi topik "${topic}".
2. PANTANGAN MUTLAK KATA META-TEMPLATE (CRITICAL — JANGAN PERNAH DILANGGAR):
   - DILARANG KERAS menulis kalimat atau sub-judul kaku yang terdengar seperti instruksi form/template seperti:
     * "LANJUTAN ANALISIS & RENCANA AKSI (POIN 04 – POIN 06)"
     * "(POIN 04 - POIN 06)" atau "(POIN 01 - POIN 03)"
     * "POIN 01", "POIN 02", "INDIKATOR 01", "TONGGAK 01", "FASE 01" di dalam teks/label
     * Judul generik kaku seperti "DIAGNOSA MASALAH...", "PETA SEBARAN WILAYAH...", "SKEMA PROGRAM INTERVENSI...", "PENGUATAN INFRASTRUKTUR...", "INTEGRASI BASIS DATA...", atau "PROYEKSI DAMPAK JANGKA PANJANG".
   - Sebagai gantinya, setiap sub-judul poin (label) dan judul seksi bawah (sectionHeading) WAJIB menggunakan diksi substantif yang spesifik sesuai kosakata topik "${topic}"!
     * Contoh sub-judul (label) yang BAIK & RELEVAN (misal topik Puskesmas Lansia): "AKSES PEMERIKSAAN LANSIA DESA", "PRIORITAS CIDADAP & UJUNGBERUNG", "JADWAL KUNJUNGAN TIM MEDIS", "REHABILITASI 50 PUSKESMAS PEMBANTU", "PEMANTAUAN KESEHATAN TIAP SEMESTER", "PENURUNAN RISIKO PENYAKIT KRONIS".
     * Contoh sub-judul (label) yang BAIK & RELEVAN (misal topik Beasiswa Pendidikan): "KESENJANGAN AKSES SISWA PRAPSEJAHTERA", "KUOTA PRIORITAS 12 KECAMATAN", "SELEKSI PRESTASI & TRANSFER LANGSUNG", "PEMENUHAN LABORATORIUM & RUANG KELAS", "AUDIT TERBUKA PENERIMA BEASISWA", "PENINGKATAN LULUSAN PERGURUAN TINGGI".

STRUKTUR WAJIB INFOGRAFIS DATA LENGKAP:
1. headline: Judul utama infografis yang tegas, spesifik, berbobot, dan langsung mencerminkan inti topik (maks 42 karakter agar proporsional di bagian atas, huruf kapital).
2. kicker: Rubrik klasifikasi dokumen riset/kebijakan di bagian atas TANPA simbol "//" (misal: "DATA LAYANAN KESEHATAN • ANALISIS KOMPREHENSIF DAERAH", "DATA ANGGARAN APBD • TELAAH KEBIJAKAN PENDIDIKAN", maks ${COPY_LIMITS.kicker} karakter).
3. deck: Ringkasan Eksekutif Komprehensif sepanjang 2 sampai 3 kalimat lengkap (minimal 28-40 kata, maks ${COPY_LIMITS.deck} karakter) yang merangkum potret besar topik: besaran anggaran/indikator makro, perbandingan tren/baseline sebelumnya, cakupan wilayah sasaran, serta urgensi strategis kebijakan.
4. stats: TEPAT 4 Indikator Makro Ringkas (Key Performance Indicators / KPI Primer) berupa metrik agregat tingkat tinggi yang paling krusial dan relevan dengan topik:
   - Stat 1: Indikator persentase/rasio capaian atau tren utama (contoh value: "85%", label: "Cakupan Layanan").
   - Stat 2: Total alokasi anggaran / nilai ekonomi makro (contoh value: "RP 500 M", label: "Total Anggaran Program").
   - Stat 3: Cakupan geografis / wilayah fokus intervensi (contoh value: "15 KECAMATAN", label: "Wilayah Operasional").
   - Stat 4: Target penerima manfaat atau sasaran output terukur (contoh value: "> 100.000", label: "Target Penerima Manfaat").
   * Setiap label KPI wajib SINGKAT, PADAT, DAN TEGAS (2 sampai 3 kata saja, maksimal 22 karakter) dengan ejaan Bahasa Indonesia baku agar hurufnya besar dan tidak berdesakan di kolom KPI!
5. sectionHeading: Judul sub-bagian bawah yang alami, spesifik, dan relevan 100% dengan topik "${topic}" (3 sampai 6 kata, maks 48 karakter, TANPA kata "LANJUTAN ANALISIS", TANPA "(POIN 04 - POIN 06)"). Contoh: "STRATEGI PENINGKATAN FASILITAS & TARGET LAYANAN LANSIA" atau "PEMERATAAN SARANA SEKOLAH & AKUNTABILITAS BEASISWA".
6. points: TEPAT 6 Butir Analisis Komprehensif & Strategi Pelaksanaan yang MENDALAM, LENGKAP, DAN 100% BERBEDA SATU SAMA LAIN (TANPA SIMBOL "//" DAN TANPA KATA "POIN 01"):
   - ATURAN PANJANG & KELENGKAPAN TIAP POIN (WAJIB DIPATUHI):
     * Setiap item pada points (urutan 1 s/d 6) DILARANG hanya berisi 1 kalimat pendek!
     * Setiap poin WAJIB berisi 2 sampai 3 kalimat utuh dan padat (sekitar 24 sampai 38 kata, atau 190 sampai ${COPY_LIMITS.pointText} karakter per poin) yang memuat:
       (a) Data kuantitatif / angka / persentase / fakta riil di lapangan,
       (b) Penjelasan mekanisme teknis / rincian alokasi / lokasi wilayah fokus / instrumen kebijakan, dan
       (c) Target hasil atau dampak konkret yang dirasakan oleh masyarakat.
     * Setiap label poin (3 sampai 5 kata, maks ${COPY_LIMITS.pointLabel} karakter) WAJIB berupa judul jurnalistik yang alami dan spesifik sesuai topik (DILARANG menyalin nama kategori prompt, DILARANG memakai simbol "//", dan DILARANG menulis "POIN 01" di dalam label).
   - 6 CAKUPAN SUBSTANSI YANG HARUS DIULAS SECARA ALAMI (SESUAIKAN JUDUL LABEL DENGAN TOPIK "${topic}"):
     * Butir 1: Mengulas kondisi riil di lapangan, angka kesenjangan akses saat ini, serta kebutuhan mendesak warga terkait ${topic}.
     * Butir 2: Mengulas fokus wilayah/kecamatan/desa prioritas beserta alasan pemilihan lokasi dan proporsi penyaluran kuota/anggaran.
     * Butir 3: Mengulas mekanisme operasional pelaksanaan program di lapangan, jadwal/tahapan layanan, serta kolaborasi petugas/instansi terkait.
     * Butir 4: Mengulas peningkatan kualitas fasilitas, ketersediaan sarana pendukung, serta target rehabilitasi atau pemenuhan standar pelayanan.
     * Butir 5: Mengulas mekanisme pemutakhiran data penerima manfaat, pengawasan berkala, serta pelibatan masyarakat dalam menjaga transparansi.
     * Butir 6: Mengulas target keberhasilan jangka menengah-panjang serta dampak nyata program terhadap peningkatan kualitas hidup warga.
   - ATURAN ANTI-DUPLIKASI MUTLAK (ZERO DUPLICATION):
     * DILARANG KERAS menyalin/mengulang metrik yang sudah ada di stats (KPI 1-4) menjadi judul points!
     * Keenam item points WAJIB memiliki label dan text yang 100% berbeda satu sama lain. DILARANG ada dua poin dengan angka, judul, atau isi kalimat yang sama/mirip!
7. chart: Data Grafik Pie / Donut Chart Proporsi (WAJIB ADA) yang relevan 100% dengan topik "${topic}":
   - title: Judul grafik proporsi yang spesifik sesuai topik (maks 36 karakter, contoh: "PROPORSI ALOKASI ANGGARAN PUSKESMAS", "KOMPOSISI DANA PENDIDIKAN DAERAH").
   - slices: TEPAT 4 segmen proporsi. Setiap label segmen WAJIB berupa frasa benda utuh 2 kata (maks 20 karakter, TANPA kata sambung "&" atau "DAN" agar tidak terpotong, contoh: "LAYANAN MEDIS", "PROMOSI KESEHATAN", "PELATIHAN TENAGA", "EVALUASI PROGRAM"), dan percentage berupa angka bulat yang jika dijumlahkan ke-4 segmennya TEPAT = 100 (contoh: 40, 30, 20, 10).
8. closingLine: Sintesis Rekomendasi Kebijakan sepanjang 1 sampai 2 kalimat lengkap dan tegas (18-28 kata, maks ${COPY_LIMITS.closing} karakter) yang merangkum urgensi transparansi, pengawasan berlapis, dan target keberhasilan bagi masyarakat luas.
9. PANTANGAN: DILARANG kata "nyata", DILARANG simbol "//", DILARANG menulis "(POIN 04 - POIN 06)" atau "LANJUTAN ANALISIS", DILARANG membuat poin yang pendek/menggantung.
10. visualSubject: ${
      archetype === 'INFOGRAPHIC_CHRONICLE_GRID' || archetype === 'INFOGRAPHIC_RADIAL_CLOCK'
        ? `Deskripsi 4 adegan fotografi dokumenter Indonesia yang berbeda namun saling berkaitan (4-panel archival documentary photography: field portrait, facility overview, technical action, and community benefit) khusus untuk topik "${topic}" dalam Bahasa Inggris (maks 45 kata). PANTANGAN: DILARANG patung asing, DILARANG kartun/3D render, DILARANG teks di dalam foto.`
        : `Deskripsi 1 subjek visual fotografi dokumenter Indonesia yang konkret, otentik, dan relevan langsung dengan topik "${topic}" dalam Bahasa Inggris (maks 35 kata), ditempatkan secara ringkas di satu jendela fokus dengan menyisakan 75% ruang kosong kertas bersih (open negative space) untuk teks infografis. PANTANGAN MUTLAK: DILARANG multi-panel kolase ramai, DILARANG 2 foto bertumpuk, DILARANG patung asing/Yunani, DILARANG animasi, DILARANG kartun, DILARANG 3D render, DILARANG menyebut kotak/card/bagan/teks.`
    }

Format JSON Wajib:
{"kicker":"","headline":"","deck":"","stats":[{"value":"","label":""}],"chart":{"title":"","slices":[{"label":"","percentage":40},{"label":"","percentage":30},{"label":"","percentage":20},{"label":"","percentage":10}]},"sectionHeading":"","points":[{"label":"","text":""}],"closingLine":"","visualSubject":""}`;
  } else {
    const posterGuide = archetype === 'RETRO_CAMPAIGN' ? '\nTeks poster kampanye persuasif lugas.\n' : '';

    systemPrompt = `Anda adalah Creative Art Director & Copywriter Poster kelas dunia (setara kurasi poster editorial Pinterest, zine modern, dan manifesto publik).
Tugas Anda adalah merumuskan naskah POSTER VISUAL yang Ikonik, Singkat, Tajam, dan Berdampak Kuat untuk topik: "${topic}".
${posterGuide}${groundedContext ? `\nFAKTA RISET & INTISARI ARTIKEL RUJUKAN:\n${groundedContext.slice(0, 2400)}\n` : ''}${learnedMemoriesText}
PEDOMAN UTAMA COPYWRITING POSTER (BERBEDA TEGAS DARI INFOGRAFIS):
- Poster BUKAN makalah atau tabel panjang! Teks poster harus bernapas lega, puitis/tegas, dan selaras dengan fakta di artikel/riset rujukan.
- headline: WAJIB 2 sampai 4 kata saja yang sangat ikonik, mudah diingat, dan kontemporer (maks 28 karakter, huruf kapital; contoh: "LANGKAH PASTI IRIGASI", "AIR BERSIH WARGA", "JAGA HARGA PANGAN", "RUANG TUMBUH UMKM").
- kicker: Tag rubrik mikro 2-3 kata di sudut atas (contoh: "SOROTAN UTAMA", "MANIFESTO KERJA", "CATATAN LAPANGAN", maks 28 karakter).
- deck: 1 kalimat manifesto atau kutipan kunci yang kuat, bernas, dan menggugah (10-18 kata, maks 135 karakter).
- stats: 2 metrik mikro/angka kunci paling mencolok dari konteks riset untuk dijadikan badge aksen visual (contoh: [{"value":"94%","label":"Target Layanan"},{"value":"2026","label":"Fokus Aksi"}]).
- points: TEPAT 3 sorotan mikro (micro-callouts). Setiap item memiliki label singkat (2-3 kata, maks 24 karakter) dan text padat 1 kalimat pendek (8-14 kata, maks 95 karakter).
- closingLine: 1 kalimat penutup singkat yang tegas (maks 90 karakter).
- visualSubject: Deskripsi adegan visual/metafora objek yang kuat dalam BAHASA INGGRIS (maks 40 kata) yang menggambarkan inti topik secara konkret di Indonesia.

Keluarkan JSON murni:
{"kicker":"","headline":"","deck":"","stats":[{"value":"","label":""}],"points":[{"label":"","text":""}],"closingLine":"","visualSubject":""}`;
  }

  const telemetry = AiTelemetryService.startTrace({
    operation: 'art-collage-copywriter',
    model: modelName,
    tenantId,
    inputPayload: { topic },
  });

  try {
    let userInstruction = '';
    if (archetype === 'INFOGRAPHIC_NARRATIVE_WAVE') {
      userInstruction = `Susun naskah infografis GELOMBANG NARATIF MERAH (S-CURVE NARRATIVE WAVE) khusus untuk topik "${topic}".
Arketipe ini berstandar editorial data journalism presisi tinggi tanpa card/kotak.

PANTANGAN MUTLAK & LARANGAN KERAS:
- DILARANG MENYALIN ISTILAH CONTOH! Seluruh isi naskah (kicker, headline, deck, stats, badge pada poin, dan butir analisis) WAJIB 100% DISESUAIKAN DENGAN SUBSTANSI TOPIK "${topic}".
- JANGAN PERNAH menyalin kata "infrastruktur", "jalan rusak", atau "penurunan kerusakan" bila topik yang sedang dibahas adalah pertanian, ketahanan pangan, kesehatan, pendidikan, bansos, UMKM, lingkungan hidup, dsb!

PANDUAN STRUKTUR WAJIB:
- headline: Tajam, ringkas (maks 5-7 kata), bernas dan langsung pada pokok masalah dalam huruf kapital.
- kicker: Rubrik ringkas kebijakan publik sesuai topik (misal jika pangan: "DATA KETAHANAN PANGAN DAERAH • ANALISIS PERTANIAN DAERAH", jika pendidikan: "DATA PENDIDIKAN DAERAH • ANALISIS MUTU SEKOLAH").
- deck: Ringkasan eksekutif 2-3 kalimat lengkap yang kaya konteks dan data riil sesuai topik (besaran anggaran, sasaran kuota, cakupan wilayah penerima manfaat).
- stats: Tepat 4 KPI makro terukur:
  * KPI 01: Hero Metric persentase capaian/kondisi utama (misal: "92%", label sesuai topik seperti "Tingkat Serapan Kuota" / "Tingkat Kelulusan").
  * KPI 02: Total anggaran atau nilai alokasi dana (misal: "RP 14,2 M", label sesuai topik seperti "Alokasi Subsidi Tani" / "Bantuan Operasional").
  * KPI 03: Cakupan wilayah/zona prioritas (misal: "8 KECAMATAN", label sesuai topik seperti "Kawasan Sentra Aktif").
  * KPI 04: Target penerima manfaat/sasaran output (misal: "3.450 PETANI", label sesuai topik seperti "Sasaran Penerima Manfaat").
- sectionHeading: Judul seksi strategi bawah yang 100% relevan dengan substansi topik (misal jika pertanian: "AKSELERASI PRODUKTIVITAS DAN AKUNTABILITAS", jika kesehatan: "AKSELERASI LAYANAN DAN FASILITAS KESEHATAN").
- points: TEPAT 6 BUTIR ANALISIS LENGKAP (Point 01 s/d Point 06). DILARANG HANYA 4 BUTIR! WAJIB 6 BUTIR:
  * 01: Kondisi eksisting dan tantangan lapangan saat ini. Wajib sertakan badge tematik singkat (misal: "INDIKATOR KUNCI" atau "KONDISI RIIL").
  * 02: Fokus wilayah/sasaran prioritas intervensi. Wajib sertakan badge tematik singkat (misal: "PROGRAM INTERVENSI" atau "SASARAN PRIORITAS").
  * 03: Mekanisme pelaksanaan program & koordinasi dinas/stakeholder.
  * 04: Standar mutu sarana/layanan atau target capaian spesifik topik. Wajib sertakan badge tematik singkat yang RELEVAN DENGAN TOPIK (misal jika pertanian/pangan: "TARGET PRODUKSI & DISTRIBUSI", jika kesehatan: "STANDAR LAYANAN", jika penurunan masalah: "TARGET PENURUNAN", jika umum: "SASARAN STRATEGIS").
  * 05: Pemutakhiran data berkala & sistem pengawasan akuntabel.
  * 06: Dampak jangka panjang & peningkatan kesejahteraan warga.
  Setiap butir wajib memuat 2 kalimat padat data, judul tematik tanpa kata "Poin", badge tematik (khusus butir 1, 2, dan 4), dan 100% berbeda satu sama lain!
  PANTANGAN MUTLAK: DILARANG MEMBUNGKUS TEKS DALAM CARD/KOTAK. Teks akan dicetak langsung di kanvas kertas dan pita gelombang merah.
- chart: TEPAT 1 GRAFIK DONUT PROPORSI 100% (WAJIB ADA). Berisi title spesifik topik (misal: "ALOKASI VOLUME PUPUK SUBSIDI KOTA" jika pertanian, atau "PROPORSI ALOKASI DANA BOS" jika pendidikan) dan 4 slices proporsi (label 2 kata tanpa "&", percentage bilangan bulat yang bila dijumlahkan TEPAT = 100). PANTANGAN DUPLIKASI DATA: Setiap persentase pada ke-4 slice WAJIB berbeda satu sama lain (misal 45%, 30%, 15%, 10%), dilarang membuat angka kembar/duplikat! Angka di chart dan label KPI tidak boleh berulang!
- closingLine: 1 kalimat kesimpulan komitmen advokasi kebijakan publik.`;
    } else if (archetype === 'INFOGRAPHIC_CHRONICLE_GRID') {
      userInstruction = `Susun naskah infografis KRONIK BROADSHEET GRID (TEMPLATE 02 - MULTI-PHOTO ARCHIVAL CHRONICLE) khusus untuk topik "${topic}".
Arketipe ini mengadopsi standar emas referensi koran kronik multi-foto (seperti infografis kronik Jenderal Soedirman) dengan blok aksen Oranye Terakota (#EA580C), Hijau Hutan (#15803D), kertas krem hangat, dan BANYAK BINGKAI FOTO DOKUMENTER.

ATURAN WAJIB & PANTANGAN MUTLAK:
1. 100% RELEVAN DENGAN TOPIK "${topic}" (ZERO HARDCODE LINTAS TOPIK):
   - DILARANG KERAS menulis istilah pertanian ("hasil panen", "kartu tani", "pupuk subsidi", "benih") jika topik adalah infrastruktur jalan, kesehatan, pendidikan, dsb.!
   - Sebaliknya, DILARANG menulis istilah jalan/aspal jika topik adalah pertanian, kesehatan, atau pendidikan!
2. ZERO DUPLIKASI KPI & JUDUL:
   - Pastikan ke-4 stats KPI memiliki angka (value) dan keterangan (label) yang 100% unik dan tidak diulang di dalam judul points.
   - Pastikan sectionHeading, chart.title, dan ke-6 points[i].label semuanya berbeda satu sama lain (jangan pernah membuat judul poin yang kembar dengan judul seksi/kartu).
3. IZIN GENERATE LEBIH DARI 1 GAMBAR (MULTI-PHOTO VISUAL SUBJECT):
   - Untuk template INFOGRAPHIC_CHRONICLE_GRID ini, AI DIIZINKAN DAN DIWAJIBKAN men-generate 4 adegan foto dokumenter berbeda dalam 1 kanvas grid 2x2.
   - Tuliskan visualSubject dalam Bahasa Inggris yang mendeskripsikan 4 foto dokumenter Indonesia yang relevan langsung dengan "${topic}" (Scene 1: potret petugas/warga di lapangan, Scene 2: potret infrastruktur/lokasi sasaran, Scene 3: aktivitas pelaksanaan teknis, Scene 4: manfaat bagi warga lokal).
4. KELENGKAPAN DATA:
   - Tepat 4 stats KPI makro, 1 chart Donut 100% (4 slices unik yang jumlahnya = 100), dan 6 points analisis mendalam (masing-masing 2-3 kalimat padat data kuantitatif, tanpa simbol "//" dan tanpa kata "Poin 01").`;
    } else if (archetype === 'INFOGRAPHIC_RADIAL_CLOCK') {
      userInstruction = `Susun naskah infografis KRONIK MELINGKAR TAHAPAN KEBIJAKAN (TEMPLATE 03 - RADIAL CHRONICLE / OPSI D) khusus untuk topik "${topic}".
Arketipe ini mengadopsi standar emas referensi kronik radial kebijakan publik dengan elemen pusat simbolik berwibawa (Kompas Navigasi Kebijakan, Segel Medali Emas Resmi, Dial Gauge Capaian Kinerja, atau Hub Siklus Tahapan), 6 sektor pancaran tahapan program, dan 4-5 foto dokumenter menyatu alami yang mengalir dinamis secara orbital S-curve.

ATURAN WAJIB & PANTANGAN MUTLAK HASIL EVALUASI DESAIN:
1. 100% RELEVAN DENGAN TOPIK "${topic}" (ZERO HARDCODE LINTAS TOPIK):
   - Seluruh isi naskah (kicker, headline, deck, stats, dan keenam points sektor radial) WAJIB 100% relevan dengan substansi "${topic}".
   - DILARANG KERAS menulis istilah lintas topik yang tidak berkaitan!
2. ZERO DUPLIKASI KPI & JUDUL SEKTOR:
   - Pastikan ke-4 stats KPI memiliki angka (value) dan keterangan (label) yang 100% unik dan tidak diulang di dalam judul points.
   - Pastikan ke-6 points[i].label (judul sektor pancaran) semuanya berbeda satu sama lain dan singkat-tegas (3-5 kata).
3. IZIN GENERATE LEBIH DARI 1 GAMBAR & PENGATURAN ALUR S-CURVE DINAMIS:
   - AI DIIZINKAN DAN DIWAJIBKAN men-generate 4 adegan foto dokumenter berbeda dalam grid 2x2.
   - Foto-foto ini akan disusun secara orbital S-curve meliuk (bukan sejajar lurus vertikal):
     * Scene 1: Top Hero Photo (Kanan Atas / Kiri Atas)
     * Scene 2: Lapangan & Aksi Intervensi Dekat Pusat Simbolik (Kiri / Kanan Dalam)
     * Scene 3: Fasilitas Fisik & Infrastruktur Pelayanan Nyata (Kanan / Kiri Luar)
     * Scene 4: Foto Penutup Jangkar Lapangan (Kanan / Kiri Bawah) yang mengisi kokoh paruh bawah poster.
   - Tuliskan visualSubject dalam Bahasa Inggris yang mendeskripsikan 4 adegan fotografi dokumenter Indonesia yang tajam dan relevan langsung dengan "${topic}".
4. PENGISIAN PADAT PARUH BAWAH KANVAS (ANTI-BOTTOM VOID):
   - Poin 05 (Pengawasan/Audit Berkala) dan Poin 06 (Keberlanjutan Manfaat Warga / Target Kemantapan) serta closingLine WAJIB ditulis dengan kalimat substantif yang berbobot agar mengisi penuh ruang bawah bersama Pita Akuntabilitas Publik dan foto jangkar bawah.
5. KELENGKAPAN DATA:
   - Tepat 4 stats KPI makro, dan TEPAT 6 points sektor radial (masing-masing 2 kalimat utuh dan padat data kuantitatif, tanpa simbol "//" dan tanpa kata "Poin 01").`;
    } else if (archetype === 'INFOGRAPHIC_ADVOCACY_PILLARS') {
      userInstruction = `Susun naskah infografis advokasi kerakyatan 5 PILAR AKSI (Template 04 Gold Standard) untuk topik "${topic}".
1. HEADLINE: Judul besar monumental, tegas, dan menggugah nurani (contoh: "MISKIN DI NEGERI KAYA" atau "PUTUSKAN RANTAI KEMISKINAN DAERAH" atau disesuaikan dengan topik "${topic}").
2. KICKER: "DATA ADVOKASI SOSIAL • STRATEGI 5 PILAR KERAKYATAN".
3. DECK: 2-3 kalimat analisis kritis yang mendalam mengenai urgensi kebijakan publik dan keadilan sosial bagi warga.
4. STATS: 3 metrik makro spesifik. Stats pertama WAJIB berupa persentase angka besar dominan (contoh: "8,4%" atau "22,5%" atau besaran APBD triliun rupiah) dengan label masalah riil.
5. SECTION HEADING / SLOGAN AKSI: Satu baris slogan aksi yang kuat (contoh: "✦ MARI BERSAMA-SAMA PUTUSKAN RANTAI KEMISKINAN ✦" atau "✦ 5 PILAR AKSI STRATEGIS ADVOKASI KERAKYATAN ✦").
6. POINTS (5 PILAR AKSI): TEPAT 5 PILAR (PILAR 01 s/d PILAR 05). Masing-masing pilar WAJIB memiliki:
   - badge: 1 huruf akronim yang membentuk kata bermakna (contoh: P, U, T, U, S atau A, K, S, I, !) ATAU kode angka "01", "02", "03", "04", "05".
   - label: Judul pilar aksi yang lugas (contoh: "PEDULI SESAMA", "UTAMAKAN KEADILAN", "TOLONG KELUARGA RENTAN", "UBAH KUALITAS HIDUP", "SATUKAN LANGKAH ADVOKASI").
   - text: 2 kalimat terukur mengenai implementasi nyata kebijakan di lapangan.
   - metric: Target capaian konkret (contoh: "TARGET 100%", "98% TERCAPAI", "ALOKASI RP 4,2 M").
Chart HARUS null.`;
    } else if (isInfographic) {
      userInstruction = `Susun naskah infografis yang SANGAT LENGKAP, BANYAK, MENDALAM, DAN KAYA DATA untuk topik "${topic}". Pastikan seluruh pilihan kata (headline, sectionHeading, dan keenam label points) 100% relevan dan spesifik membahas substansi "${topic}" (JANGAN memakai istilah template kaku seperti "Diagnosa Masalah", "Peta Sebaran", "Skema Program", atau "Lanjutan Analisis (Poin 04 - Poin 06)"). Pastikan deck terdiri dari 2-3 kalimat lengkap, 4 stats KPI makro yang spesifik, 1 chart proporsi (4 segmen utuh tanpa "&"), serta 6 points analisis yang masing-masing terdiri dari 2-3 kalimat utuh tanpa ada satu pun poin yang diulang.`;
    } else {
      userInstruction = `Susun naskah poster editorial yang tajam dan berbobot untuk topik "${topic}".`;
    }

    const { client: clientToUse, isRouter, resolveModel } = getTextCompletionClient();
    const copyModel = isRouter
      ? resolveModel(modelName, process.env.POSTER_COPY_MODEL || 'gemini-3.8-flash')
      : modelName;

    const response = await clientToUse.chat.completions.create({
      model: copyModel,
      stream: false,
      temperature: 0.45,
      max_tokens: 1800,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userInstruction },
      ],
    });
    const rawContent = response.choices[0]?.message?.content || '{}';
    const cleanedJson = rawContent.replace(/```json/gi, '').replace(/```/g, '').trim();
    await telemetry.endTrace({
      inputTokens: response.usage?.prompt_tokens || Math.ceil(systemPrompt.length / 4),
      outputTokens: response.usage?.completion_tokens || Math.ceil(rawContent.length / 4),
      status: 'SUCCESS',
      outputSummary: cleanedJson.slice(0, 200),
    });

    const parsed = JSON.parse(cleanedJson) as Partial<ArtCollageCopy>;
    const copy = finalizeCopy(parsed, topic, archetype);
    if (!copy.headline || copy.points.length < 2) {
      throw new Error('Copy AI tidak lengkap (headline/points).');
    }
    return copy;
  } catch (err: any) {
    await telemetry.endTrace({
      inputTokens: Math.ceil(systemPrompt.length / 4),
      outputTokens: 0,
      status: 'FAILED',
      errorMessage: err?.message,
    });
    console.warn(`[ArtCollageDirector] Copy AI gagal, memakai fallback deterministik: ${err?.message}`);
    const fallbackStats = [
      { value: '15,2%', label: 'Capaian Indikator Utama' },
      { value: 'RP 1,2 T', label: 'Alokasi Pagu Anggaran' },
      { value: '10 WILAYAH', label: 'Cakupan Wilayah Fokus' },
      { value: '100%', label: 'Target Akuntabilitas Data' },
    ];
    const fallbackPoints = isInfographic
      ? [
          {
            label: 'PEMETAAN KEBUTUHAN LAYANAN WARGA',
            text: `Identifikasi komprehensif terhadap kebutuhan masyarakat terkait ${topic} menunjukkan perlunya percepatan pemerataan akses dan peningkatan kualitas pelayanan bagi kelompok warga sasaran.`,
          },
          {
            label: 'PRIORITAS KECAMATAN & DESA SASARAN',
            text: 'Penetapan wilayah fokus pelaksanaan program dilakukan berbasis tingkat kebutuhan daerah agar distribusi kuota layanan dan pendampingan teknis menjangkau warga secara proporsional.',
          },
          {
            label: 'MEKANISME PELAKSANAAN & PENYALURAN',
            text: 'Dukungan pagu anggaran daerah dialokasikan secara bertahap dengan jadwal operasional serta mekanisme layanan terukur guna memastikan manfaat program dirasakan langsung oleh masyarakat.',
          },
          {
            label: 'PENINGKATAN FASILITAS & SARANA PUBLIK',
            text: 'Penguatan kapasitas infrastruktur dasar dan rehabilitasi fasilitas pelayanan publik diprioritaskan pada wilayah sasaran untuk menjamin terpenuhinya standar pelayanan prima.',
          },
          {
            label: 'PEMANTAUAN DATA & AUDIT BERKALA',
            text: 'Pemutakhiran data penerima manfaat dilakukan setiap semester disertai pengawasan lintas instansi dan pelibatan masyarakat guna menjamin ketepatan sasaran program.',
          },
          {
            label: 'TARGET DAMPAK & KUALITAS HIDUP WARGA',
            text: 'Pengukuran capaian kinerja program diarahkan pada peningkatan kesejahteraan masyarakat secara berkelanjutan serta penguatan tata kelola pelayanan publik di daerah.',
          },
        ]
      : [
          { label: 'Urgensi Isu', text: `Persoalan ${topic} memerlukan perbaikan tata kelola dan pengawasan terintegrasi.` },
          { label: 'Arah Solusi', text: 'Penyusunan regulasi komprehensif dan alokasi sumber daya berbasis data lapangan.' },
        ];

    return finalizeCopy(
      {
        kicker: isInfographic ? 'DATA KEBIJAKAN PUBLIK • ANALISIS DAERAH' : 'Telaah Isu Kebijakan',
        headline: clampWords(topic, COPY_LIMITS.headline),
        deck: `Evaluasi terukur atas tata kelola ${topic} demi kepentingan masyarakat luas.`,
        stats: isInfographic ? fallbackStats : undefined,
        points: fallbackPoints,
        closingLine: 'Dibutuhkan komitmen konkret untuk perbaikan berkelanjutan.',
        visualSubject: isInfographic
          ? `realistic photojournalistic documentary photograph of everyday Indonesian citizens, public facilities, and infrastructure related to: ${topic}`
          : `everyday Indonesian civic life directly related to: ${topic}`,
      },
      topic,
      archetype
    );
  }
}

