import { Database } from 'bun:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { env } from '@/config/env';

/**
 * Opens (and creates if missing) the SQLite file. Exported as a function so
 * tests and scripts can open a different file; the app uses the `db`
 * singleton below.
 *
 * - foreign_keys is per connection and off by default, so it is set here,
 *   not only in schema.sql.
 * - WAL lets readers and the single writer coexist without locking errors
 *   when the frontend polls while a save is in flight.
 * - strict mode makes bind params fail loudly on a typo instead of binding
 *   NULL silently.
 */
export function openDatabase(file: string = env.DATABASE_FILE): Database {
    if (file === ':memory:') {
        throw new Error('[db] in-memory databases are not allowed');
    }
    mkdirSync(dirname(file), { recursive: true });
    const database = new Database(file, { create: true, strict: true });
    database.exec('PRAGMA foreign_keys = ON');
    database.exec('PRAGMA journal_mode = WAL');
    return database;
}

export const db = openDatabase();

export function connectDB(): void {
    // bun:sqlite opens synchronously; this only confirms the file answers,
    // so a corrupt or unreadable file fails at boot rather than on the first
    // request.
    db.query('SELECT 1').get();
    console.log(`[db] sqlite ready at ${env.DATABASE_FILE}`);
}
