import { existsSync, rmSync } from 'node:fs';
import { env } from '@/config/env';
import { openDatabase } from '@/config/infrastructure/sqlite.db';
import { InstallService } from '@/modules/install/application/install.service';

// Guardrail: this script deletes the file. Only a test database may be
// deleted, and a test database is one whose name says so.
if (env.NODE_ENV !== 'test' || !env.DATABASE_FILE.endsWith('-test.sqlite')) {
    console.error(
        `[test-db] refusing to reset "${env.DATABASE_FILE}": NODE_ENV must be test and the file must end in -test.sqlite`,
    );
    process.exit(1);
}

for (const suffix of ['', '-wal', '-shm']) {
    const file = `${env.DATABASE_FILE}${suffix}`;
    if (existsSync(file)) rmSync(file);
}

const database = openDatabase(env.DATABASE_FILE);
new InstallService(database).applySchema();
database.close();
console.log(`[test-db] recreated ${env.DATABASE_FILE}`);
