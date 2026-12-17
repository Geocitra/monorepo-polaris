import { describe, it, expect } from 'vitest';
import { DirectPosterPromptBuilder } from '../src/creative-poster/direct-poster-prompt.builder.js';

describe('DirectPosterPromptBuilder', () => {
  it('merakit baseline prompt poster micro-copy tanpa customCopyText', () => {
    const prompt = DirectPosterPromptBuilder.build({
      topic: 'perkembangan ekonomi daerah subang pada tahun 2026',
      userName: 'Reno Sebastian',
      visualFormat: 'poster',
    });

    expect(prompt).toContain('Buatkan poster tentang perkembangan ekonomi daerah subang pada tahun 2026');
    expect(prompt).toContain('Gunakan judul besar yang tegas dan poin-poin singkat yang padat');
    expect(prompt).not.toContain('6-8 kata');
    expect(prompt).toContain('JANGAN menyalin teks, judul, nama font, QR code, logo, atau watermark');
    expect(prompt).toContain('Biarkan area margin paling bawah bersih');
    expect(prompt).not.toContain('Nama Kelompok');
    expect(prompt).toContain('Buat dalam format A4 portrait.');
  });

  it('memakai customCopyText jika diisi oleh user', () => {
    const prompt = DirectPosterPromptBuilder.build({
      topic: 'kehidupan nelayan di pangandaran',
      customCopyText: 'Jaga laut kita untuk masa depan keluarga nelayan Pangandaran',
      visualFormat: 'poster',
    });

    expect(prompt).toContain('menggunakan teks berikut: "Jaga laut kita untuk masa depan keluarga nelayan Pangandaran"');
    expect(prompt).toContain('Buat dalam format A4 portrait.');
  });

  it('menyesuaikan label format menjadi infografis jika visualFormat infographic', () => {
    const prompt = DirectPosterPromptBuilder.build({
      topic: 'alokasi anggaran pendidikan 2026',
      visualFormat: 'infographic',
    });

    expect(prompt).toContain('Buatkan infografis tentang alokasi anggaran pendidikan 2026');
  });
});
