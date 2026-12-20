import type { Database } from 'bun:sqlite';
import { db } from '@/config/infrastructure/sqlite.db';
import { handleDbError } from '@/shared/helpers/db';
import { AppError } from '@/shared/helpers/handleErrorApp';
import { parseOrNull, uuid } from '@/shared/helpers/validation';
import type { Project, ProjectProps } from '../../../domain/project';
import type { ProjectRepository } from '../../../domain/project.repository';

const TABLE = 'projects';
const SELECT_COLUMNS =
    'id, id_organization, name, slug, description, created_at, updated_at';

interface Row {
    id: string;
    id_organization: string;
    name: string;
    slug: string;
    description: string | null;
    created_at: string;
    updated_at: string;
}

function toProps(row: Row): ProjectProps {
    return {
        id: row.id,
        id_organization: row.id_organization,
        name: row.name,
        slug: row.slug,
        description: row.description,
        created_at: row.created_at,
        updated_at: row.updated_at,
    };
}

export class ProjectRepositoryImplementation implements ProjectRepository {
    constructor(private readonly database: Database = db) {}

    async create(project: Project): Promise<ProjectProps> {
        const p = project.toPrimitives();
        try {
            const row = this.database
                .query(
                    `INSERT INTO ${TABLE} (${SELECT_COLUMNS})
                     VALUES (?, ?, ?, ?, ?, ?, ?)
                     RETURNING ${SELECT_COLUMNS}`,
                )
                .get(
                    p.id,
                    p.id_organization,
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

    async getAllByOrganization(
        idOrganization: string,
    ): Promise<ProjectProps[]> {
        const safeId = parseOrNull(uuid, idOrganization);
        if (safeId === null) return [];
        const rows = this.database
            .query(
                `SELECT ${SELECT_COLUMNS} FROM ${TABLE}
                 WHERE id_organization = ?
                 ORDER BY created_at ASC`,
            )
            .all(safeId) as Row[];
        return rows.map(toProps);
    }

    async findById(id: string): Promise<ProjectProps | null> {
        const safeId = parseOrNull(uuid, id);
        if (safeId === null) return null;
        const row = this.database
            .query(`SELECT ${SELECT_COLUMNS} FROM ${TABLE} WHERE id = ?`)
            .get(safeId) as Row | null;
        return row ? toProps(row) : null;
    }

    async update(project: Project): Promise<ProjectProps> {
        const p = project.toPrimitives();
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
            if (!row) throw new AppError('NOT_FOUND', 'Project not found');
            return toProps(row);
        } catch (error) {
            handleDbError(error);
        }
    }

    async delete(id: string): Promise<void> {
        const safeId = parseOrNull(uuid, id);
        if (safeId === null) return;
        // Versions go with it: ON DELETE CASCADE in schema.sql.
        this.database.run(`DELETE FROM ${TABLE} WHERE id = ?`, [safeId]);
    }
}
