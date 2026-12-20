import { z } from 'zod';

/**
 * The architecture map stored in versions.content. This file is the single
 * source of truth for its shape: schema/architecture.schema.json (and the
 * copy the skill ships with) are generated from it by `bun run schema`.
 * Strict objects everywhere = additionalProperties: false.
 *
 * The descriptions are part of the contract: they end up in the JSON Schema
 * and are what a person or a model reads to fill a map in.
 *
 * Missing optional fields are NOT defaulted: the content is stored exactly as
 * the client sent it, and the viewer decides what a missing field means
 * (external=false, status=active, direction=one-way).
 */

// Stable kebab-case identifier, internal to the content (not a UUID).
export const contentId = z
    .string()
    .regex(
        /^[a-z0-9][a-z0-9-]*$/,
        'must be kebab-case: lowercase letters, numbers and hyphens',
    )
    .describe('Stable kebab-case identifier, unique within its block');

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

const issues = z
    .array(z.string())
    .describe('Findings of the assessment about this element');
const tags = z.array(z.string());
const criticality = z.enum(CRITICALITIES);
const status = z
    .enum(STATUSES)
    .describe(
        'active: in production. legacy: in production but to be retired. planned: not built yet. deprecated: switched off or being switched off. Missing means active.',
    );

export const metaSchema = z
    .strictObject({
        company: z.string().describe('Organization being assessed'),
        title: z.string().optional().describe('Title of the map'),
        assessedBy: z.string().optional().describe('Who put the map together'),
        date: z.iso
            .date()
            .describe('Date of the snapshot the map describes, YYYY-MM-DD'),
        version: z.string().optional(),
        notes: z
            .string()
            .optional()
            .describe('Sources used, scope, and anything left out on purpose'),
    })
    .describe('What the map is about');

export const ownerSchema = z.strictObject({
    id: contentId,
    name: z.string().describe('Person or team'),
    team: z
        .string()
        .optional()
        .describe(
            'Team or area. Groups and colours systems in the Owners view.',
        ),
    role: z.string().optional(),
    email: z.string().optional(),
    external: z
        .boolean()
        .optional()
        .describe('true for a vendor or consultancy. Missing means false.'),
    notes: z.string().optional(),
});

export const systemSchema = z.strictObject({
    id: contentId,
    name: z.string(),
    vendor: z
        .string()
        .optional()
        .describe('Vendor or product: SAP, Salesforce, Workday...'),
    domain: z
        .string()
        .describe(
            'Business domain, free text: ERP, CRM, HR, eCommerce, Data, Integration, Identity, Finance... The order of first appearance fixes its colour on the map.',
        ),
    type: z
        .enum(SYSTEM_TYPES)
        .describe(
            'saas: third-party SaaS. onprem: in an own data centre. cloud: own IaaS/PaaS. middleware: integration platform (iPaaS, ESB, ETL). external: a third party system (partner, bank, logistics).',
        ),
    owner: contentId.optional().describe('id of an owner'),
    criticality: criticality.optional(),
    status: status.optional(),
    users: z.int().min(0).optional().describe('Approximate number of users'),
    hosting: z
        .string()
        .optional()
        .describe('Where it runs: region, data centre, cloud account...'),
    tags: tags.optional(),
    url: z.string().optional(),
    issues: issues.optional(),
    notes: z.string().optional(),
});

export const integrationSchema = z.strictObject({
    id: contentId,
    name: z
        .string()
        .optional()
        .describe('Short readable name. When missing, the payload is shown.'),
    from: contentId.describe('id of the system the data comes from'),
    to: contentId.describe('id of the system the data goes to'),
    via: contentId
        .optional()
        .describe(
            'id of the middleware system it goes through. Missing means point to point.',
        ),
    direction: z.enum(DIRECTIONS).optional().describe('Missing means one-way'),
    pattern: z
        .enum(PATTERNS)
        .describe(
            'api: synchronous REST/SOAP/GraphQL. event: messaging, queues, webhooks. file: files (SFTP, shared folders). etl: data pipeline. database: direct database access or replication. native: vendor connector. manual: someone does it by hand.',
        ),
    technology: z
        .string()
        .optional()
        .describe(
            'Free technical detail: REST, IDoc, SFTP, Kafka, Fivetran, native connector...',
        ),
    frequency: z.enum(FREQUENCIES).optional(),
    payload: z
        .string()
        .optional()
        .describe('What data travels: orders, customers, stock...'),
    volume: z
        .string()
        .optional()
        .describe('Approximate volume: 5k records/day, 200 MB/night...'),
    owner: contentId
        .optional()
        .describe(
            'id of the owner of the integration, which may differ from the owners of its systems',
        ),
    criticality: criticality.optional(),
    status: status.optional(),
    monitored: z
        .boolean()
        .optional()
        .describe('Does it have monitoring and alerts?'),
    documented: z
        .boolean()
        .optional()
        .describe('Is there documentation for it?'),
    tags: tags.optional(),
    issues: issues.optional(),
    notes: z.string().optional(),
});

export const shapeSchema = z
    .strictObject({
        $schema: z.string().optional(),
        meta: metaSchema,
        owners: z
            .array(ownerSchema)
            .describe(
                'People or teams responsible. Systems and integrations point to them by id.',
            ),
        systems: z
            .array(systemSchema)
            .describe(
                'Systems, applications and platforms. Middleware is one more system, with type middleware.',
            ),
        integrations: z
            .array(integrationSchema)
            .describe(
                'One entry per logical integration: what talks to what. If it goes through middleware, say so in via.',
            ),
    })
    .meta({
        title: 'Architecture map',
        description:
            'Systems of an organization, the integrations between them (with or without middleware) and who owns what. JSON Schema cannot express two rules the API also enforces: ids are unique within each block, and every owner / from / to / via points at an existing owner or system.',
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

/**
 * The map as a draft-07 JSON Schema, for editors, other tools and the skill.
 * Generated, never hand-written: `bun run schema` writes it to the files in
 * JSON_SCHEMA_FILES, and a unit test fails when they fall behind this file.
 */
export function architectureJsonSchema(): Record<string, unknown> {
    return z.toJSONSchema(shapeSchema, { target: 'draft-7' });
}

/** Where the generated JSON Schema lives, relative to the repository root. */
export const JSON_SCHEMA_FILES = [
    'schema/architecture.schema.json',
    'skills/architecture-map/assets/architecture.schema.json',
] as const;
