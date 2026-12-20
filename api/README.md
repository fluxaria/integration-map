# architecture-api

API del mapa de arquitectura e integraciones. Bun + Express 5 + bun:sqlite, hexagonal ligera por módulos.

## Arrancar

```bash
cp .env.example .env   # ya hecho en local
bun install
bun run dev            # http://localhost:3000/v1/health
```

Al arrancar crea `data/architecture.sqlite` si no existe y aplica `db/schema.sql`. No hay migraciones: si cambia el schema, se borra el fichero y se recrea.

## Scripts

| Script | Qué hace |
|---|---|
| `bun run dev` | Servidor con recarga |
| `bun run typecheck` | `tsc --noEmit` |
| `bun run format` | Prettier (4 espacios, comillas simples) |
| `bun test` | Todos los tests |
| `bun run test:integration` | Recrea `data/architecture-test.sqlite` y corre `tests/integration` |
| `bun run test:unit` | Solo lógica pura |
| `bun run schema` | Regenera el JSON Schema del mapa desde zod (`schema/` y la skill). Obligatorio tras tocar `architecture-content.ts` |
| `bun run validate <fichero.json>` | Valida un mapa con las mismas reglas que la API |

Prueba rápida contra el servidor arrancado:

```bash
curl -s localhost:3000/v1/organizations -H 'content-type: application/json' -d '{"name":"Nortia Retail","slug":"nortia"}'
```

## Estructura

```
db/schema.sql                      esquema SQL plano, única fuente de verdad
src/index.ts                       bootstrap: db, install, listen, graceful shutdown
src/app.ts                         lista explícita de routers
src/config/env.ts                  envalid
src/config/infrastructure/         server.ts, sqlite.db.ts, container.ts (DI manual)
src/shared/helpers/                AppError, envelope, validación, mapeo de errores SQLite
src/shared/middleware/             errorHandler, requestLogger
src/modules/<modulo>/
    domain/                        entidad + interfaz de repositorio
    application/                   service + dto/
    infrastructure/http/           router
    infrastructure/persistence/sqlite/   *RepositoryImplementation
tests/integration/                 supertest contra la app real y BD de test
tests/unit/                        lógica pura
documentation/endpoints.md         contrato de la API
```

Convenciones: código y comentarios en inglés, docs y descripciones de tests en español. Props en snake_case espejo de la BD. Ids UUID v4 generados en la entidad.
