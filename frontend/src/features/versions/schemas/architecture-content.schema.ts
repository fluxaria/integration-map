import { z } from 'zod';
import { KEBAB_ID_PATTERN } from '@/shared/lib/slug';
import { messages } from '@/shared/messages';
import {
  CRITICALITIES,
  DIRECTIONS,
  FREQUENCIES,
  PATTERNS,
  STATUSES,
  SYSTEM_TYPES,
  type ArchitectureContent,
} from '../types';

// Validates a raw JSON (pasted or uploaded) before it replaces the form.
// Same rules as the API's architecture-content.ts: strict objects, enums,
// kebab-case ids, unique ids per block and references that resolve.

const copy = messages.versions.validation;

const contentId = z.string().regex(KEBAB_ID_PATTERN, copy.idFormat);
const issues = z.array(z.string());
const tags = z.array(z.string());

const metaSchema = z.strictObject({
  company: z.string(),
  title: z.string().optional(),
  assessedBy: z.string().optional(),
  date: z.iso.date(copy.dateFormat),
  version: z.string().optional(),
  notes: z.string().optional(),
});

const ownerSchema = z.strictObject({
  id: contentId,
  name: z.string(),
  team: z.string().optional(),
  role: z.string().optional(),
  email: z.string().optional(),
  external: z.boolean().optional(),
  notes: z.string().optional(),
});

const systemSchema = z.strictObject({
  id: contentId,
  name: z.string(),
  vendor: z.string().optional(),
  domain: z.string(),
  type: z.enum(SYSTEM_TYPES),
  owner: contentId.optional(),
  criticality: z.enum(CRITICALITIES).optional(),
  status: z.enum(STATUSES).optional(),
  users: z.int().min(0).optional(),
  hosting: z.string().optional(),
  tags: tags.optional(),
  url: z.string().optional(),
  issues: issues.optional(),
  notes: z.string().optional(),
});

const integrationSchema = z.strictObject({
  id: contentId,
  name: z.string().optional(),
  from: contentId,
  to: contentId,
  via: contentId.optional(),
  direction: z.enum(DIRECTIONS).optional(),
  pattern: z.enum(PATTERNS),
  technology: z.string().optional(),
  frequency: z.enum(FREQUENCIES).optional(),
  payload: z.string().optional(),
  volume: z.string().optional(),
  owner: contentId.optional(),
  criticality: z.enum(CRITICALITIES).optional(),
  status: z.enum(STATUSES).optional(),
  monitored: z.boolean().optional(),
  documented: z.boolean().optional(),
  tags: tags.optional(),
  issues: issues.optional(),
  notes: z.string().optional(),
});

const shapeSchema = z.strictObject({
  $schema: z.string().optional(),
  meta: metaSchema,
  owners: z.array(ownerSchema),
  systems: z.array(systemSchema),
  integrations: z.array(integrationSchema),
});

export interface ReferenceIssue {
  path: (string | number)[];
  message: string;
}

/**
 * The cross-array rules JSON Schema cannot express. Shared by the raw JSON
 * validation and the form schema so both report the same thing. Rows carry
 * an optional empty-string reference in the form; '' means "unset" there.
 */
export function findReferenceIssues(content: {
  owners: { id: string }[];
  systems: { id: string; owner?: string }[];
  integrations: { id: string; from?: string; to?: string; via?: string; owner?: string }[];
}): ReferenceIssue[] {
  const found: ReferenceIssue[] = [];
  const ownerIds = collectIds(content.owners, 'owners', found);
  const systemIds = collectIds(content.systems, 'systems', found);
  collectIds(content.integrations, 'integrations', found);

  content.systems.forEach((system, i) => {
    if (system.owner && !ownerIds.has(system.owner)) {
      found.push({ path: ['systems', i, 'owner'], message: copy.ownerUnknown });
    }
  });
  content.integrations.forEach((integration, i) => {
    for (const field of ['from', 'to', 'via'] as const) {
      const ref = integration[field];
      if (ref && !systemIds.has(ref)) {
        found.push({ path: ['integrations', i, field], message: copy.systemUnknown });
      }
    }
    if (integration.owner && !ownerIds.has(integration.owner)) {
      found.push({ path: ['integrations', i, 'owner'], message: copy.ownerUnknown });
    }
  });
  return found;
}

function collectIds(items: { id: string }[], block: string, found: ReferenceIssue[]): Set<string> {
  const seen = new Set<string>();
  items.forEach((item, i) => {
    if (item.id && seen.has(item.id)) {
      found.push({ path: [block, i, 'id'], message: copy.idDuplicate });
    }
    seen.add(item.id);
  });
  return seen;
}

export const architectureContentSchema: z.ZodType<ArchitectureContent> = shapeSchema.superRefine(
  (content, ctx) => {
    for (const issue of findReferenceIssues(content)) {
      ctx.addIssue({ code: 'custom', path: issue.path, message: issue.message });
    }
  },
);
