'use client';

import { useCallback, useEffect, useState } from 'react';
import { resolveApiError } from '@/shared/lib/api-error';
import { messages } from '@/shared/messages';
import { listProjects } from '../services/project.service';
import type { Project } from '../types';

interface UseProjects {
  projects: Project[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useProjects(organizationId: string): UseProjects {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fetchVersion, setFetchVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    (async () => {
      try {
        const list = await listProjects(organizationId, signal);
        if (signal.aborted) return;
        setProjects(list);
        setLoading(false);
      } catch (err) {
        if (signal.aborted) return;
        setError(resolveApiError(err, { fallback: messages.projects.errors.loadFailed }));
        setLoading(false);
      }
    })();

    return () => controller.abort();
  }, [organizationId, fetchVersion]);

  const refetch = useCallback(() => {
    setLoading(true);
    setError(null);
    setFetchVersion((version) => version + 1);
  }, []);

  return { projects, loading, error, refetch };
}
