export interface DirectPosterPromptParams {
  topic: string;
  userName?: string | null;
  customCopyText?: string | null;
  visualFormat?: 'poster' | 'infographic';
}

/**
 * Merakit baseline prompt yang bersih, ringkas, dan natural untuk generasi poster/infografis
 * langsung oleh AI multimodal berdasarkan tema, nama user yang login, dan teks kustom opsional.
 */
export class DirectPosterPromptBuilder {
  public static build(params: DirectPosterPromptParams): string {
    const cleanTopic = (params.topic || '').trim();
    const cleanCustomCopy = (params.customCopyText || '').trim();
    const cleanUserName = (params.userName || '').trim();
    const mediaLabel = params.visualFormat === 'infographic' ? 'infografis' : 'poster';

    const nameClause = cleanUserName
      ? ` Cantumkan di bagian bawah nama tokoh/pejabat publik: ${cleanUserName} (jangan menulis label 'Nama Kelompok').`
      : '';

    const styleReferenceRule =
      "Gunakan gambar referensi HANYA sebagai inspirasi gaya visual, komposisi tata letak, dan palet warna; JANGAN menyalin teks, judul, nama font, label seperti 'Nama Kelompok', logo, atau merek/watermark apa pun dari gambar referensi dan ganti seluruh elemen agar 100% sesuai topik.";

    if (cleanCustomCopy) {
      return `Buatkan ${mediaLabel} tentang ${cleanTopic} dengan desain berbeda yang mirip dengan desain referensi yang dipilih, menggunakan teks berikut: "${cleanCustomCopy}". ${styleReferenceRule} Pastikan seluruh huruf dan teks tertulis sesuai, rapi, dan jelas dalam Bahasa Indonesia tanpa ada typo.${nameClause} Buat dalam format A4 portrait.`;
    }

    return `Buatkan ${mediaLabel} tentang ${cleanTopic} dengan desain berbeda yang mirip dengan desain referensi yang dipilih, dan sertakan pesan atau narasi publik yang relevan minimal 10 kata. ${styleReferenceRule} Pastikan seluruh huruf dan teks tertulis rapi dan jelas dalam Bahasa Indonesia tanpa ada typo.${nameClause} Buat dalam format A4 portrait.`;
  }
}
