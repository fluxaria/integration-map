# Manual requests (REST Client)

`.http` files for the VS Code REST Client extension (`humao.rest-client`). Start the API with `bun run dev` and click "Send Request" on each request.

| File | What it covers |
|---|---|
| `health.http` | health and diagnostics |
| `organizations.http` | Organization CRUD and error cases |
| `projects.http` | Project CRUD inside an organization |
| `versions.http` | Version CRUD, full content, validation and clone |

Each file stands alone: it starts by creating what it needs and chains ids through response variables (`{{createOrganization.response.body.data.id}}`), so run the requests in order the first time. `@baseUrl` sits at the top of each file in case you change the port.

`bodies/version-sample.json` is a sample map (Nortia Retail, fictitious) ready to use as the body to create a version.
