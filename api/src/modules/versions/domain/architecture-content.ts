import { z } from 'zod';

/**
 * The architecture map stored in versions.content. Mirror of the POC's
 * schema.json (draft-07), written in zod so the API has one validation
 * language and the error details come out in the same shape as every other
 * VALIDATION_ERROR. Strict objects everywhere = additionalProperties: false.
 *
 * Defaults declared in schema.json (external=false, status=active,
 * direction=one-way) are NOT applied here: the content is stored exactly as
 * the client sent it, and the viewer decides what a missing field means.
 */

// Stable kebab-case identifier, internal to the content (not a UUID).
export const contentId = z
    .string()
    .regex(
        /^[a-z0-9][a-z0-9-]*$/,
        'must be kebab-case: lowercase letters, numbers and hyphens',
    );

export const CRITICALITIES = ['high', 'medium', 'low'] as const;
export const STATUSES = ['active', 'legacy', 'planned', 'deprecated'] as const;
export const SYSTEM_TYPES = [
    'saas',
    'onprem',
    'cloud',
    'middleware',
    'external',
] as const;
export const DIRECTIONS = ['one-way', 'bidirectional'] as const;
export const PATTERNS = [
    'api',
    'event',
    'file',
    'etl',
    'database',
    'native',
    'manual',
] as const;
export const FREQUENCIES = [
    'realtime',
    'hourly',
    'daily',
    'weekly',
    'monthly',
    'on-demand',
] as const;

const issues = z.array(z.string());
const tags = z.array(z.string());

export const metaSchema = z.strictObject({
    company: z.string(),
    title: z.string().optional(),
    assessedBy: z.string().optional(),
    date: z.iso.date(),
    version: z.string().optional(),
    notes: z.string().optional(),
});

export const ownerSchema = z.strictObject({
    id: contentId,
    name: z.string(),
    team: z.string().optional(),
    role: z.string().optional(),
    email: z.string().optional(),
    external: z.boolean().optional(),
    notes: z.string().optional(),
});

export const systemSchema = z.strictObject({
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

export const integrationSchema = z.strictObject({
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

type Shape = z.infer<typeof shapeSchema>;

/**
 * JSON Schema cannot express references between arrays; this is where the
 * map becomes consistent: ids unique per block, and every owner / from / to
 * / via pointing at something that exists. Paths follow the offending field
 * so the frontend can highlight the exact row.
 */
function checkReferences(content: Shape, ctx: z.RefinementCtx): void {
    const ownerIds = collectUniqueIds(content.owners, 'owners', ctx);
    const systemIds = collectUniqueIds(content.systems, 'systems', ctx);
    collectUniqueIds(content.integrations, 'integrations', ctx);

    content.systems.forEach((system, i) => {
        if (system.owner !== undefined && !ownerIds.has(system.owner)) {
            ctx.addIssue({
                code: 'custom',
                path: ['systems', i, 'owner'],
                message: `unknown owner "${system.owner}"`,
            });
        }
    });

    content.integrations.forEach((integration, i) => {
        for (const field of ['from', 'to', 'via'] as const) {
            const ref = integration[field];
            if (ref !== undefined && !systemIds.has(ref)) {
                ctx.addIssue({
                    code: 'custom',
                    path: ['integrations', i, field],
                    message: `unknown system "${ref}"`,
                });
            }
        }
        if (
            integration.owner !== undefined &&
            !ownerIds.has(integration.owner)
        ) {
            ctx.addIssue({
                code: 'custom',
                path: ['integrations', i, 'owner'],
                message: `unknown owner "${integration.owner}"`,
            });
        }
    });
}

function collectUniqueIds(
    items: { id: string }[],
    block: string,
    ctx: z.RefinementCtx,
): Set<string> {
    const seen = new Set<string>();
    items.forEach((item, i) => {
        if (seen.has(item.id)) {
            ctx.addIssue({
                code: 'custom',
                path: [block, i, 'id'],
                message: `duplicate id "${item.id}"`,
            });
        }
        seen.add(item.id);
    });
    return seen;
}

export const architectureContentSchema =
    shapeSchema.superRefine(checkReferences);
export type ArchitectureContent = z.infer<typeof architectureContentSchema>;

/** What a brand-new version holds when the client sends no content. */
export function emptyArchitectureContent(meta: {
    company: string;
    title?: string;
}): ArchitectureContent {
    return {
        meta: {
            company: meta.company,
            ...(meta.title ? { title: meta.title } : {}),
            date: new Date().toISOString().slice(0, 10),
        },
        owners: [],
        systems: [],
        integrations: [],
    };
}
