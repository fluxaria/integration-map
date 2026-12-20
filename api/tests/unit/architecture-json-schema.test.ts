import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
    architectureJsonSchema,
    JSON_SCHEMA_FILES,
} from '@/modules/versions/domain/architecture-content';

const root = resolve(import.meta.dir, '../../..');

describe('Generated JSON Schema', () => {
    test.each(JSON_SCHEMA_FILES)(
        '%s is up to date with architecture-content.ts (if it fails: bun run schema)',
        (file) => {
            const published = JSON.parse(
                readFileSync(resolve(root, file), 'utf8'),
            );
            expect(published).toEqual(architectureJsonSchema());
        },
    );
});
