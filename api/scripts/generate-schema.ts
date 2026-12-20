import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import {
    architectureJsonSchema,
    JSON_SCHEMA_FILES,
} from '@/modules/versions/domain/architecture-content';

// Writes the JSON Schema of the map, generated from the zod schema, to every
// place that ships it. Run after any change to architecture-content.ts.
const root = resolve(import.meta.dir, '../..');
const json = `${JSON.stringify(architectureJsonSchema(), null, 2)}\n`;

for (const file of JSON_SCHEMA_FILES) {
    const target = resolve(root, file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, json);
    console.log(`[schema] wrote ${file}`);
}
