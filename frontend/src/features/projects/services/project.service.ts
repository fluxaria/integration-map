import { api } from '@/shared/lib/axios';
import type { ApiResponse } from '@/shared/types/api';
import type { CreateProjectPayload, Project, UpdateProjectPayload } from '../types';

export async function listProjects(organizationId: string, signal?: AbortSignal): Promise<Project[]> {
  const { data } = await api.get<ApiResponse<Project[]>>(
    `/organizations/${organizationId}/projects`,
    { signal },
  );
  return data.data;
}

export async function getProject(id: string, signal?: AbortSignal): Promise<Project> {
  const { data } = await api.get<ApiResponse<Project>>(`/projects/${id}`, { signal });
  return data.data;
}

export async function createProject(
  organizationId: string,
  payload: CreateProjectPayload,
): Promise<Project> {
  const { data } = await api.post<ApiResponse<Project>>(
    `/organizations/${organizationId}/projects`,
    payload,
  );
  return data.data;
}

export async function updateProject(id: string, payload: UpdateProjectPayload): Promise<Project> {
  const { data } = await api.patch<ApiResponse<Project>>(`/projects/${id}`, payload);
  return data.data;
}

export async function deleteProject(id: string): Promise<void> {
  await api.delete(`/projects/${id}`);
}
