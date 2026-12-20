import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { nonEmptyString, slug, uuid } from '@/shared/helpers/validation';

// Full shape, mirror of the organizations table. Props travel as snake_case
// so the JSON the API returns is the row as-is.
export const organizationZodSchema = z.object({
    id: uuid,
    name: nonEmptyString.max(255),
    slug: slug,
    description: z.string().nullable(),
    created_at: z.iso.datetime(),
    updated_at: z.iso.datetime(),
});
export type OrganizationProps = z.infer<typeof organizationZodSchema>;

export const createOrganizationZodSchema = z.object({
    name: nonEmptyString.max(255),
    slug: slug,
    description: z.string().nullable().optional(),
});
export type CreateOrganizationProps = z.input<
    typeof createOrganizationZodSchema
>;

export class Organization {
    private constructor(private readonly props: OrganizationProps) {
        organizationZodSchema.parse(props);
    }

    static create(data: CreateOrganizationProps): Organization {
        const validated = createOrganizationZodSchema.parse(data);
        const now = new Date().toISOString();
        return new Organization({
            id: uuidv4(),
            name: validated.name,
            slug: validated.slug,
            description: validated.description ?? null,
            created_at: now,
            updated_at: now,
        });
    }

    static fromPrimitives(props: OrganizationProps): Organization {
        return new Organization(props);
    }

    get id(): string {
        return this.props.id;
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

    toPrimitives(): OrganizationProps {
        return { ...this.props };
    }
}
