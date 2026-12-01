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
    const mediaLabel = params.visualFormat === 'infographic' ? 'infografis' : 'poster';

    const styleReferenceRule =
      'Gunakan gambar referensi HANYA sebagai inspirasi gaya visual, tata letak, dan palet warna; JANGAN menyalin teks, judul, nama font, QR code, logo, atau watermark dari gambar referensi dan ganti seluruh elemen agar 100% sesuai topik.';
    const microCopyRule =
      'Gunakan teks yang ringkas dan mudah dibaca (judul besar dan 3-4 poin singkat maksimal 6-8 kata per poin; hindari paragraf panjang agar huruf tajam tanpa typo). Biarkan area margin paling bawah bersih tanpa nama penulis atau QR code.';

    if (cleanCustomCopy) {
      return `Buatkan ${mediaLabel} tentang ${cleanTopic} dengan desain berbeda yang mirip dengan desain referensi yang dipilih, menggunakan teks berikut: "${cleanCustomCopy}". ${styleReferenceRule} ${microCopyRule} Pastikan seluruh huruf tertulis sesuai dan jelas dalam Bahasa Indonesia tanpa typo. Buat dalam format A4 portrait.`;
    }

    return `Buatkan ${mediaLabel} tentang ${cleanTopic} dengan desain berbeda yang mirip dengan desain referensi yang dipilih, disertai pesan publik yang relevan dan padat. ${styleReferenceRule} ${microCopyRule} Pastikan seluruh huruf tertulis rapi dan jelas dalam Bahasa Indonesia tanpa typo. Buat dalam format A4 portrait.`;
  }
}
