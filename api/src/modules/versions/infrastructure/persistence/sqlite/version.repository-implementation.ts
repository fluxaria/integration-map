import type { Database } from 'bun:sqlite';
import { db } from '@/config/infrastructure/sqlite.db';
import { handleDbError } from '@/shared/helpers/db';
import { AppError } from '@/shared/helpers/handleErrorApp';
import { parseOrNull, uuid } from '@/shared/helpers/validation';
import type { ArchitectureContent } from '../../../domain/architecture-content';
import type {
    Version,
    VersionProps,
    VersionSummaryProps,
} from '../../../domain/version';
import type { VersionRepository } from '../../../domain/version.repository';

const TABLE = 'versions';
const SUMMARY_COLUMNS =
    'id, id_project, id_cloned_from, label, notes, created_at, updated_at';
const SELECT_COLUMNS = `${SUMMARY_COLUMNS}, content`;

interface SummaryRow {
    id: string;
    id_project: string;
    id_cloned_from: string | null;
    label: string;
    notes: string | null;
    created_at: string;
    updated_at: string;
}

interface Row extends SummaryRow {
    content: string;
}

function toSummaryProps(row: SummaryRow): VersionSummaryProps {
    return {
        id: row.id,
        id_project: row.id_project,
        id_cloned_from: row.id_cloned_from,
        label: row.label,
        notes: row.notes,
        created_at: row.created_at,
        updated_at: row.updated_at,
    };
}

// content is TEXT in SQLite; the mapper is the only place that knows it.
// The entity validated it on the way in, so parsing here is trusted.
function toProps(row: Row): VersionProps {
    return {
        ...toSummaryProps(row),
        content: JSON.parse(row.content) as ArchitectureContent,
    };
}

export class VersionRepositoryImplementation implements VersionRepository {
    constructor(private readonly database: Database = db) {}

    async create(version: Version): Promise<VersionProps> {
        const p = version.toPrimitives();
        try {
            const row = this.database
                .query(
                    `INSERT INTO ${TABLE} (${SELECT_COLUMNS})
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                     RETURNING ${SELECT_COLUMNS}`,
                )
                .get(
                    p.id,
                    p.id_project,
                    p.id_cloned_from,
                    p.label,
                    p.notes,
                    p.created_at,
                    p.updated_at,
                    JSON.stringify(p.content),
                ) as Row;
            return toProps(row);
        } catch (error) {
            handleDbError(error);
        }
    }

    async getAllByProject(idProject: string): Promise<VersionSummaryProps[]> {
        const safeId = parseOrNull(uuid, idProject);
        if (safeId === null) return [];
        // Newest first: the list is "what is the latest snapshot".
        const rows = this.database
            .query(
                `SELECT ${SUMMARY_COLUMNS} FROM ${TABLE}
                 WHERE id_project = ?
                 ORDER BY created_at DESC`,
            )
            .all(safeId) as SummaryRow[];
        return rows.map(toSummaryProps);
    }

    async findById(id: string): Promise<VersionProps | null> {
        const safeId = parseOrNull(uuid, id);
        if (safeId === null) return null;
        const row = this.database
            .query(`SELECT ${SELECT_COLUMNS} FROM ${TABLE} WHERE id = ?`)
            .get(safeId) as Row | null;
        return row ? toProps(row) : null;
    }

    async update(version: Version): Promise<VersionProps> {
        const p = version.toPrimitives();
        try {
            const row = this.database
                .query(
                    `UPDATE ${TABLE}
                     SET label = ?, notes = ?, content = ?, updated_at = ?
                     WHERE id = ?
                     RETURNING ${SELECT_COLUMNS}`,
                )
                .get(
                    p.label,
                    p.notes,
                    JSON.stringify(p.content),
                    p.updated_at,
                    p.id,
                ) as Row | null;
            if (!row) throw new AppError('NOT_FOUND', 'Version not found');
            return toProps(row);
        } catch (error) {
            handleDbError(error);
        }
    }

    async delete(id: string): Promise<void> {
        const safeId = parseOrNull(uuid, id);
        if (safeId === null) return;
        // Clones of this version keep living; their id_cloned_from goes
        // NULL (ON DELETE SET NULL).
        this.database.run(`DELETE FROM ${TABLE} WHERE id = ?`, [safeId]);
    }
}
