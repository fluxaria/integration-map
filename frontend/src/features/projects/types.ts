export interface Project {
  id: string;
  id_organization: string;
  name: string;
  slug: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateProjectPayload {
  name: string;
  slug: string;
  description?: string | null;
}

export type UpdateProjectPayload = Partial<CreateProjectPayload>;
