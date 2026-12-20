# Endpoints

Prefijo global `/v1/`. Envelope de éxito `{ "status": true, "data": ... }`, siempre 200.
Envelope de error `{ "status": false, "error": { "code", "message", "details?" } }`.

| Código | HTTP |
|---|---|
| `VALIDATION_ERROR` | 400 |
| `NOT_FOUND` | 404 |
| `CONFLICT` | 409 |
| `INTERNAL_ERROR` | 500 |

✅ = implementado.

## Health

| Verbo | Ruta | Params / Body | Comentario |
|---|---|---|---|
| GET | `/health` | | ✅ Sin envelope, sin I/O. `{ status: 'ok' }` |
| GET | `/diagnostics` | | ✅ Versión de la API y si el schema está instalado |

## Organizations

| Verbo | Ruta | Params / Body | Comentario |
|---|---|---|---|
| GET | `/organizations` | | ✅ Lista completa |
| POST | `/organizations` | `{ name, slug, description? }` | ✅ Slug único |
| GET | `/organizations/:organizationId` | | ✅ |
| PATCH | `/organizations/:organizationId` | `{ name?, slug?, description? }` | ✅ |
| DELETE | `/organizations/:organizationId` | | ✅ Cascada a projects y versions. `data: null` |

## Projects

| Verbo | Ruta | Params / Body | Comentario |
|---|---|---|---|
| GET | `/organizations/:organizationId/projects` | | ✅ 404 si la organización no existe |
| POST | `/organizations/:organizationId/projects` | `{ name, slug, description? }` | ✅ Slug único dentro de la organización |
| GET | `/projects/:projectId` | | ✅ |
| PATCH | `/projects/:projectId` | `{ name?, slug?, description? }` | ✅ |
| DELETE | `/projects/:projectId` | | ✅ Cascada a versions. `data: null` |

## Versions

| Verbo | Ruta | Params / Body | Comentario |
|---|---|---|---|
| GET | `/projects/:projectId/versions` | | ✅ Sin `content`, más reciente primero |
| POST | `/projects/:projectId/versions` | `{ label, notes?, content? }` | ✅ Sin `content` arranca con un JSON mínimo válido |
| GET | `/versions/:versionId` | | ✅ Con `content` completo |
| PATCH | `/versions/:versionId` | `{ label?, notes?, content? }` | ✅ `content` reemplaza el JSON entero y se valida contra `schema.json` |
| DELETE | `/versions/:versionId` | | ✅ `data: null`. Las copias conservan su fila con `id_cloned_from: null` |
| POST | `/versions/:versionId/clone` | `{ label?, id_project? }` | ✅ Mismo proyecto por defecto. Guarda `id_cloned_from` |

## Validación de `content`

El `content` de una versión es el mapa completo (`meta`, `owners`, `systems`, `integrations`). Se valida en `src/modules/versions/domain/architecture-content.ts`, que es la fuente de verdad: `bun run schema` genera a partir de él el JSON Schema publicado en `schema/architecture.schema.json`. A eso se suman dos reglas que JSON Schema no puede expresar:

- Ids únicos dentro de cada bloque.
- `systems[].owner`, `integrations[].owner` apuntan a un owner existente; `integrations[].from`, `to`, `via` apuntan a un sistema existente.

Los `details` de un `VALIDATION_ERROR` llevan el path completo (`content.integrations.3.to`) para que el frontend pueda marcar la fila exacta. Los valores por defecto (`external`, `status`, `direction`) no se aplican: se guarda lo que envía el cliente.
