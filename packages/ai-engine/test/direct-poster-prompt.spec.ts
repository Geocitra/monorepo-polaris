import { describe, it, expect } from 'vitest';
import { DirectPosterPromptBuilder } from '../src/creative-poster/direct-poster-prompt.builder.js';

describe('DirectPosterPromptBuilder', () => {
  it('merakit baseline prompt poster tanpa customCopyText dengan nama user', () => {
    const prompt = DirectPosterPromptBuilder.build({
      topic: 'perkembangan ekonomi daerah subang pada tahun 2026',
      userName: 'Reno Sebastian',
      visualFormat: 'poster',
    });

    expect(prompt).toContain('Buatkan poster tentang perkembangan ekonomi daerah subang pada tahun 2026');
    expect(prompt).toContain('sertakan pesan atau narasi publik yang relevan minimal 10 kata');
    expect(prompt).toContain("JANGAN menyalin teks, judul, nama font, label seperti 'Nama Kelompok'");
    expect(prompt).toContain('tanpa ada typo');
    expect(prompt).toContain('Cantumkan di bagian bawah nama tokoh/pejabat publik: Reno Sebastian');
    expect(prompt).toContain('Buat dalam format A4 portrait.');
  });

  it('memakai customCopyText jika diisi oleh user', () => {
    const prompt = DirectPosterPromptBuilder.build({
      topic: 'kehidupan nelayan di pangandaran',
      userName: 'Reno Sebastian',
      customCopyText: 'Jaga laut kita untuk masa depan keluarga nelayan Pangandaran',
      visualFormat: 'poster',
    });

    expect(prompt).toContain('menggunakan teks berikut: "Jaga laut kita untuk masa depan keluarga nelayan Pangandaran"');
    expect(prompt).not.toContain('minimal 10 kata');
    expect(prompt).toContain('Cantumkan di bagian bawah nama tokoh/pejabat publik: Reno Sebastian');
  });

  it('tidak menyertakan klausa nama jika userName kosong atau null', () => {
    const prompt = DirectPosterPromptBuilder.build({
      topic: 'infrastruktur jalan desa',
      userName: null,
    });

    expect(prompt).not.toContain('nama tokoh/pejabat publik:');
    expect(prompt).not.toContain('null');
    expect(prompt).not.toContain('undefined');
  });

  it('menyesuaikan label format menjadi infografis jika visualFormat infographic', () => {
    const prompt = DirectPosterPromptBuilder.build({
      topic: 'alokasi anggaran pendidikan 2026',
      visualFormat: 'infographic',
    });

    expect(prompt).toContain('Buatkan infografis tentang alokasi anggaran pendidikan 2026');
  });
});
