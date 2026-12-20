# integration-map-frontend

Panel for the architecture API: organizations → projects → versions, and an editor for each version's map (meta, owners, systems, integrations) with related dropdowns, inline validation and a JSON import/export tab.

Next.js 16 (App Router) + MUI 9 + react-hook-form + zod 4 + axios, run with bun.

## Run

```bash
cp example.env.local .env.local   # already done locally
bun install
bun run dev                        # http://localhost:3001
```

The API must be running (`cd ../api && bun run dev`). `API_URL` is read at runtime by the server and handed to the browser through `window.__ENV__`, so one build serves any environment.

## Scripts

| Script | What it does |
|---|---|
| `bun run dev` | Dev server on port 3001 |
| `bun run build` | Production build. `output: 'standalone'` leaves a self-contained server in `.next/standalone` for Docker (`node server.js`); `bun run start` still serves it locally with a warning |
| `bun run typecheck` | `tsc --noEmit` |
| `bun run lint` | ESLint with the Next config |
| `bun run test` | Vitest, pure logic only (`src/**/*.test.ts`) |

## Structure

```
src/app/                       routes only; pages are 3-line shells
src/features/<feature>/        organizations, projects, versions
  types.ts                     API types and enums (as const)
  services/                    axios calls, one function per endpoint
  hooks/                       one hook per operation (useX, useCreateX…)
  schemas/                     zod form schemas + form<->payload mappers
  lib/                         pure logic with tests next to it
  components/                  views, dialogs, editors
src/shared/
  components/                  shell, sidebar, breadcrumbs, dialogs, footer
  config/env.ts                runtime env (API_URL)
  lib/                         axios, api-error, format, slug, uid
  messages.ts                  every visible string
  routes.ts                    ROUTES constant
  theme.ts                     MUI theme
```

Conventions: UI, code and comments in English; no literal strings in JSX (all in `messages.ts`); MUI deep imports; `Controller` + `useWatch` for forms; no global state library.
