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
} from '../types';
import { findReferenceIssues } from './architecture-content.schema';

// The editor's model. Every optional value is a string ('' = unset) so MUI
// inputs stay controlled, numbers are typed as text and parsed on the way
// out, and each row carries a `uid` for React keys that survives renaming
// the business `id`. lib/content-form.ts converts to and from the API JSON.

const copy = messages.versions.validation;

// '' joins the enum so the select can hold "unset" without a null branch.
function optionalEnum<const T extends readonly [string, ...string[]]>(values: T) {
  return z.enum(['', ...values]);
}

export const TRI_STATE = ['', 'yes', 'no'] as const;
export type TriState = (typeof TRI_STATE)[number];

const rowId = z.string().trim().min(1, copy.idRequired).regex(KEBAB_ID_PATTERN, copy.idFormat);

export const metaFormSchema = z.object({
  company: z.string().trim().min(1, copy.companyRequired),
  title: z.string(),
  assessedBy: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, copy.dateFormat),
  version: z.string(),
  notes: z.string(),
});

export const ownerRowSchema = z.object({
  uid: z.string(),
  id: rowId,
  name: z.string().trim().min(1, copy.nameRequired),
  team: z.string(),
  role: z.string(),
  email: z.string(),
  external: z.boolean(),
  notes: z.string(),
});

export const systemRowSchema = z.object({
  uid: z.string(),
  id: rowId,
  name: z.string().trim().min(1, copy.nameRequired),
  vendor: z.string(),
  domain: z.string().trim().min(1, copy.domainRequired),
  type: z.enum(SYSTEM_TYPES),
  owner: z.string(),
  criticality: optionalEnum(CRITICALITIES),
  status: optionalEnum(STATUSES),
  users: z.string().regex(/^\d*$/, copy.usersInteger),
  hosting: z.string(),
  tags: z.array(z.string()),
  url: z.string(),
  issues: z.array(z.string()),
  notes: z.string(),
});

export const integrationRowSchema = z.object({
  uid: z.string(),
  id: rowId,
  name: z.string(),
  from: z.string().min(1, copy.fromRequired),
  to: z.string().min(1, copy.toRequired),
  via: z.string(),
  direction: optionalEnum(DIRECTIONS),
  pattern: z.enum(PATTERNS, { message: copy.patternRequired }),
  technology: z.string(),
  frequency: optionalEnum(FREQUENCIES),
  payload: z.string(),
  volume: z.string(),
  owner: z.string(),
  criticality: optionalEnum(CRITICALITIES),
  status: optionalEnum(STATUSES),
  monitored: z.enum(TRI_STATE),
  documented: z.enum(TRI_STATE),
  tags: z.array(z.string()),
  issues: z.array(z.string()),
  notes: z.string(),
});

export const versionFormSchema = z
  .object({
    label: z.string().trim().min(1, copy.labelRequired).max(255, copy.labelMax),
    notes: z.string(),
    // Kept verbatim so a JSON that declared "$schema" round-trips.
    schemaRef: z.string(),
    meta: metaFormSchema,
    owners: z.array(ownerRowSchema),
    systems: z.array(systemRowSchema),
    integrations: z.array(integrationRowSchema),
  })
  .superRefine((values, ctx) => {
    for (const issue of findReferenceIssues(values)) {
      ctx.addIssue({ code: 'custom', path: issue.path, message: issue.message });
    }
  });

export type VersionFormValues = z.infer<typeof versionFormSchema>;
export type MetaFormValues = z.infer<typeof metaFormSchema>;
export type OwnerRow = z.infer<typeof ownerRowSchema>;
export type SystemRow = z.infer<typeof systemRowSchema>;
export type IntegrationRow = z.infer<typeof integrationRowSchema>;
