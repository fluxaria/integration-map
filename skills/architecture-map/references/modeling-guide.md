# Modeling guide

How to turn what documents say into systems and integrations. The schema says what is valid; this
says what is right.

## Systems

**A system is something that owns, produces or consumes data**: an application, a platform, a
database a team treats as a product, or a third party.

| The source mentions | Model it as |
|---|---|
| A SaaS product (Salesforce, Workday, SuccessFactors) | `type: saas` |
| An application in the organization's data centre | `type: onprem` |
| An application on the organization's own cloud account | `type: cloud` |
| An ESB, iPaaS, ETL tool or orchestrator (MuleSoft, SAP CPI, Boomi, Informatica, Azure Data Factory) | `type: middleware` |
| A partner, bank, carrier, insurer or provider outside the organization | `type: external` |

- **One system per product instance that matters.** Two environments of the same product (dev and
  prod) are one system. Two separate instances that hold different data (one ERP per country) are
  two.
- **A file server or SFTP that is only a mailbox is not a system.** Name it in the integration's
  `technology`. It becomes a system only when it does work of its own (transforms, routes, keeps
  history someone relies on).
- **Modules are not systems** unless they are separate products. SuccessFactors Employee Central
  and its Time Off module are one system; put the modules in `tags`.
- **`domain` is a short business area** (HR, ERP, CRM, Finance, Data, Integration, Identity). Reuse
  the same words across the map: every distinct value gets its own colour.
- **`status: legacy`** for a system the sources say will be replaced; name what replaces it in
  `notes`. **`planned`** for one that does not exist yet.

Ids are short and stable: the product's usual short name (`sfsf`, `workday`, `sap-ecc`,
`salesforce`), or what makes the instance distinct (`sap-ecc-es`, `sap-ecc-mx`).

## Middleware and `via`

An integration goes **from the system that has the data to the system that needs it**. Middleware
it passes through goes in `via`, not in `from` or `to`.

| The source says | Integration |
|---|---|
| ERP sends orders to the CRM through MuleSoft | `from: erp`, `to: crm`, `via: mulesoft` |
| ERP writes a file, Informatica picks it up and loads the data warehouse | `from: erp`, `to: dwh`, `via: informatica` |
| ERP writes a file on an SFTP and the CRM picks it up | `from: erp`, `to: crm`, no `via`, `pattern: file`, the SFTP in `technology` |
| HR → SFTP → SAP CPI → payroll provider | `from: hr`, `to: payroll`, `via: sap-cpi`; the SFTP hop in `technology` |
| An orchestrator reads AD and writes the same data to two systems | Two integrations: `from: ad` to each target, both `via` the orchestrator |

- **`via` holds one system.** With two middleware in a chain, put the one that transforms or routes
  in `via` and describe the other in `technology`.
- **Middleware in `from` or `to` only when it is a real end**: it keeps the data itself, or it is
  the system being monitored. The validator warns when `from` or `to` is middleware and `via` is
  empty; check that it is deliberate.

## Integrations

**One integration per logical flow**: one source, one destination, one purpose.

- **Different data or purpose between the same two systems: separate integrations.** Employees
  and cost centres from HR to the ERP are two.
- **The same data in both directions, kept in sync: one integration** with
  `direction: bidirectional`. Different data each way: two one-way integrations.
- **`name`** says what travels and where: "Employees to payroll", "Cost centres to HR".
- **`payload`** lists the data, with the source's own names for files, entities or fields when it
  gives them.
- **`technology`** is the how: protocol, file name and format, job or flow name, schedule.
- **Ids** read `<from>-<to>-<what>`: `sfsf-docebo-employees`, `erp-crm-customers`.

### Choosing `pattern`

| The source says | `pattern` |
|---|---|
| REST, SOAP, OData, GraphQL, web service, synchronous call | `api` |
| Queue, topic, Kafka, events, webhooks, messages | `event` |
| CSV, XML or fixed-width files, SFTP, FTP, shared folder, mailbox | `file` |
| Data pipeline, ETL or ELT job, data warehouse or data lake load | `etl` |
| Direct reads or writes on the other system's database, replication, DB links | `database` |
| A connector the vendor provides, configured rather than built | `native` |
| Someone exports, emails, types or uploads it by hand | `manual` |

When the source names both (an ETL tool that drops a file), pick the one that describes how the
**destination** receives the data, and put the rest in `technology`.

### Other fields

- **`frequency`**: only when stated or obvious from a schedule ("every night at 22:00" is `daily`,
  "every 5 minutes" is `realtime`).
- **`documented: true`** when the source describes the integration in enough detail to rebuild it;
  **`false`** when it is only listed.
- **`monitored`**: only when the source says whether alerts or monitoring exist.
- **`criticality`**: as stated. If inferred (payroll and finance flows are usually `high`), tag the
  integration `inferred`.

## Owners

- **Teams before people.** "IT team", "HR systems team", "Data platform".
- **Only when the source says so.** An unowned system is a finding: leave `owner` empty and add an
  issue.
- **`external: true`** for vendors and consultancies.
- **`team`** groups owners in the Owners view; reuse the same values.

## Spreadsheets

Interface listings rarely have one row per integration. Before writing anything, work out what a
row is:

| One row is | Do |
|---|---|
| A field or column of a file | Group rows by file or interface; the fields go to `payload` |
| A step of a flow (extract, transform, send) | Group by flow; the steps go to `technology`, the middleware to `via` |
| An interface per environment or per company | Group by interface; list the variants in `notes` |
| One integration | Map it directly |

Say in `meta.notes` how many rows the listing had and how many integrations came out of it, and
how rows were grouped. Rows that could not be classified go in `meta.notes` too, not silently
dropped.

## Issues worth recording

- Integrations listed without content, frequency, transport or owner.
- Manual steps in the middle of a flow.
- The same data written to two systems in parallel with no consistency check.
- Point-to-point integrations that bypass the middleware the organization uses.
- Two sources that disagree, and which one the map follows.
- Systems to be replaced and every integration that will have to be redone.
