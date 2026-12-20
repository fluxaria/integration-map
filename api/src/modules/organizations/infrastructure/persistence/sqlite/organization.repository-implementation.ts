import type { Database } from 'bun:sqlite';
import { db } from '@/config/infrastructure/sqlite.db';
import { handleDbError } from '@/shared/helpers/db';
import { AppError } from '@/shared/helpers/handleErrorApp';
import { parseOrNull, uuid } from '@/shared/helpers/validation';
import type {
    Organization,
    OrganizationProps,
} from '../../../domain/organization';
import type { OrganizationRepository } from '../../../domain/organization.repository';

const TABLE = 'organizations';
const SELECT_COLUMNS = 'id, name, slug, description, created_at, updated_at';

interface Row {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    created_at: string;
    updated_at: string;
}

// Explicit mapper row -> Props, no ORM. Trivial today; the place to convert
// types when a column stops being a plain string.
function toProps(row: Row): OrganizationProps {
    return {
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description,
        created_at: row.created_at,
        updated_at: row.updated_at,
    };
}

export class OrganizationRepositoryImplementation implements OrganizationRepository {
    constructor(private readonly database: Database = db) {}

    async create(organization: Organization): Promise<OrganizationProps> {
        const p = organization.toPrimitives();
        try {
            const row = this.database
                .query(
                    `INSERT INTO ${TABLE} (${SELECT_COLUMNS})
                     VALUES (?, ?, ?, ?, ?, ?)
                     RETURNING ${SELECT_COLUMNS}`,
                )
                .get(
                    p.id,
                    p.name,
                    p.slug,
                    p.description,
                    p.created_at,
                    p.updated_at,
                ) as Row;
            return toProps(row);
        } catch (error) {
            handleDbError(error);
        }
    }

    async getAll(): Promise<OrganizationProps[]> {
        const rows = this.database
            .query(
                `SELECT ${SELECT_COLUMNS} FROM ${TABLE} ORDER BY created_at ASC`,
            )
            .all() as Row[];
        return rows.map(toProps);
    }

    async findById(id: string): Promise<OrganizationProps | null> {
        const safeId = parseOrNull(uuid, id);
        if (safeId === null) return null;
        const row = this.database
            .query(`SELECT ${SELECT_COLUMNS} FROM ${TABLE} WHERE id = ?`)
            .get(safeId) as Row | null;
        return row ? toProps(row) : null;
    }

    async update(organization: Organization): Promise<OrganizationProps> {
        const p = organization.toPrimitives();
        try {
            const row = this.database
                .query(
                    `UPDATE ${TABLE}
                     SET name = ?, slug = ?, description = ?, updated_at = ?
                     WHERE id = ?
                     RETURNING ${SELECT_COLUMNS}`,
                )
                .get(
                    p.name,
                    p.slug,
                    p.description,
                    p.updated_at,
                    p.id,
                ) as Row | null;
            if (!row) throw new AppError('NOT_FOUND', 'Organization not found');
            return toProps(row);
        } catch (error) {
            handleDbError(error);
        }
    }

    async delete(id: string): Promise<void> {
        const safeId = parseOrNull(uuid, id);
        if (safeId === null) return;
        // Projects and versions go with it: ON DELETE CASCADE in schema.sql.
        this.database.run(`DELETE FROM ${TABLE} WHERE id = ?`, [safeId]);
    }
}
