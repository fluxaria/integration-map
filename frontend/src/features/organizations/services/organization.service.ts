import { api } from '@/shared/lib/axios';
import type { ApiResponse } from '@/shared/types/api';
import type {
  CreateOrganizationPayload,
  Organization,
  UpdateOrganizationPayload,
} from '../types';

export async function listOrganizations(signal?: AbortSignal): Promise<Organization[]> {
  const { data } = await api.get<ApiResponse<Organization[]>>('/organizations', { signal });
  return data.data;
}

export async function getOrganization(id: string, signal?: AbortSignal): Promise<Organization> {
  const { data } = await api.get<ApiResponse<Organization>>(`/organizations/${id}`, { signal });
  return data.data;
}

export async function createOrganization(payload: CreateOrganizationPayload): Promise<Organization> {
  const { data } = await api.post<ApiResponse<Organization>>('/organizations', payload);
  return data.data;
}

export async function updateOrganization(
  id: string,
  payload: UpdateOrganizationPayload,
): Promise<Organization> {
  const { data } = await api.patch<ApiResponse<Organization>>(`/organizations/${id}`, payload);
  return data.data;
}

export async function deleteOrganization(id: string): Promise<void> {
  await api.delete(`/organizations/${id}`);
}
