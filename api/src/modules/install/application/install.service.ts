import type { Database } from 'bun:sqlite';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { db } from '@/config/infrastructure/sqlite.db';

const SCHEMA_FILE = join(import.meta.dir, '../../../../db/schema.sql');

/**
 * Applies db/schema.sql to an empty SQLite file. There is no migration
 * system on purpose: schema.sql is the single source of truth and a change
 * means recreating the file. Plain SQL so the schema reads as a document.
 */
export class InstallService {
    constructor(private readonly database: Database = db) {}

    isInstalled(): boolean {
        // organizations is the root table: if it exists, the schema was
        // applied as a whole, since schema.sql runs in one exec.
        const row = this.database
            .query(
                "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'organizations'",
            )
            .get();
        return row !== null;
    }

    applySchema(): void {
        const sql = readFileSync(SCHEMA_FILE, 'utf8');
        // PRAGMAs cannot run inside a transaction, so the file is applied
        // as-is rather than wrapped in one.
        this.database.exec(sql);
    }

    ensureInstalled(): void {
        if (this.isInstalled()) {
            console.log('[install] schema already present');
            return;
        }
        this.applySchema();
        console.log('[install] schema applied');
    }
}
