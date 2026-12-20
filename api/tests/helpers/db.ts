import { db } from '@/config/infrastructure/sqlite.db';
import { installService } from '@/config/infrastructure/container';

export function ensureTestSchema(): void {
    installService.ensureInstalled();
}

/**
 * Wipes every business table between tests. Order matters only for
 * readability: the cascades would handle it from organizations alone.
 */
export function truncateAll(): void {
    db.exec('DELETE FROM versions');
    db.exec('DELETE FROM projects');
    db.exec('DELETE FROM organizations');
}
