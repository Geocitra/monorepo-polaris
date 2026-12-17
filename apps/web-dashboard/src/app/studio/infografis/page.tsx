'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ApiClient } from '@/lib/api-client';
import { Sidebar } from '@/components/layout/sidebar';
import { Topbar } from '@/components/layout/topbar';
import { Button } from '@/components/ui/button';
import { getPortalUrl } from '@/lib/urls';
import { useToast } from '@/components/ui/toast';
import {
  ArrowLeft,
  MessageSquare,
  History,
  Plus,
  ChevronDown,
  Loader2,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';

import {
  InfographicSession,
  InfographicIteration,
  VisualStyle,
  AspectRatio,
} from '@/components/studio/infografis/InfographicTypes';
import { InfographicSessionDrawer } from '@/components/studio/infografis/InfographicSessionDrawer';
import { InfographicVersionDrawer } from '@/components/studio/infografis/InfographicVersionDrawer';
import { IterationStrip } from '@/components/studio/infografis/IterationStrip';
import { InfographicCanvas } from '@/components/studio/infografis/InfographicCanvas';
import { InfographicPromptBar } from '@/components/studio/infografis/InfographicPromptBar';
import { StudioQuotaStatusBar } from '@/components/studio/StudioQuotaStatusBar';
import { LockoutModal } from '@/components/studio/LockoutModal';

const STORAGE_KEY = 'polaris_infographic_sessions_v1';

// Sesi Awal Bawaan (Default Seed)
const SEED_SESSIONS: InfographicSession[] = [
  {
    id: 'session-internet-desa',
    title: 'Akses Internet & Lab Komputer Desa',
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    activeIterationId: 'iter-internet-2',
    iterations: [
      {
        id: 'iter-internet-1',
        versionNumber: 1,
        timestamp: new Date(Date.now() - 3600000 * 5).toISOString(),
        prompt: 'Infografis pemerataan akses internet di sekolah 3T dengan data alokasi dana desa',
        imageUrl: '/images/showcase-poster-surya.jpg',
        caption: 'Visual DALL-E 3: Laboratorium Digital Pedesaan',
        title: 'Menjembatani Kesenjangan Digital: Internet untuk Setiap Siswa',
        style: 'infographic',
        aspectRatio: '16:9',
        source: 'INITIAL',
      },
      {
        id: 'iter-internet-2',
        versionNumber: 2,
        timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
        prompt: 'Tambahkan data alokasi anggaran APBD dan grafik realisasi belanja publik',
        imageUrl: '/images/showcase-infografis-apbd.jpg',
        caption: 'Visual Infografis: Alokasi Belanja Publik APBD',
        title: 'Transparansi APBD: Alokasi Belanja TIK Sekolah Desa 2026',
        style: 'infographic',
        aspectRatio: '16:9',
        source: 'REFINE',
      },
    ],
  },
  {
    id: 'session-pertanian-desa',
    title: 'Modernisasi Sawah & Irigasi Pertanian',
    createdAt: new Date(Date.now() - 3600000 * 48).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 12).toISOString(),
    activeIterationId: 'iter-tani-1',
    iterations: [
      {
        id: 'iter-tani-1',
        versionNumber: 1,
        timestamp: new Date(Date.now() - 3600000 * 12).toISOString(),
        prompt: 'Foto realis panen raya padi organik dengan kelompok tani di pedesaan',
        imageUrl: '/images/showcase-artikel-pertanian.jpg',
        caption: 'Visual Foto Realis: Ketahanan Pangan & Irigasi',
        title: 'Penguatan Ketahanan Pangan & Distribusi Pupuk Subsidi Petani',
        style: 'photo',
        aspectRatio: '16:9',
        source: 'INITIAL',
      },
    ],
  },
];

export default function InfografisStudioPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [profile, setProfile] = useState<any>(null);
  const [billing, setBilling] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);
  const [lockoutModalOpen, setLockoutModalOpen] = useState(false);
  const [isUrgentOverquota, setIsUrgentOverquota] = useState(false);

  // Multi-Sesi & Multi-Iterasi States
  const [sessions, setSessions] = useState<InfographicSession[]>(SEED_SESSIONS);
  const sessionsRef = useRef(sessions);
  const [activeSessionId, setActiveSessionId] = useState<string>(SEED_SESSIONS[0].id);
  const activeSessionIdRef = useRef(activeSessionId);

  // Drawer States
  const [sessionDrawerOpen, setSessionDrawerOpen] = useState(false);
  const [versionDrawerOpen, setVersionDrawerOpen] = useState(false);

  // Prompt Form States
  const [promptInput, setPromptInput] = useState('');
  const [customCopyText, setCustomCopyText] = useState('');
  const [selectedStyle, setSelectedStyle] = useState<VisualStyle>('infographic');
  const [selectedAspectRatio, setSelectedAspectRatio] = useState<AspectRatio>('3:4');
  const [selectedArchetype, setSelectedArchetype] = useState<string>('AUTO');
  const [selectedLayoutVariant, setSelectedLayoutVariant] = useState<number | 'AUTO'>('AUTO');
  const [refiningPrompt, setRefiningPrompt] = useState(false);
  const [generatingCopy, setGeneratingCopy] = useState(false);
  const [suggestedTopics, setSuggestedTopics] = useState<string[]>([]);

  const [storageKey, setStorageKey] = useState<string>(STORAGE_KEY);

  // Save sessions to localStorage (scoped per akun login)
  function persistSessions(newSessions: InfographicSession[], overrideKey?: string) {
    sessionsRef.current = newSessions;
    setSessions(newSessions);
    try {
      localStorage.setItem(overrideKey || storageKey, JSON.stringify(newSessions));
    } catch {
      // ignore
    }
  }

  // Load user profile, billing status, dan riwayat poster/infografis dari database akun login
  useEffect(() => {
    async function loadData() {
      try {
        const [p, b, dbArticles] = await Promise.all([
          ApiClient.request<any>('/auth/me'),
          ApiClient.request<any>('/billing/status').catch(() => null),
          ApiClient.request<any[]>('/studio/articles').catch(() => []),
        ]);
        setProfile(p);
        setBilling(b);

        if (b?.subscriptionStatus === 'ACTIVE') {
          ApiClient.request<{ topics?: string[] }>('/studio/trending-topics')
            .then((trendRes) => {
              if (Array.isArray(trendRes?.topics) && trendRes.topics.length > 0) {
                setSuggestedTopics(trendRes.topics);
              }
            })
            .catch(() => null);
        }

        const accountId = p?.tenantId || p?.id || 'default';
        const scopedKey = `${STORAGE_KEY}_${accountId}`;
        setStorageKey(scopedKey);

        let localSessions: InfographicSession[] = [];
        try {
          const raw =
            localStorage.getItem(scopedKey) ||
            localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
              localSessions = parsed.filter(
                (s) => s?.id && s.id !== 'session-internet-desa' && s.id !== 'session-pertanian-subang'
              );
            }
          }
        } catch {
          // ignore parse error
        }

        const knownPubIds = new Set<string>();
        for (const s of localSessions) {
          for (const it of s.iterations || []) {
            if (it.publicationId) knownPubIds.add(it.publicationId);
          }
        }

        const dbVisualItems = Array.isArray(dbArticles)
          ? dbArticles.filter((item) => item?.contentType === 'INFOGRAPHIC' && item?.thumbnailUrl)
          : [];

        const dbSessions: InfographicSession[] = dbVisualItems
          .filter((item) => !knownPubIds.has(item.id))
          .map((item) => {
            const iterId = `iter-db-${item.id}`;
            const fmt: VisualStyle = item.visualFormat === 'poster' ? 'poster' : 'infographic';
            return {
              id: `session-db-${item.id}`,
              title: item.title || 'Visual Tersimpan',
              createdAt: item.createdAt || new Date().toISOString(),
              updatedAt: item.createdAt || new Date().toISOString(),
              activeIterationId: iterId,
              iterations: [
                {
                  id: iterId,
                  versionNumber: 1,
                  timestamp: item.createdAt || new Date().toISOString(),
                  prompt: item.title || '',
                  imageUrl: item.thumbnailUrl,
                  caption: item.excerpt || item.title || '',
                  title: item.title || 'Visual Tersimpan',
                  style: fmt,
                  aspectRatio: '3:4',
                  source: 'INITIAL',
                  publicationId: item.id,
                  published: item.status === 'PUBLISHED',
                },
              ],
            };
          });

        const merged = [...localSessions, ...dbSessions].sort(
          (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );

        if (merged.length > 0) {
          persistSessions(merged, scopedKey);
          setActiveSessionId(merged[0].id);
          activeSessionIdRef.current = merged[0].id;
        }
      } catch {
        router.push('/login');
      }
    }
    loadData();
  }, [router]);

  const isUnpaid = billing?.subscriptionStatus !== 'ACTIVE';

  // Active Session and Active Iteration
  const currentSession =
    sessions.find((s) => s.id === activeSessionId) || sessions[0];
  const currentIteration =
    currentSession?.iterations.find((it) => it.id === currentSession.activeIterationId) ||
    currentSession?.iterations[currentSession.iterations.length - 1];

  // Sinkronisasi status terbitan saat ganti iterasi
  useEffect(() => {
    if (currentIteration?.publishedUrl) {
      setPublishedUrl(currentIteration.publishedUrl);
    } else {
      setPublishedUrl(null);
    }
  }, [currentIteration?.id, currentIteration?.publishedUrl]);

  // Buat Sesi Baru (+ Chat Baru)
  function handleCreateNewSession() {
    const newSessionId = `session-${Date.now()}`;
    const now = new Date().toISOString();
    const newSession: InfographicSession = {
      id: newSessionId,
      title: 'Desain Infografis Baru',
      createdAt: now,
      updatedAt: now,
      activeIterationId: '',
      iterations: [],
    };

    const updated = [newSession, ...sessions];
    persistSessions(updated);
    setActiveSessionId(newSessionId);
    activeSessionIdRef.current = newSessionId;
    setPromptInput('');
    toast({
      type: 'success',
      title: 'Sesi Baru Dibuat',
      description: 'Silakan ketik prompt atau instruksi visual yang ingin Anda rancang.',
    });
  }

  // Ganti Sesi
  function handleSelectSession(sessionId: string) {
    setActiveSessionId(sessionId);
    activeSessionIdRef.current = sessionId;
    setPromptInput('');
  }

  // Ubah Nama Sesi
  function handleRenameSession(sessionId: string, newTitle: string) {
    const updated = sessions.map((s) =>
      s.id === sessionId ? { ...s, title: newTitle, updatedAt: new Date().toISOString() } : s
    );
    persistSessions(updated);
  }

  // Hapus Sesi
  function handleDeleteSession(sessionId: string) {
    if (sessions.length <= 1) return;
    const filtered = sessions.filter((s) => s.id !== sessionId);
    persistSessions(filtered);
    if (activeSessionId === sessionId) {
      setActiveSessionId(filtered[0].id);
      activeSessionIdRef.current = filtered[0].id;
    }
  }

  // Ganti Iterasi Aktif
  function handleSelectIteration(iterationId: string) {
    const updated = sessions.map((s) =>
      s.id === activeSessionId ? { ...s, activeIterationId: iterationId } : s
    );
    persistSessions(updated);
  }

  // Restore Iterasi
  function handleRestoreIteration(targetIter: InfographicIteration) {
    const newIterId = `iter-${Date.now()}`;
    const restoredIteration: InfographicIteration = {
      ...targetIter,
      id: newIterId,
      versionNumber: currentSession.iterations.length + 1,
      timestamp: new Date().toISOString(),
      source: 'RESTORE',
    };

    const updated = sessions.map((s) => {
      if (s.id === activeSessionId) {
        return {
          ...s,
          updatedAt: new Date().toISOString(),
          activeIterationId: newIterId,
          iterations: [...s.iterations, restoredIteration],
        };
      }
      return s;
    });

    persistSessions(updated);
    toast({
      type: 'success',
      title: `Dikembalikan ke Versi ${targetIter.versionNumber}`,
      description: `Iterasi baru (Versi ${currentSession.iterations.length + 1}) berhasil dibuat dari Versi ${targetIter.versionNumber}.`,
    });
  }

  // Parafrase & Penyempurnaan Prompt Cerdas AI (Gemini Flash Lite < Rp 1)
  async function handleRefinePrompt() {
    const raw = promptInput.trim();
    if (!raw || refiningPrompt) return;
    setRefiningPrompt(true);
    try {
      const res = await ApiClient.request<any>('/studio/refine-prompt', {
        method: 'POST',
        body: JSON.stringify({
          prompt: raw,
          style: selectedStyle,
          dapilName: profile?.electoralDistrict?.dapilName,
          memberName: profile?.fullName,
        }),
      });

      if (res?.refinedPrompt) {
        setPromptInput(res.refinedPrompt);
        toast({
          type: 'success',
          title: '✨ Prompt Disempurnakan',
          description: 'Ide Anda telah diperjelas menjadi prompt kebijakan editorial yang tajam dan berwibawa.',
        });
      }
    } catch (err: any) {
      toast({
        type: 'error',
        title: 'Gagal Menyempurnakan Prompt',
        description: err.message || 'Silakan coba beberapa saat lagi.',
      });
    } finally {
      setRefiningPrompt(false);
    }
  }

  // Bantuan AI Menulis Kata-kata Poster berdasarkan Tema / Topik di kolom pertama
  async function handleGeneratePosterCopy() {
    const topic = promptInput.trim();
    if (!topic || generatingCopy) return;
    setGeneratingCopy(true);
    try {
      const res = await ApiClient.request<any>('/studio/refine-prompt', {
        method: 'POST',
        body: JSON.stringify({
          prompt: topic,
          style: 'poster_copy',
          dapilName: profile?.electoralDistrict?.dapilName,
          memberName: profile?.fullName,
        }),
      });

      if (res?.refinedPrompt) {
        setCustomCopyText(res.refinedPrompt);
        toast({
          type: 'success',
          title: '✨ Draf Kata-kata Dibuat',
          description: 'Kata-kata poster berhasil disusun sesuai tema Anda. Silakan edit jika perlu.',
        });
      }
    } catch (err: any) {
      toast({
        type: 'error',
        title: 'Gagal Membuat Kata-kata',
        description: err.message || 'Silakan coba beberapa saat lagi.',
      });
    } finally {
      setGeneratingCopy(false);
    }
  }

  // Eksekusi Prompting / Refine
  async function handleAIPromptSubmit(e?: React.FormEvent, customSuggestion?: string) {
    if (e) e.preventDefault();
    const promptText = (customSuggestion || promptInput).trim();
    const targetSessionId = activeSessionId;
    const targetSession = sessionsRef.current.find((session) => session.id === targetSessionId);
    if (!promptText || !targetSession || loading) return;

    if (isUnpaid) {
      setLockoutModalOpen(true);
      return;
    }

    const submittedStyle = selectedStyle;
    const submittedAspectRatio: AspectRatio = '3:4';
    const isPosterMode = submittedStyle === 'poster';
    setLoading(true);
    try {
      const res = await ApiClient.request<any>('/studio/generate', {
        method: 'POST',
        body: JSON.stringify({
          taskType: isPosterMode ? 'POSTER_ONLY' : 'INFOGRAPHIC_ONLY',
          visualFormat: isPosterMode ? 'poster' : 'infographic',
          topic: promptText,
          customCopyText: customCopyText.trim() || undefined,
          comparisonRegion: profile?.electoralDistrict?.dapilName || 'Indonesia',
          generateDallePoster: true,
          aspectRatio: '3:4',
          style: submittedStyle,
          forcedBlueprintId:
            selectedArchetype &&
            (selectedArchetype.startsWith('TPL-') || selectedArchetype.startsWith('INF-'))
              ? selectedArchetype
              : undefined,
          forcedArchetype:
            selectedArchetype &&
            selectedArchetype !== 'AUTO' &&
            !selectedArchetype.startsWith('TPL-') &&
            !selectedArchetype.startsWith('INF-')
              ? selectedArchetype
              : undefined,
          layoutVariant: selectedLayoutVariant !== 'AUTO' ? selectedLayoutVariant : undefined,
          isUrgentOverquota,
        }),
      });

      const jobId = res?.jobId || res?.data?.jobId;
      const publicationId = res?.publicationId || res?.data?.publicationId;

      let newImageUrl = res?.dalleImageUrl || res?.imageUrl;
      let newTitle = promptText.slice(0, 50);
      let detectedArchetype: string | undefined = undefined;
      let rawCanvasUrl: string | undefined = undefined;

      if (jobId && publicationId) {
        let completed = false;
        for (let i = 0; i < 60; i++) {
          await new Promise((resolve) => setTimeout(resolve, 1500));
          try {
            const statusRes = await ApiClient.request<any>(`/studio/jobs/${jobId}`);
            if (statusRes?.status === 'FAILED') {
              throw new Error(statusRes.failedReason || statusRes.errorDetails || 'Pemrosesan AI pada antrean gagal.');
            }
            if (statusRes?.status === 'COMPLETED' || (statusRes?.percent && statusRes.percent >= 100)) {
              completed = true;
              break;
            }
          } catch (pollErr: any) {
            if (pollErr.message && !pollErr.message.includes('tidak ditemukan')) {
              throw pollErr;
            }
          }
        }

        if (!completed) {
          throw new Error('Pembuatan infografis belum selesai. Silakan coba lagi beberapa saat.');
        }

        const detail = await ApiClient.request<any>(`/studio/articles/${publicationId}`);
        newImageUrl = detail?.asset?.cdnPublicUrl || detail?.asset?.r2StorageUrl || newImageUrl;
        if (detail?.rawCanvasUrl) {
          rawCanvasUrl = detail.rawCanvasUrl;
        }
        if (detail?.article?.title) {
          newTitle = detail.article.title;
        }
        if (detail?.asset?.promptUsed) {
          try {
            const parsed = JSON.parse(detail.asset.promptUsed);
            if (parsed?.archetype) detectedArchetype = parsed.archetype;
            if (!rawCanvasUrl && parsed?.rawCanvasUrl) rawCanvasUrl = parsed.rawCanvasUrl;
          } catch { }
        }
      }

      if (!newImageUrl) {
        throw new Error('Infografis belum memiliki hasil visual. Tidak ada versi yang disimpan.');
      }

      const latestTargetSession = sessionsRef.current.find((session) => session.id === targetSessionId);
      if (!latestTargetSession) {
        throw new Error('Sesi ini sudah dihapus. Hasil AI tidak ditambahkan ke riwayat.');
      }

      const nextVersionNumber = latestTargetSession.iterations.length + 1;
      const newIterationId = `iter-${Date.now()}`;

      const newIteration: InfographicIteration = {
        id: newIterationId,
        versionNumber: nextVersionNumber,
        timestamp: new Date().toISOString(),
        prompt: promptText,
        imageUrl: newImageUrl,
        caption: `Visual AI: ${promptText}`,
        title: newTitle,
        style: submittedStyle,
        aspectRatio: submittedAspectRatio,
        archetype: detectedArchetype,
        source: latestTargetSession.iterations.length === 0 ? 'INITIAL' : 'REFINE',
        publicationId: publicationId || undefined,
        rawCanvasUrl,
      };

      const updated = sessionsRef.current.map((s) => {
        if (s.id === targetSessionId) {
          return {
            ...s,
            title: s.title === 'Desain Infografis Baru' ? newTitle.slice(0, 35) : s.title,
            updatedAt: new Date().toISOString(),
            activeIterationId: newIterationId,
            iterations: [...s.iterations, newIteration],
          };
        }
        return s;
      });

      persistSessions(updated);
      if (activeSessionIdRef.current === targetSessionId) {
        setPromptInput('');
      }

      toast({
        type: 'success',
        title: `Versi ${nextVersionNumber} Berhasil Dibuat!`,
        description: 'Visual baru telah dirender dan ditambahkan ke linimasa iterasi.',
      });

      const updatedBilling = await ApiClient.request<any>('/billing/status').catch(() => null);
      if (updatedBilling) setBilling(updatedBilling);
    } catch (err: any) {
      toast({
        type: 'error',
        title: 'Gagal Menghasilkan Gambar',
        description: err.message || 'Terjadi kendala pada mesin AI visual.',
      });
    } finally {
      setLoading(false);
    }
  }

  // Unduh Gambar HD (Menggunakan Blob URL agar otomatis mengunduh berkas, bukan membuka di tab)
  async function handleDownloadHD() {
    if (!currentIteration) return;
    setDownloading(true);
    const safeTitle = (currentIteration.title || 'Materi-Visual')
      .replace(/[^a-zA-Z0-9]/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 35);
    const filename = `Visual-V${currentIteration.versionNumber}-${safeTitle}-HD.jpg`;

    try {
      // Strategi 1: Direct fetch -> blob (memaksa browser mendownload berkas tanpa buka viewer)
      try {
        const response = await fetch(currentIteration.imageUrl);
        if (!response.ok) throw new Error('Fetch failed');
        const blob = await response.blob();
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(objectUrl), 2000);

        toast({
          type: 'success',
          title: 'Berkas Berhasil Diunduh',
          description: 'Materi visual resolusi tinggi telah tersimpan di folder unduhan Anda.',
        });
        return;
      } catch (fetchErr) {
        // Strategi 2: Fallback draw ke Canvas jika CORS membatasi fetch langsung
        const img = new window.Image();
        img.crossOrigin = 'anonymous';
        img.src = currentIteration.imageUrl;
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
        });

        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 1200;
        canvas.height = img.naturalHeight || 800;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          canvas.toBlob((blob) => {
            if (!blob) throw new Error('Blob creation failed');
            const objectUrl = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = objectUrl;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setTimeout(() => URL.revokeObjectURL(objectUrl), 2000);

            toast({
              type: 'success',
              title: 'Berkas Berhasil Diunduh',
              description: 'Materi visual resolusi tinggi telah tersimpan di folder unduhan Anda.',
            });
          }, 'image/jpeg', 0.95);
          return;
        }
      }
    } catch (err: any) {
      // Strategi 3: Fallback darurat jika ada proteksi ketat browser
      const link = document.createElement('a');
      link.href = currentIteration.imageUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({
        type: 'info',
        title: 'Membuka Berkas Gambar',
        description: 'Jika unduhan tidak otomatis berjalan, klik kanan gambar lalu pilih "Simpan gambar sebagai...".',
      });
    } finally {
      setDownloading(false);
    }
  }

  // Publikasi ke Website Publik
  async function handlePublish() {
    if (!currentIteration) return;
    if (isUnpaid) {
      setLockoutModalOpen(true);
      return;
    }

    setPublishing(true);
    try {
      const res = await ApiClient.request<any>('/studio/infographics/publish', {
        method: 'POST',
        body: JSON.stringify({
          title: currentIteration.title,
          imageUrl: currentIteration.imageUrl,
          caption: currentIteration.caption,
          prompt: currentIteration.prompt,
          aspectRatio: currentIteration.aspectRatio,
          style: currentIteration.style,
          publicationId: currentIteration.publicationId,
        }),
      });

      const portalHost = getPortalUrl(profile?.subdomain, profile?.customDomain);

      const finalUrl = res?.slug
        ? `${portalHost}/artikel/${res.slug}`
        : (res?.canonicalUrl || `${portalHost}/infografis`);

      setPublishedUrl(finalUrl);

      // Simpan status published di iterasi aktif & localStorage
      const updated = sessionsRef.current.map((s) => {
        if (s.id === activeSessionId) {
          return {
            ...s,
            updatedAt: new Date().toISOString(),
            iterations: s.iterations.map((it) =>
              it.id === currentIteration.id
                ? {
                  ...it,
                  isPublished: true,
                  publishedUrl: finalUrl,
                  publicationId: res?.publicationId || it.publicationId,
                }
                : it
            ),
          };
        }
        return s;
      });

      persistSessions(updated);

      toast({
        type: 'success',
        title: 'Infografis Berhasil Diterbitkan!',
        description: 'Telah tayang resmi di portal publik website anggota dewan.',
      });
    } catch (err: any) {
      toast({
        type: 'error',
        title: 'Gagal Mempublikasikan',
        description: err.message || 'Terjadi kendala saat menerbitkan.',
      });
    } finally {
      setPublishing(false);
    }
  }

  // Pembaruan iterasi dari Magic Layers Canvas Editor
  function handleUpdateCurrentIteration(updatedFields: Partial<InfographicIteration>) {
    if (!currentIteration) return;
    const updated = sessionsRef.current.map((s) => {
      if (s.id === activeSessionId) {
        return {
          ...s,
          updatedAt: new Date().toISOString(),
          iterations: s.iterations.map((it) =>
            it.id === currentIteration.id
              ? { ...it, ...updatedFields }
              : it
          ),
        };
      }
      return s;
    });
    persistSessions(updated);
  }

  return (
    <div className="flex min-h-screen bg-slate-100/70 dark:bg-[#070A12] text-slate-900 dark:text-slate-100 font-sans theme-transition">
      <Sidebar subdomain={profile?.subdomain} customDomain={profile?.customDomain} />

      <div className="flex-1 flex flex-col min-w-0">
        <Topbar
          fullName={profile?.fullName}
          party={profile?.partyAffiliation}
          subdomain={profile?.subdomain} customDomain={profile?.customDomain}
          subscriptionStatus={billing?.subscriptionStatus}
          currentPeriodEnd={billing?.currentPeriodEnd}
        />

        <main className="p-4 sm:p-6 lg:p-8 space-y-5 max-w-7xl w-full mx-auto transition-all duration-300">
          {/* HEADER NAVIGASI MINIMAL DENGAN SELECTOR SESI & RIWAYAT VERSI */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* SISI KIRI: BREADCRUMB & SELECTOR SESI */}
            <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
              <Link
                href="/studio"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Studio</span>
                <span className="text-slate-300 dark:text-slate-600">/</span>
                <span className="text-slate-700 dark:text-slate-200 font-extrabold">Poster & Infografis</span>
              </Link>

              <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />

              {/* PEMILIH SESI CHAT AKTIF */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSessionDrawerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 shadow-2xs transition-all cursor-pointer"
                  title="Klik untuk membuka daftar sesi chat"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-indigo-500" />
                  <span className="text-slate-400 text-[11px]">Sesi:</span>
                  <span className="font-extrabold max-w-[180px] sm:max-w-[220px] truncate text-slate-900 dark:text-slate-100 text-[11px]">
                    {currentSession?.title || 'Desain Baru'}
                  </span>
                  <ChevronDown className="h-3 w-3 text-slate-400" />
                </button>

                <button
                  type="button"
                  onClick={handleCreateNewSession}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-black bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 shadow-2xs transition-all cursor-pointer"
                  title="Buka sesi chat visual baru yang bersih"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="text-[11px]">Baru</span>
                </button>
              </div>
            </div>

            {/* SISI KANAN: TOMBOL RIWAYAT VERSI */}
            <div className="flex items-center gap-2 self-start md:self-auto">
              <button
                type="button"
                onClick={() => setVersionDrawerOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 shadow-2xs transition-all cursor-pointer"
                title="Buka linimasa semua iterasi visual"
              >
                <History className="h-3.5 w-3.5 text-purple-500" />
                <span>Riwayat Iterasi ({currentSession?.iterations.length || 0})</span>
              </button>
            </div>
          </div>

          {/* BAR STATUS KUOTA PAKET & JATAH MINGGUAN OMNICHANNEL */}
          <StudioQuotaStatusBar
            quota={billing?.quota}
            isUrgentOverquota={isUrgentOverquota}
            onToggleUrgentOverquota={setIsUrgentOverquota}
          />

          {/* WARNING BANNER LISENSI */}
          {isUnpaid && (
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0" />
                <p className="text-xs font-medium">
                  <strong>Mode Pratinjau:</strong> Generator visual AI dan publikasi website resmi memerlukan lisensi aktif.
                </p>
              </div>
              <Link href="/billing">
                <Button size="sm" className="bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-xs shrink-0 shadow-xs">
                  Aktivasi Lisensi
                </Button>
              </Link>
            </div>
          )}

          {/* KANVAS VISUAL UTAMA */}
          {currentIteration && (
            <div className="space-y-3">
              <InfographicCanvas
                iteration={currentIteration}
                authorName={profile?.fullName}
                partyAffiliation={profile?.partyAffiliation}
                onDownload={handleDownloadHD}
                downloading={downloading}
                onPublish={handlePublish}
                publishing={publishing}
                publishedUrl={publishedUrl}
                isUnpaid={isUnpaid}
                onUpdateIteration={handleUpdateCurrentIteration}
              />

              {/* STRIP ITERASI CEPAT (DI BAWAH KANVAS) */}
              {currentSession && currentSession.iterations.length > 1 && (
                <IterationStrip
                  iterations={currentSession.iterations}
                  activeIterationId={currentSession.activeIterationId}
                  onSelectIteration={handleSelectIteration}
                  onOpenHistoryDrawer={() => setVersionDrawerOpen(true)}
                />
              )}
            </div>
          )}
          {!currentIteration && (
            <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/70 dark:bg-slate-900/60 px-6 py-12 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Sparkles className="h-5 w-5" />}
              </div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {loading ? 'AI sedang merancang infografis pertama...' : 'Mulai sesi infografis'}
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {loading
                  ? 'Hasil visual akan muncul sebagai Versi 1 setelah proses AI selesai.'
                  : 'Tulis ide atau isu di bawah, lalu kirim ke AI. Hasil pertama yang berhasil dibuat akan menjadi Versi 1.'}
              </p>
            </div>
          )}

          {/* PROMPT & REFINE BAR (DI BAWAH KANVAS) */}
          <InfographicPromptBar
            prompt={promptInput}
            onPromptChange={setPromptInput}
            selectedStyle={selectedStyle}
            onStyleChange={setSelectedStyle}
            selectedAspectRatio={selectedAspectRatio}
            onAspectRatioChange={setSelectedAspectRatio}
            onSubmit={handleAIPromptSubmit}
            loading={loading}
            isUnpaid={isUnpaid}
            hasExistingIteration={Boolean(currentIteration)}
            selectedArchetype={selectedArchetype}
            onArchetypeChange={setSelectedArchetype}
            selectedLayoutVariant={selectedLayoutVariant}
            onLayoutVariantChange={setSelectedLayoutVariant}
            onRefinePrompt={handleRefinePrompt}
            refiningPrompt={refiningPrompt}
            customCopyText={customCopyText}
            onCustomCopyTextChange={setCustomCopyText}
            onGenerateCopy={handleGeneratePosterCopy}
            generatingCopy={generatingCopy}
            authorName={profile?.fullName}
            suggestedTopics={suggestedTopics}
            dapilName={profile?.electoralDistrict?.dapilName}
            activeTopic={currentIteration?.title || currentSession?.title}
            activeVersionNumber={currentIteration?.versionNumber || 1}
          />
        </main>
      </div>

      {/* DRAWER SESI CHAT */}
      <InfographicSessionDrawer
        isOpen={sessionDrawerOpen}
        onClose={() => setSessionDrawerOpen(false)}
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={handleSelectSession}
        onCreateNewSession={handleCreateNewSession}
        onDeleteSession={handleDeleteSession}
        onRenameSession={handleRenameSession}
      />

      {/* DRAWER RIWAYAT VERSI / ITERASI */}
      {currentSession && (
        <InfographicVersionDrawer
          isOpen={versionDrawerOpen}
          onClose={() => setVersionDrawerOpen(false)}
          iterations={currentSession.iterations}
          activeIterationId={currentSession.activeIterationId}
          onSelectIteration={handleSelectIteration}
          onRestoreIteration={handleRestoreIteration}
        />
      )}

      {/* MODAL LISENSI */}
      <LockoutModal
        isOpen={lockoutModalOpen}
        onClose={() => setLockoutModalOpen(false)}
        featureTitle="Akses AI Infografis Terkunci"
        featureDescription="Fitur desain visual AI dan publikasi website resmi hanya dapat digunakan setelah lisensi akun Anda diaktifkan."
      />
    </div>
  );
}
