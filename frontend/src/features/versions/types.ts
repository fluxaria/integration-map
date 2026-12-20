// Mirror of the API's architecture content (api/src/modules/versions/domain/
// architecture-content.ts). Enums are declared once here and every select,
// schema and label derives from them.

export const SYSTEM_TYPES = ['saas', 'onprem', 'cloud', 'middleware', 'external'] as const;
export type SystemType = (typeof SYSTEM_TYPES)[number];

export const CRITICALITIES = ['high', 'medium', 'low'] as const;
export type Criticality = (typeof CRITICALITIES)[number];

export const STATUSES = ['active', 'legacy', 'planned', 'deprecated'] as const;
export type Status = (typeof STATUSES)[number];

export const DIRECTIONS = ['one-way', 'bidirectional'] as const;
export type Direction = (typeof DIRECTIONS)[number];

export const PATTERNS = ['api', 'event', 'file', 'etl', 'database', 'native', 'manual'] as const;
export type Pattern = (typeof PATTERNS)[number];

export const FREQUENCIES = ['realtime', 'hourly', 'daily', 'weekly', 'monthly', 'on-demand'] as const;
export type Frequency = (typeof FREQUENCIES)[number];

export interface ContentMeta {
  company: string;
  title?: string;
  assessedBy?: string;
  date: string;
  version?: string;
  notes?: string;
}

export interface ContentOwner {
  id: string;
  name: string;
  team?: string;
  role?: string;
  email?: string;
  external?: boolean;
  notes?: string;
}

export interface ContentSystem {
  id: string;
  name: string;
  vendor?: string;
  domain: string;
  type: SystemType;
  owner?: string;
  criticality?: Criticality;
  status?: Status;
  users?: number;
  hosting?: string;
  tags?: string[];
  url?: string;
  issues?: string[];
  notes?: string;
}

export interface ContentIntegration {
  id: string;
  name?: string;
  from: string;
  to: string;
  via?: string;
  direction?: Direction;
  pattern: Pattern;
  technology?: string;
  frequency?: Frequency;
  payload?: string;
  volume?: string;
  owner?: string;
  criticality?: Criticality;
  status?: Status;
  monitored?: boolean;
  documented?: boolean;
  tags?: string[];
  issues?: string[];
  notes?: string;
}

export interface ArchitectureContent {
  $schema?: string;
  meta: ContentMeta;
  owners: ContentOwner[];
  systems: ContentSystem[];
  integrations: ContentIntegration[];
}

export interface VersionSummary {
  id: string;
  id_project: string;
  id_cloned_from: string | null;
  label: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Version extends VersionSummary {
  content: ArchitectureContent;
}

export interface CreateVersionPayload {
  label: string;
  notes?: string | null;
  content?: ArchitectureContent;
}

export interface UpdateVersionPayload {
  label?: string;
  notes?: string | null;
  content?: ArchitectureContent;
}

export interface CloneVersionPayload {
  label?: string;
  id_project?: string;
}
