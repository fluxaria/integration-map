# Peticiones manuales (REST Client)

Ficheros `.http` para la extensión REST Client de VS Code (`humao.rest-client`). Arranca la API con `bun run dev` y pulsa "Send Request" sobre cada petición.

| Fichero | Qué cubre |
|---|---|
| `health.http` | health y diagnostics |
| `organizations.http` | CRUD de organizaciones y casos de error |
| `projects.http` | CRUD de proyectos dentro de una organización |
| `versions.http` | CRUD de versiones, content completo, validación y clone |

Cada fichero es autosuficiente: empieza creando lo que necesita y encadena los ids con variables de respuesta (`{{createOrganization.response.body.data.id}}`), así que hay que lanzar las peticiones en orden la primera vez. `@baseUrl` está al principio de cada fichero por si cambias el puerto.

`bodies/version-sample.json` es el mapa de ejemplo del POC (Nortia Retail) listo como body de creación de versión.
