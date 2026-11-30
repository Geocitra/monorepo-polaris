'use client';

import { useState, useEffect } from 'react';
import type { StudioTemplateOptionDto } from '@polaris/shared-types';
import { ApiClient } from '@/lib/api-client';

let cachedTemplates: StudioTemplateOptionDto[] | null = null;

export function useStudioTemplates(format?: 'poster' | 'infographic') {
  const [templates, setTemplates] = useState<StudioTemplateOptionDto[]>(() =>
    cachedTemplates ? cachedTemplates.filter((t) => !format || t.format === format) : []
  );
  const [loading, setLoading] = useState(!cachedTemplates);

  useEffect(() => {
    let cancelled = false;
    if (cachedTemplates) {
      setTemplates(cachedTemplates.filter((t) => !format || t.format === format));
      setLoading(false);
      return;
    }
    ApiClient.request<StudioTemplateOptionDto[]>('/studio/templates')
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res) ? res : [];
        cachedTemplates = list;
        setTemplates(list.filter((t) => !format || t.format === format));
      })
      .catch(() => {
        if (!cancelled) setTemplates([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [format]);

  return { templates, loading };
}
