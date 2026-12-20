# Endpoints

Global prefix `/v1/`. Success envelope `{ "status": true, "data": ... }`, always 200.
Error envelope `{ "status": false, "error": { "code", "message", "details?" } }`.

| Code | HTTP |
|---|---|
| `VALIDATION_ERROR` | 400 |
| `NOT_FOUND` | 404 |
| `CONFLICT` | 409 |
| `INTERNAL_ERROR` | 500 |

✅ = implemented.

## Health

| Method | Route | Params / Body | Notes |
|---|---|---|---|
| GET | `/health` | | ✅ No envelope, no I/O. `{ status: 'ok' }` |
| GET | `/diagnostics` | | ✅ API version and whether the schema is installed |

## Organizations

| Method | Route | Params / Body | Notes |
|---|---|---|---|
| GET | `/organizations` | | ✅ Full list |
| POST | `/organizations` | `{ name, slug, description? }` | ✅ Unique slug |
| GET | `/organizations/:organizationId` | | ✅ |
| PATCH | `/organizations/:organizationId` | `{ name?, slug?, description? }` | ✅ |
| DELETE | `/organizations/:organizationId` | | ✅ Cascades to projects and versions. `data: null` |

## Projects

| Method | Route | Params / Body | Notes |
|---|---|---|---|
| GET | `/organizations/:organizationId/projects` | | ✅ 404 if the organization does not exist |
| POST | `/organizations/:organizationId/projects` | `{ name, slug, description? }` | ✅ Slug unique within the organization |
| GET | `/projects/:projectId` | | ✅ |
| PATCH | `/projects/:projectId` | `{ name?, slug?, description? }` | ✅ |
| DELETE | `/projects/:projectId` | | ✅ Cascades to versions. `data: null` |

## Versions

| Method | Route | Params / Body | Notes |
|---|---|---|---|
| GET | `/projects/:projectId/versions` | | ✅ Without `content`, most recent first |
| POST | `/projects/:projectId/versions` | `{ label, notes?, content? }` | ✅ Without `content` it starts with a minimal valid JSON |
| GET | `/versions/:versionId` | | ✅ With the full `content` |
| PATCH | `/versions/:versionId` | `{ label?, notes?, content? }` | ✅ `content` replaces the whole JSON and is validated as described below |
| DELETE | `/versions/:versionId` | | ✅ `data: null`. Copies keep their row with `id_cloned_from: null` |
| POST | `/versions/:versionId/clone` | `{ label?, id_project? }` | ✅ Same project by default. Stores `id_cloned_from` |

## `content` validation

A version's `content` is the whole map (`meta`, `owners`, `systems`, `integrations`). It is validated in `src/modules/versions/domain/architecture-content.ts`, the single source of truth: `bun run schema` generates from it the JSON Schema published in `schema/architecture.schema.json`. On top of that come two rules JSON Schema cannot express:

- Ids unique within each block.
- `systems[].owner` and `integrations[].owner` point to an existing owner; `integrations[].from`, `to` and `via` point to an existing system.

The `details` of a `VALIDATION_ERROR` carry the full path (`content.integrations.3.to`) so the frontend can highlight the exact row. Defaults (`external`, `status`, `direction`) are not applied: what the client sends is what gets stored.
