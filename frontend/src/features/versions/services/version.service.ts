import { api } from '@/shared/lib/axios';
import type { ApiResponse } from '@/shared/types/api';
import type {
  CloneVersionPayload,
  CreateVersionPayload,
  UpdateVersionPayload,
  Version,
  VersionSummary,
} from '../types';

// GET /projects/:id/versions returns summaries (no content) on purpose: the
// map can be tens of kb per row.
export async function listVersions(projectId: string, signal?: AbortSignal): Promise<VersionSummary[]> {
  const { data } = await api.get<ApiResponse<VersionSummary[]>>(
    `/projects/${projectId}/versions`,
    { signal },
  );
  return data.data;
}

export async function getVersion(id: string, signal?: AbortSignal): Promise<Version> {
  const { data } = await api.get<ApiResponse<Version>>(`/versions/${id}`, { signal });
  return data.data;
}

export async function createVersion(projectId: string, payload: CreateVersionPayload): Promise<Version> {
  const { data } = await api.post<ApiResponse<Version>>(`/projects/${projectId}/versions`, payload);
  return data.data;
}

export async function updateVersion(id: string, payload: UpdateVersionPayload): Promise<Version> {
  const { data } = await api.patch<ApiResponse<Version>>(`/versions/${id}`, payload);
  return data.data;
}

export async function deleteVersion(id: string): Promise<void> {
  await api.delete(`/versions/${id}`);
}

export async function cloneVersion(id: string, payload: CloneVersionPayload): Promise<Version> {
  const { data } = await api.post<ApiResponse<Version>>(`/versions/${id}/clone`, payload);
  return data.data;
}
