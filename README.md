# Integration Map

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Bun](https://img.shields.io/badge/Bun-1.3-f9f1e1?logo=bun&logoColor=black)](https://bun.sh)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](frontend/package.json)
[![SQLite](https://img.shields.io/badge/SQLite-bun%3Asqlite-003b57?logo=sqlite)](api/db/schema.sql)

**Document and explore the systems of an organization and the integrations between them: who owns
what, what talks to what, and through which middleware.**

![Map view of a sample organization: 46 systems and 117 integrations around five middleware platforms](.github/assets/map-view.png)

<p align="center"><sub>The sample map in <a href="examples/nortia-retail.json"><code>examples/nortia-retail.json</code></a>: 46 systems, 117 integrations, five middleware platforms.</sub></p>

<!-- TABLE OF CONTENTS -->
<h2 id="table-of-contents"> :book: Table of Contents</h2>

<details open="open">
  <summary>Table of Contents</summary>
  <ol>
    <li><a href="#about-the-project"> ➤ About The Project</a></li>
    <li><a href="#features"> ➤ Features</a></li>
    <li><a href="#getting-started"> ➤ Getting Started</a></li>
    <li><a href="#usage"> ➤ Usage</a></li>
    <li><a href="#data-model"> ➤ Data Model</a></li>
    <li><a href="#from-documents-to-a-map"> ➤ From Documents to a Map</a></li>
    <li><a href="#api"> ➤ API</a></li>
    <li><a href="#project-structure"> ➤ Project Structure</a></li>
    <li><a href="#development"> ➤ Development</a></li>
    <li><a href="#license"> ➤ License</a></li>
  </ol>
</details>

![-----------------------------------------------------](.github/assets/rainbow.png)

<!-- ABOUT THE PROJECT -->
<h2 id="about-the-project"> :pencil: About The Project</h2>

<p align="justify">
  Integration landscapes tend to live in slide decks, spreadsheets and the heads of a few people.
  This project keeps them as data instead: one JSON document per map, edited through a web panel,
  validated by an API and drawn as an interactive graph.
</p>

<p align="justify">
  Every map is stored as a <b>version</b>. Take a snapshot of how things are today (<i>as is</i>),
  clone it, and work on the target state (<i>to be</i>) without losing the original.
</p>

```
Organization ──▶ Project ──▶ Version ──▶ { meta, owners, systems, integrations }
  Nortia Retail    HR domain    as-is 2026-01
                                to-be (cloned from as-is)
```

It is two applications sharing one data model:

| Part | Stack | What it does |
|---|---|---|
| [`api/`](api/README.md) | Bun, Express 5, `bun:sqlite`, zod | Stores organizations, projects and versions, and validates every map |
| [`frontend/`](frontend/README.md) | Next.js 16, MUI 9, react-hook-form, zod, Cytoscape | Manages versions, edits maps and draws them |

![-----------------------------------------------------](.github/assets/rainbow.png)

<!-- FEATURES -->
<h2 id="features"> :sparkles: Features</h2>

- **Organizations → projects → versions.** A project can be a business domain ("HR") or an
  initiative ("ERP migration"); each one holds as many versions of its map as needed.
- **Block editor.** Meta, owners, systems and integrations, with dropdowns that only offer what
  exists and inline validation that points at the exact row.

  ![Integrations editor: one row per integration, with from, to, middleware, pattern, frequency and owner](.github/assets/integration-editor.png)

- **Interactive map**, drawn with Cytoscape:

  | View | What it shows |
  |---|---|
  | Map | Systems and the integrations between them |
  | Hub | Middleware in the centre; point-to-point integrations stand out |
  | Owners | Systems coloured by the team that owns them |
  | Table | The same content as a table |

  Two modes (**logical**: one arrow per integration; **physical**: integrations that go through
  middleware are routed via it), five layouts, search, filters, full screen and PNG export.
- **JSON tab.** Import or export the whole map in one go.
- **Version cloning.** Every copy remembers which version it came from.

![-----------------------------------------------------](.github/assets/rainbow.png)

<!-- GETTING STARTED -->
<h2 id="getting-started"> :rocket: Getting Started</h2>

Requires [Bun](https://bun.sh) 1.3 or later.

```bash
git clone https://github.com/fluxaria/integration-map.git && cd integration-map

bun run install:all                                # dependencies of api/ and frontend/
cp api/.env.example api/.env
cp frontend/example.env.local frontend/.env.local

bun run dev                                        # api and frontend together
```

| Service | URL |
|---|---|
| Frontend | <http://localhost:3001> |
| API | <http://localhost:3000/v1/health> |

The API creates its SQLite database in `api/data/` on boot and applies
[`api/db/schema.sql`](api/db/schema.sql). There are no migrations: if the schema changes, delete
the file and start again.

![-----------------------------------------------------](.github/assets/rainbow.png)

<!-- USAGE -->
<h2 id="usage"> :compass: Usage</h2>

1. Create an **organization**, and a **project** inside it.
2. Create a **version**. It starts with an empty map.
3. Fill it in from the editor tabs, or paste a JSON into the **JSON** tab. To try it with a full
   map, use [`examples/nortia-retail.json`](examples/nortia-retail.json) (117 integrations); the
   example in [Data Model](#data-model) is a small one.
4. Open the **Map** tab to see the graph.
5. To work on a new scenario, **clone** the version and edit the copy.

![-----------------------------------------------------](.github/assets/rainbow.png)

<!-- DATA MODEL -->
<h2 id="data-model"> :card_file_box: Data Model</h2>

A version's content is a single JSON document with four blocks:

```json
{
  "meta": { "company": "Nortia Retail", "title": "Integration map", "date": "2026-01-15", "version": "0.1" },
  "owners": [
    { "id": "it", "name": "IT team", "team": "IT" }
  ],
  "systems": [
    { "id": "erp", "name": "ERP", "vendor": "SAP", "domain": "ERP", "type": "onprem", "owner": "it", "criticality": "high" },
    { "id": "crm", "name": "CRM", "vendor": "Salesforce", "domain": "Sales", "type": "saas", "owner": "it" },
    { "id": "esb", "name": "Middleware", "domain": "Integration", "type": "middleware" }
  ],
  "integrations": [
    { "id": "erp-crm-customers", "name": "Customers from ERP to CRM", "from": "erp", "to": "crm", "via": "esb", "pattern": "api", "frequency": "daily" }
  ]
}
```

| Block | Required | Main optional fields |
|---|---|---|
| `meta` | `company`, `date` (`YYYY-MM-DD`) | `title`, `assessedBy`, `version`, `notes` |
| `owners` | `id`, `name` | `team`, `role`, `email`, `external`, `notes` |
| `systems` | `id`, `name`, `domain`, `type` | `vendor`, `owner`, `criticality`, `status`, `hosting`, `users`, `url`, `tags`, `issues`, `notes` |
| `integrations` | `id`, `from`, `to`, `pattern` | `name`, `via`, `direction`, `technology`, `frequency`, `payload`, `volume`, `owner`, `criticality`, `status`, `monitored`, `documented`, `tags`, `issues`, `notes` |

| Field | Allowed values |
|---|---|
| `systems[].type` | `saas`, `onprem`, `cloud`, `middleware`, `external` |
| `integrations[].pattern` | `api`, `event`, `file`, `etl`, `database`, `native`, `manual` |
| `integrations[].frequency` | `realtime`, `hourly`, `daily`, `weekly`, `monthly`, `on-demand` |
| `integrations[].direction` | `one-way`, `bidirectional` |
| `criticality` | `high`, `medium`, `low` |
| `status` | `active`, `legacy`, `planned`, `deprecated` |

A few rules the API enforces on top of the types:

- **Ids are unique within each block** and written in `kebab-case`.
- **References must exist.** `systems[].owner` and `integrations[].owner` point to an owner;
  `integrations[].from`, `to` and `via` point to a system.
- **`via` is the middleware** an integration goes through. Leave it out for point-to-point.
- **Unknown fields are rejected**, so a typo fails loudly instead of being silently dropped.

The single source of truth is the zod schema in
[`architecture-content.ts`](api/src/modules/versions/domain/architecture-content.ts). Every field,
its allowed values and what it means are published as a JSON Schema in
[`schema/architecture.schema.json`](schema/architecture.schema.json), generated from it. A complete
example lives in [`example.json`](skills/architecture-map/assets/example.json).

![-----------------------------------------------------](.github/assets/rainbow.png)

<!-- FROM DOCUMENTS TO A MAP -->
<h2 id="from-documents-to-a-map"> :robot: From Documents to a Map</h2>

<p align="justify">
  Integration landscapes arrive as interface spreadsheets, PDFs and architecture documents, not as
  JSON. The <a href="skills/architecture-map/SKILL.md"><code>architecture-map</code></a> skill
  teaches Claude to read them and write the map: what counts as a system, when something is
  middleware, how to group a spreadsheet's rows into integrations, and what to record as a finding.
  It validates its own output before handing it over.
</p>

```
PDF, Excel, Word ──▶ Claude + architecture-map skill ──▶ map.json ──▶ JSON tab ──▶ Map
```

| File | What it is |
|---|---|
| [`SKILL.md`](skills/architecture-map/SKILL.md) | The workflow: read, inventory, write, validate, hand over |
| [`references/modeling-guide.md`](skills/architecture-map/references/modeling-guide.md) | How to turn documents into systems and integrations |
| [`assets/architecture.schema.json`](skills/architecture-map/assets/architecture.schema.json) | The JSON Schema, a generated copy |
| [`assets/example.json`](skills/architecture-map/assets/example.json) | A finished map |
| [`scripts/validate.py`](skills/architecture-map/scripts/validate.py) | The validator, Python standard library only |

### Install it

**claude.ai.** Package the skill and upload the zip as a custom skill:

```bash
bun run skill:zip      # writes dist/architecture-map.zip
```

**Claude Code.** Copy the folder into your skills, for one project or for every project:

```bash
cp -r skills/architecture-map <your-project>/.claude/skills/
cp -r skills/architecture-map ~/.claude/skills/
```

### Use it

Attach the documents and ask for the map:

> Build the architecture map for Nortia Retail from these documents. Scope: order to cash.

You get a JSON file and a summary of what was inferred, the issues found and the questions the
documents leave open. Paste the file into a version's **JSON** tab and save.

### Validate a map by hand

The same rules the API applies on save, with either validator:

```bash
bun run validate map.json                                   # with Bun, from this repository
python3 skills/architecture-map/scripts/validate.py map.json  # anywhere with Python 3
```

```
✗ map.json: 2 error(s)
  systems.0.type: invalid value "mainframe": expected one of saas, onprem, cloud, middleware, external
  integrations.3.to: unknown system "crm"
```

The Python validator also warns about likely modelling mistakes, such as a `via` that is not
middleware or a system with no integrations.

![-----------------------------------------------------](.github/assets/rainbow.png)

<!-- API -->
<h2 id="api"> :electric_plug: API</h2>

Every route hangs from `/v1`:

| Resource | Routes |
|---|---|
| Health | `GET /health`, `GET /diagnostics` |
| Organizations | `GET POST /organizations`, `GET PATCH DELETE /organizations/:id` |
| Projects | `GET POST /organizations/:id/projects`, `GET PATCH DELETE /projects/:id` |
| Versions | `GET POST /projects/:id/versions`, `GET PATCH DELETE /versions/:id`, `POST /versions/:id/clone` |

```bash
curl -s localhost:3000/v1/organizations \
  -H 'content-type: application/json' \
  -d '{"name":"Nortia Retail","slug":"nortia"}'
```

- **Deletes cascade.** Deleting an organization removes its projects and their versions.
- **`PATCH` on a version replaces the whole `content`** and validates it before saving.
- **Validation errors carry the full path** (`content.integrations.3.to`), so a client can mark the
  exact field.

The full contract is in [`api/documentation/endpoints.md`](api/documentation/endpoints.md), with
ready-to-run requests in [`api/documentation/http/`](api/documentation/http/).

![-----------------------------------------------------](.github/assets/rainbow.png)

<!-- PROJECT STRUCTURE -->
<h2 id="project-structure"> :file_folder: Project Structure</h2>

```
api/
  db/schema.sql              SQL schema, applied on boot
  src/modules/<module>/      domain, application and infrastructure per module
  tests/                     unit and integration tests
  documentation/             endpoint contract and sample requests
frontend/
  src/app/                   routes only
  src/features/<feature>/    organizations, projects, versions (editor and map)
  src/shared/                shell, theme, API client, every visible string
examples/                    sample maps to load and try the app with
schema/                      JSON Schema of the map, generated from the API
skills/architecture-map/     Claude skill: from documents to a map
package.json                 scripts that drive both applications
```

Each application's README goes into its own structure and conventions.

![-----------------------------------------------------](.github/assets/rainbow.png)

<!-- DEVELOPMENT -->
<h2 id="development"> :hammer_and_wrench: Development</h2>

```bash
bun run dev            # api and frontend together
bun run dev:api        # api only
bun run dev:frontend   # frontend only
bun run typecheck      # both
bun run test           # both
bun run schema         # regenerate the JSON Schema after changing the map's zod schema
bun run validate <f>   # validate a map file
bun run skill:zip      # package the skill for claude.ai
```

The JSON Schema in `schema/` and the copy inside the skill are generated: never edit them by hand.
A unit test fails when they fall behind the zod schema.

![-----------------------------------------------------](.github/assets/rainbow.png)

<!-- LICENSE -->
<h2 id="license"> :scroll: License</h2>

[MIT](LICENSE) © Fluxaria Tech SL
