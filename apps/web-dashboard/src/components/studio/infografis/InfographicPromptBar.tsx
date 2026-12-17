'use client';

import { useState } from 'react';
import { usePromptAutocomplete } from '@/hooks/usePromptAutocomplete';
import { useStudioTemplates } from '@/hooks/useStudioTemplates';
import {
  Send,
  Sparkles,
  BarChart3,
  Camera,
  Palette,
  Loader2,
  Lightbulb,
  Ratio,
  Maximize2,
  Check,
  User,
} from 'lucide-react';
import { VisualStyle, AspectRatio } from './InfographicTypes';
import { Button } from '@/components/ui/button';
import { InfographicTemplateSelector } from './InfographicTemplateSelector';

interface InfographicPromptBarProps {
  prompt: string;
  onPromptChange: (val: string) => void;
  selectedStyle: VisualStyle;
  onStyleChange: (style: VisualStyle) => void;
  selectedAspectRatio: AspectRatio;
  onAspectRatioChange: (ratio: AspectRatio) => void;
  onSubmit: (e?: React.FormEvent, customPrompt?: string) => void;
  loading: boolean;
  isUnpaid: boolean;
  hasExistingIteration: boolean;
  selectedArchetype?: string;
  onArchetypeChange?: (archetypeId: string) => void;
  selectedLayoutVariant?: number | 'AUTO';
  onLayoutVariantChange?: (variant: number | 'AUTO') => void;
  onRefinePrompt?: () => void;
  refiningPrompt?: boolean;
  customCopyText?: string;
  onCustomCopyTextChange?: (val: string) => void;
  onGenerateCopy?: () => void;
  generatingCopy?: boolean;
  authorName?: string | null;
  suggestedTopics?: string[];
  dapilName?: string | null;
  activeTopic?: string | null;
  activeVersionNumber?: number;
}

const STYLE_OPTIONS = [
  {
    id: 'infographic' as VisualStyle,
    name: 'Infografis Data',
    icon: BarChart3,
    desc: 'Statistik, perbandingan angka & ringkasan indikator kebijakan',
    defaultRatio: '3:4' as AspectRatio,
  },
  {
    id: 'poster' as VisualStyle,
    name: 'Poster Kebijakan',
    icon: Palette,
    desc: 'Desain poster editorial, headline advokasi publik & tata letak resmi',
    defaultRatio: '3:4' as AspectRatio,
  },
];

const SUGGESTIONS = [
  'perkembangan ekonomi daerah subang pada tahun 2026',
  'kehidupan nelayan di pangandaran dan penguatan ekonomi pesisir',
  'alokasi anggaran pendidikan dan beasiswa siswa berprestasi',
  'pelayanan kesehatan puskesmas keliling untuk lansia desa',
];

function buildContextualRevisionChips(params: {
  activeTopic?: string | null;
  dapilName?: string | null;
  versionNumber?: number;
}): string[] {
  const rawTopic = (params.activeTopic || '').trim();
  const shortTopic = rawTopic.length > 36 ? `${rawTopic.slice(0, 33).trimEnd()}...` : rawTopic;
  const region = (params.dapilName || '').trim() || 'daerah';

  const pool = [
    shortTopic
      ? `pertajam pesan utama "${shortTopic}" agar lebih singkat dan padat`
      : `pertajam pesan utama agar lebih singkat dan padat`,
    `tambahkan sorotan dampak nyata untuk masyarakat ${region}`,
    `ubah nuansa visual lebih resmi dan berwibawa untuk instansi publik`,
    `sederhanakan susunan teks agar huruf lebih besar dan jelas di HP`,
    `berikan sentuhan warna kontras tinggi dengan suasana lebih hangat`,
    `tonjolkan potensi dan kearifan lokal ${region} dalam ilustrasi`,
  ];

  const offset = ((params.versionNumber || 1) - 1) % pool.length;
  return [
    pool[offset % pool.length],
    pool[(offset + 1) % pool.length],
    pool[(offset + 2) % pool.length],
    pool[(offset + 3) % pool.length],
  ];
}

export function InfographicPromptBar({
  prompt,
  onPromptChange,
  selectedStyle,
  onStyleChange,
  selectedAspectRatio = '3:4',
  onAspectRatioChange,
  onSubmit,
  loading,
  isUnpaid,
  hasExistingIteration,
  selectedArchetype = 'AUTO',
  onArchetypeChange,
  selectedLayoutVariant = 'AUTO',
  onLayoutVariantChange,
  onRefinePrompt,
  refiningPrompt = false,
  customCopyText = '',
  onCustomCopyTextChange,
  onGenerateCopy,
  generatingCopy = false,
  authorName,
  suggestedTopics,
  dapilName,
  activeTopic,
  activeVersionNumber = 1,
}: InfographicPromptBarProps) {
  const handleSelectStyle = (opt: (typeof STYLE_OPTIONS)[number]) => {
    onStyleChange(opt.id);
    onAspectRatioChange('3:4');
    if (onArchetypeChange) {
      onArchetypeChange('AUTO');
    }
  };

  const isPoster = selectedStyle === 'poster';
  const { templates: posterTemplates } = useStudioTemplates('poster');

  const { ghostSuffix, acceptGhost, clearGhost } = usePromptAutocomplete({
    endpoint: '/studio/prompt-autocomplete',
    value: prompt,
    mode: selectedStyle,
    disabled: isUnpaid || loading || refiningPrompt,
  });

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-4">
      {/* HEADER: KONTROL GAYA VISUAL & RASIO UKURAN */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <span className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
            {hasExistingIteration ? 'Revisi & Asah Visual (AI Refine)' : 'Prompt Desain AI'}
          </span>
        </div>

        {/* CONTROLS: 2 PILIHAN FORMAT UTAMA (INFOGRAFIS VS POSTER) & INDIKATOR RASIO */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* 2 PILIHAN UTAMA: INFOGRAFIS vs POSTER */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200/80 dark:border-slate-700/60">
            {STYLE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isSelected = selectedStyle === opt.id;

              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectStyle(opt)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${isSelected
                    ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  title={opt.desc}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{opt.name}</span>
                </button>
              );
            })}
          </div>

          {/* INDIKATOR RASIO STANDAR 3:4 (A4 PORTRAIT) */}
          <div
            className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-200/80 dark:border-slate-700/60 text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300"
            title="Standar kanvas vertikal A4 Portrait (rasio 3:4)"
          >
            <span>Rasio 3:4 (A4)</span>
          </div>
        </div>
      </div>

      {/* INPUT FORM */}
      <form onSubmit={(e) => onSubmit(e)} className="space-y-3">
        <div className="relative">
          <div className="flex items-center justify-between gap-2 mb-1.5 px-1">
            <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
              {hasExistingIteration ? '1. Instruksi Revisi / Tema Baru' : '1. Tema / Topik'}
            </label>
            <span className="text-[10.5px] text-slate-400 dark:text-slate-500">
              Cukup tulis temanya saja (tanpa kata &ldquo;Buatkan poster&rdquo;)
            </span>
          </div>
          <div className="relative rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 focus-within:border-blue-600 dark:focus-within:border-blue-500 focus-within:bg-white dark:focus-within:bg-slate-800 transition-all">
            {ghostSuffix && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 p-4 text-xs sm:text-sm whitespace-pre-wrap break-words overflow-hidden leading-normal"
              >
                <span className="text-transparent">{prompt}</span>
                <span className="text-slate-400/75 dark:text-slate-500/80">{ghostSuffix}</span>
              </div>
            )}
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => onPromptChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Tab' && ghostSuffix) {
                  e.preventDefault();
                  const next = acceptGhost();
                  if (next) onPromptChange(next);
                } else if (e.key === 'Escape' && ghostSuffix) {
                  clearGhost();
                }
              }}
              placeholder={
                hasExistingIteration
                  ? `Ketik tema atau penyesuaian baru (contoh: "perkembangan ekonomi daerah subang pada tahun 2026")`
                  : `Tuliskan tema atau topik (contoh: "perkembangan ekonomi daerah subang pada tahun 2026")`
              }
              className="relative z-10 w-full p-4 bg-transparent border-0 text-xs sm:text-sm leading-normal text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none resize-none"
            />
            {ghostSuffix && (
              <button
                type="button"
                onClick={() => {
                  const next = acceptGhost();
                  if (next) onPromptChange(next);
                }}
                className="mt-1 ml-3 mb-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-[10.5px] font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-100 shadow-2xs cursor-pointer"
                title="Klik atau tekan tombol Tab untuk menerapkan saran lanjutan AI"
              >
                <Sparkles className="h-3 w-3 shrink-0" />
                <span>Saran AI &bull; Tekan Tab ↹ untuk melengkapi</span>
              </button>
            )}
          </div>

          {onCustomCopyTextChange && (
            <div className="mt-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 focus-within:border-blue-600 dark:focus-within:border-blue-500 focus-within:bg-white dark:focus-within:bg-slate-800 transition-all p-3.5 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                  2. Kata-kata Sendiri (Opsional)
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-[10.5px] text-slate-400 dark:text-slate-500">
                    Kosongkan = AI buatkan otomatis (min. 10 kata)
                  </span>
                  {onGenerateCopy && (
                    <button
                      type="button"
                      disabled={loading || generatingCopy || !prompt.trim()}
                      onClick={onGenerateCopy}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 text-[10.5px] font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-100 disabled:opacity-50 cursor-pointer transition-colors"
                      title="Buatkan draf kata-kata poster otomatis berdasarkan Tema / Topik di atas"
                    >
                      {generatingCopy ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" />
                          <span>Menulis...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3 w-3" />
                          <span>Bantu Tulis dari Tema</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
              <textarea
                rows={2}
                maxLength={600}
                value={customCopyText}
                onChange={(e) => onCustomCopyTextChange(e.target.value)}
                placeholder="Tulis kata-kata atau kutipan yang ingin dicantumkan di dalam poster..."
                className="w-full bg-transparent border-0 text-xs sm:text-sm leading-normal text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none resize-none"
              />
              <div className="flex items-center gap-1.5 pt-1 text-[10.5px] text-slate-500 dark:text-slate-400">
                <User className="h-3 w-3 text-blue-500 shrink-0" />
                {authorName ? (
                  <span>
                    Nama di bagian bawah poster: <strong className="text-slate-700 dark:text-slate-200">{authorName}</strong>
                  </span>
                ) : (
                  <span>Nama profil belum diisi (tidak akan dicantumkan di bawah poster)</span>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2">
            <span className="text-[11px] text-slate-400 dark:text-slate-500 hidden sm:inline">
              {hasExistingIteration
                ? `Setiap revisi akan otomatis menciptakan iterasi/versi baru dalam format ${selectedAspectRatio}.`
                : isPoster
                  ? `AI akan merancang poster kebijakan resmi berstandar publikasi editorial sesuai arahan dan rasio ${selectedAspectRatio}.`
                  : `AI akan menyusun infografis data kebijakan terstruktur sesuai arahan dan rasio ${selectedAspectRatio}.`}
            </span>

            <div className="flex items-center gap-2 ml-auto">
              {/* TOMBOL BANTUAN AI: PARAFRASE / PERTAJAM PROMPT */}
              {onRefinePrompt && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={loading || refiningPrompt || !prompt.trim()}
                  onClick={onRefinePrompt}
                  className="border-amber-300 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/20 hover:bg-amber-100 text-amber-900 dark:text-amber-300 font-bold text-xs gap-1.5 px-3.5 py-2.5 rounded-xl cursor-pointer transition-all shadow-2xs"
                  title="Parafrase ide kasar menjadi prompt kebijakan editorial berbobot menggunakan Gemini Flash Lite (< Rp 1)"
                >
                  {refiningPrompt ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-600" />
                      <span>Merapikan...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                      <span>✨ Pertajam dengan AI</span>
                    </>
                  )}
                </Button>
              )}

              <Button
                type="submit"
                disabled={loading || !prompt.trim()}
                className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs shadow-md gap-2 px-5 py-2.5 rounded-xl cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Sedang Merancang Visual...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    <span>
                      {hasExistingIteration
                        ? 'Buat Versi Baru'
                        : isPoster
                          ? 'Rancang Poster'
                          : 'Rancang Infografis'}
                    </span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* CHIP REKOMENDASI CEPAT */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-1.5 mb-1.5 text-[10.5px] font-bold text-slate-400 dark:text-slate-500">
            <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
            <span>{hasExistingIteration ? 'Saran Instruksi Revisi Cepat:' : 'Contoh Isu Populer:'}</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(hasExistingIteration
              ? buildContextualRevisionChips({
                  activeTopic,
                  dapilName,
                  versionNumber: activeVersionNumber,
                })
              : suggestedTopics && suggestedTopics.length > 0
                ? suggestedTopics
                : SUGGESTIONS
            ).map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => onPromptChange(chip)}
                className="text-[11px] px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-slate-700 hover:text-blue-700 dark:hover:text-blue-300 text-slate-600 dark:text-slate-400 font-semibold transition-colors text-left cursor-pointer"
              >
                + {chip}
              </button>
            ))}
          </div>
        </div>
      </form>

      {/* KATALOG 22 TEMPLATE POSTER (DI BAWAH TEXT PROMPT) */}
      {isPoster && onArchetypeChange && (
        <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Pilih Referensi Desain Poster ({posterTemplates.length || 22} Template 3:4):
            </span>
            {selectedArchetype !== 'AUTO' && (
              <button
                type="button"
                onClick={() => onArchetypeChange('AUTO')}
                className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Reset ke Otomatis
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={() => onArchetypeChange('AUTO')}
              className={`group relative aspect-[3/4] w-full rounded-2xl overflow-hidden bg-slate-900 text-left transition-all cursor-pointer ${
                (selectedArchetype || 'AUTO') === 'AUTO'
                  ? 'ring-2 ring-blue-600 ring-offset-2 dark:ring-offset-slate-900 shadow-md'
                  : 'hover:opacity-95'
              }`}
            >
              <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900">
                <Sparkles className="h-6 w-6 text-slate-300 group-hover:scale-110 transition-transform" />
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-3 pt-8">
                <span className="text-xs font-bold text-white leading-tight block">
                  Otomatis (AI)
                </span>
              </div>
            </button>

            {posterTemplates.map((tpl) => {
              const active = selectedArchetype === tpl.blueprintId || selectedArchetype === tpl.archetype;
              return (
                <button
                  key={tpl.blueprintId}
                  type="button"
                  disabled={loading}
                  onClick={() => onArchetypeChange(tpl.blueprintId)}
                  title={`${tpl.name} — ${tpl.description}`}
                  className={`group relative aspect-[3/4] w-full rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 text-left transition-all cursor-pointer ${
                    active
                      ? 'ring-2 ring-blue-600 ring-offset-2 dark:ring-offset-slate-900 shadow-md'
                      : 'hover:shadow-md'
                  }`}
                >
                  <img
                    src={tpl.thumbnailUrl}
                    alt={tpl.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent p-3 pt-10">
                    <span className="text-xs font-bold text-white line-clamp-2 leading-tight drop-shadow-xs">
                      {tpl.name}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* KATALOG 12 TEMPLATE INFOGRAFIS TERKURASI (DI BAWAH TEXT PROMPT) */}
      {selectedStyle === 'infographic' && onArchetypeChange && (
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
          <InfographicTemplateSelector
            selectedArchetype={selectedArchetype}
            onSelectArchetype={onArchetypeChange}
            selectedLayoutVariant={selectedLayoutVariant}
            onSelectLayoutVariant={onLayoutVariantChange}
            disabled={loading}
          />
        </div>
      )}
    </div>
  );
}
