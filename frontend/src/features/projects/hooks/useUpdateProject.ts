'use client';

import { useCallback, useState } from 'react';
import { resolveApiError } from '@/shared/lib/api-error';
import { messages } from '@/shared/messages';
import { toProjectPayload, type ProjectFormValues } from '../schemas/project.schema';
import { updateProject } from '../services/project.service';
import type { Project } from '../types';

interface UseUpdateProject {
  submit: (id: string, values: ProjectFormValues) => Promise<void>;
  loading: boolean;
  error: string | null;
  clearError: () => void;
}

export function useUpdateProject(onUpdated: (project: Project) => void): UseUpdateProject {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = useCallback(
    async (id: string, values: ProjectFormValues) => {
      setLoading(true);
      setError(null);
      try {
        const project = await updateProject(id, toProjectPayload(values));
        onUpdated(project);
      } catch (err) {
        setError(
          resolveApiError(err, {
            statusMessages: { 409: messages.projects.errors.duplicateSlug },
            fallback: messages.projects.errors.updateFailed,
          }),
        );
      } finally {
        setLoading(false);
      }
    },
    [onUpdated],
  );

  const clearError = useCallback(() => setError(null), []);
  return { submit, loading, error, clearError };
}
