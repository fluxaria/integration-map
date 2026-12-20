---
name: architecture-map
description: Build an architecture map JSON (systems, integrations, middleware and owners) from an organization's documentation, ready to load into the Architecture app. Use when someone shares integration inventories, interface listings, architecture or lineage documents, spreadsheets, diagrams exported as text or meeting notes and wants them turned into a map, or asks to create, extend, fix or validate an architecture map JSON.
---

# Architecture map

Turns documentation into one JSON document with four blocks (`meta`, `owners`, `systems`,
`integrations`) that the Architecture app loads as a version of a map. The output must pass
`scripts/validate.py`: the API rejects anything that does not.

Files in this skill:

| File | Read it |
|---|---|
| `assets/architecture.schema.json` | Always. Every field, its allowed values and what it means. Generated from the API, never edit it |
| `references/modeling-guide.md` | Always, before modelling. How to turn what the documents say into systems and integrations |
| `assets/example.json` | When unsure what a finished map looks like |
| `scripts/validate.py` | Run it on every draft. Standard library only |

## Workflow

### 1. Read the sources

Read every document the user gave before writing anything: a map built from half the sources has
to be rebuilt.

- **PDF / Word:** extract the text, and look at tables and diagrams; integrations often live in a
  final summary table.
- **Excel / CSV:** use `openpyxl` or `pandas`. Look at every sheet, the header rows and merged
  cells. Listings usually have one row per field, file or step, not per integration: see
  "Spreadsheets" in the modeling guide.
- **Several sources:** note which one each fact comes from. When they disagree, keep the most
  specific one and record the conflict in `issues`.

If the sources do not say which organization, scope or date the map is about, ask before going on.

### 2. Inventory, in this order

1. **Systems.** Every application, platform and third party that sends or receives data.
2. **Middleware.** The systems that move data between others (ESB, iPaaS, ETL tools,
   orchestrators). They are systems with `type: middleware`.
3. **Owners.** Only the teams or people the sources name as responsible.
4. **Integrations.** One per logical flow of data, from the real source to the real destination,
   with the middleware in `via`.

Settle the ids of systems and owners before writing integrations; every integration points at them.

### 3. Write the JSON

Write it to a file, for example `<organization>-architecture-map.json`. Rules that are not in the
schema:

- **Never copy secrets.** Passwords, keys, tokens, certificates and connection strings with
  credentials stay out, even when the source has them. Say in `meta.notes` that they were left out.
- **Do not invent.** A field the sources do not support stays empty. When something is a
  reasonable reading but not stated (a pattern, a criticality, a middleware), fill it in, add the
  tag `inferred` to that element and say what was inferred in its `notes`.
- **Gaps are findings.** An integration listed without detail, a system with no owner, two
  sources that disagree, a manual step: write it in `issues` of the element. That is what the
  assessment is for.
- **Keep personal data out.** Owners are teams unless the source names a person as responsible.
  No phone numbers or personal emails.
- **Write free text in the language the user works in.** Ids and enum values stay as the schema
  says.
- **`meta.notes` says where the map comes from:** the documents used, their date, what was out of
  scope and anything left out on purpose.

### 4. Validate until clean

```bash
python3 scripts/validate.py <file>.json
```

Fix every error and run it again. Then read every warning: each one is either a modelling mistake
to fix or a deliberate choice to explain in `notes`.

### 5. Hand it over

Give the user the JSON file and a short summary:

- How many owners, systems and integrations, and which middleware.
- What was inferred, and the main `issues` found.
- Open questions the sources did not answer, for the user to take back to the organization.
- How to load it: in the Architecture app, open a version, go to the **JSON** tab, paste or upload
  the file and save. Through the API: `PATCH /v1/versions/:id` with `{ "content": <the map> }`.

## Updating an existing map

When the user brings a map that already exists, keep its ids: the app and other versions refer to
them. Add, change or remove only what the new sources support, and say in `meta.notes` what
changed. If the map was cloned to work on a target state, systems to be retired go to
`status: legacy` or `deprecated` instead of disappearing.
