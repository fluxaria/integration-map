import { readFileSync } from 'node:fs';
import { architectureContentSchema } from '@/modules/versions/domain/architecture-content';

// Validates map files with exactly the rules the API applies on save.
// Usage: bun run validate <file.json> [more.json...]
// Exit code 0 when every file is valid, 1 otherwise.
const files = process.argv.slice(2);
if (files.length === 0) {
    console.error('usage: bun run validate <file.json> [more.json...]');
    process.exit(2);
}

let failed = false;
for (const file of files) {
    let data: unknown;
    try {
        data = JSON.parse(readFileSync(file, 'utf8'));
    } catch (error) {
        console.error(`✗ ${file}: ${(error as Error).message}`);
        failed = true;
        continue;
    }

    const result = architectureContentSchema.safeParse(data);
    if (result.success) {
        const { owners, systems, integrations } = result.data;
        console.log(
            `✓ ${file}: ${owners.length} owners, ${systems.length} systems, ${integrations.length} integrations`,
        );
        continue;
    }

    failed = true;
    console.error(`✗ ${file}: ${result.error.issues.length} error(s)`);
    for (const issue of result.error.issues) {
        const path = issue.path.join('.') || '(root)';
        console.error(`  ${path}: ${issue.message}`);
    }
}
process.exit(failed ? 1 : 0);
