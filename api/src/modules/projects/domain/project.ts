import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { nonEmptyString, slug, uuid } from '@/shared/helpers/validation';

export const projectZodSchema = z.object({
    id: uuid,
    id_organization: uuid,
    name: nonEmptyString.max(255),
    slug: slug,
    description: z.string().nullable(),
    created_at: z.iso.datetime(),
    updated_at: z.iso.datetime(),
});
export type ProjectProps = z.infer<typeof projectZodSchema>;

export const createProjectZodSchema = z.object({
    id_organization: uuid,
    name: nonEmptyString.max(255),
    slug: slug,
    description: z.string().nullable().optional(),
});
export type CreateProjectProps = z.input<typeof createProjectZodSchema>;

export class Project {
    private constructor(private readonly props: ProjectProps) {
        projectZodSchema.parse(props);
    }

    static create(data: CreateProjectProps): Project {
        const validated = createProjectZodSchema.parse(data);
        const now = new Date().toISOString();
        return new Project({
            id: uuidv4(),
            id_organization: validated.id_organization,
            name: validated.name,
            slug: validated.slug,
            description: validated.description ?? null,
            created_at: now,
            updated_at: now,
        });
    }

    static fromPrimitives(props: ProjectProps): Project {
        return new Project(props);
    }

    get id(): string {
        return this.props.id;
    }
    get idOrganization(): string {
        return this.props.id_organization;
    }
    get name(): string {
        return this.props.name;
    }
    get slug(): string {
        return this.props.slug;
    }
    get description(): string | null {
        return this.props.description;
    }

    changeName(name: string): void {
        this.props.name = nonEmptyString.max(255).parse(name);
        this.touch();
    }

    changeSlug(value: string): void {
        this.props.slug = slug.parse(value);
        this.touch();
    }

    changeDescription(description: string | null): void {
        this.props.description = description;
        this.touch();
    }

    private touch(): void {
        this.props.updated_at = new Date().toISOString();
    }

    toPrimitives(): ProjectProps {
        return { ...this.props };
    }
}
