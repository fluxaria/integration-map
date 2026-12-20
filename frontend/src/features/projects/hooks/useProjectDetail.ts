'use client';

import { useCallback, useEffect, useState } from 'react';
import { resolveApiError } from '@/shared/lib/api-error';
import { messages } from '@/shared/messages';
import { getProject } from '../services/project.service';
import type { Project } from '../types';

interface UseProjectDetail {
  project: Project | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
  setProject: (project: Project) => void;
}

export function useProjectDetail(id: string | null): UseProjectDetail {
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fetchVersion, setFetchVersion] = useState(0);

  const [lastId, setLastId] = useState(id);
  if (lastId !== id) {
    setLastId(id);
    setProject(null);
    setLoading(true);
    setError(null);
  }

  useEffect(() => {
    if (id === null) return;
    const controller = new AbortController();
    const { signal } = controller;

    (async () => {
      try {
        const entity = await getProject(id, signal);
        if (signal.aborted) return;
        setProject(entity);
        setLoading(false);
      } catch (err) {
        if (signal.aborted) return;
        setError(
          resolveApiError(err, {
            statusMessages: { 404: messages.projects.errors.notFound },
            fallback: messages.projects.errors.loadFailed,
          }),
        );
        setLoading(false);
      }
    })();

    return () => controller.abort();
  }, [id, fetchVersion]);

  const refetch = useCallback(() => {
    setLoading(true);
    setError(null);
    setFetchVersion((version) => version + 1);
  }, []);

  return { project, loading, error, refetch, setProject };
}
