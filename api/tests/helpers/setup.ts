import { afterAll, beforeAll } from 'bun:test';
import { env } from '@/config/env';
import { db } from '@/config/infrastructure/sqlite.db';
import { ensureTestSchema } from './db';

// Same guardrail as the reset script: a test run must never touch a file
// that is not clearly a test database.
if (env.NODE_ENV !== 'test' || !env.DATABASE_FILE.endsWith('-test.sqlite')) {
    throw new Error(
        `[test] refusing to run against "${env.DATABASE_FILE}" with NODE_ENV=${env.NODE_ENV}`,
    );
}

beforeAll(() => {
    ensureTestSchema();
});

afterAll(() => {
    db.close();
});
