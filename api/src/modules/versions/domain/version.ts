import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { nonEmptyString, uuid } from '@/shared/helpers/validation';
import {
    architectureContentSchema,
    type ArchitectureContent,
} from './architecture-content';

export const versionZodSchema = z.object({
    id: uuid,
    id_project: uuid,
    id_cloned_from: uuid.nullable(),
    label: nonEmptyString.max(255),
    notes: z.string().nullable(),
    content: architectureContentSchema,
    created_at: z.iso.datetime(),
    updated_at: z.iso.datetime(),
});
export type VersionProps = z.infer<typeof versionZodSchema>;

// Listings carry everything but the content: the map can be tens of kb per
// row and the list view never needs it.
export type VersionSummaryProps = Omit<VersionProps, 'content'>;

export const createVersionZodSchema = z.object({
    id_project: uuid,
    id_cloned_from: uuid.nullable().optional(),
    label: nonEmptyString.max(255),
    notes: z.string().nullable().optional(),
    content: architectureContentSchema,
});
export type CreateVersionProps = z.input<typeof createVersionZodSchema>;

export class Version {
    private constructor(private readonly props: VersionProps) {
        versionZodSchema.parse(props);
    }

    static create(data: CreateVersionProps): Version {
        const validated = createVersionZodSchema.parse(data);
        const now = new Date().toISOString();
        return new Version({
            id: uuidv4(),
            id_project: validated.id_project,
            id_cloned_from: validated.id_cloned_from ?? null,
            label: validated.label,
            notes: validated.notes ?? null,
            content: validated.content,
            created_at: now,
            updated_at: now,
        });
    }

    static fromPrimitives(props: VersionProps): Version {
        return new Version(props);
    }

    /**
     * A clone is a new version with its own id and timestamps, the same
     * notes and content, and a pointer back to the original. It can land in
     * another project; the content is self-contained so nothing else moves.
     */
    clone(options: { label?: string; idProject?: string }): Version {
        return Version.create({
            id_project: options.idProject ?? this.props.id_project,
            id_cloned_from: this.props.id,
            label: options.label ?? `${this.props.label} (copy)`,
            notes: this.props.notes,
            content: structuredClone(this.props.content),
        });
    }

    get id(): string {
        return this.props.id;
    }
    get idProject(): string {
        return this.props.id_project;
    }
    get idClonedFrom(): string | null {
        return this.props.id_cloned_from;
    }
    get label(): string {
        return this.props.label;
    }
    get notes(): string | null {
        return this.props.notes;
    }
    get content(): ArchitectureContent {
        return this.props.content;
    }

    changeLabel(label: string): void {
        this.props.label = nonEmptyString.max(255).parse(label);
        this.touch();
    }

    changeNotes(notes: string | null): void {
        this.props.notes = notes;
        this.touch();
    }

    // Whole-document replace on purpose: the frontend owns the editing
    // model and sends the complete map back; partial patches of a graph
    // would need merge rules nobody has asked for.
    replaceContent(content: ArchitectureContent): void {
        this.props.content = architectureContentSchema.parse(content);
        this.touch();
    }

    private touch(): void {
        this.props.updated_at = new Date().toISOString();
    }

    toPrimitives(): VersionProps {
        return { ...this.props };
    }
}
