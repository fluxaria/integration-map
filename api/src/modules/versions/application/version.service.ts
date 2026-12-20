import type { OrganizationService } from '@/modules/organizations/application/organization.service';
import type { ProjectService } from '@/modules/projects/application/project.service';
import { AppError } from '@/shared/helpers/handleErrorApp';
import { emptyArchitectureContent } from '../domain/architecture-content';
import {
    Version,
    type VersionProps,
    type VersionSummaryProps,
} from '../domain/version';
import type { VersionRepository } from '../domain/version.repository';
import { cloneVersionSchema } from './dto/clone-version.dto';
import { createVersionSchema } from './dto/create-version.dto';
import { updateVersionSchema } from './dto/update-version.dto';

export class VersionService {
    constructor(
        private readonly repository: VersionRepository,
        private readonly projectService: ProjectService,
        private readonly organizationService: OrganizationService,
    ) {}

    async listByProject(idProject: string): Promise<VersionSummaryProps[]> {
        await this.projectService.findById(idProject);
        return this.repository.getAllByProject(idProject);
    }

    async create(idProject: string, data: unknown): Promise<VersionProps> {
        const dto = createVersionSchema.parse(data);
        const project = await this.projectService.findById(idProject);
        let content = dto.content;
        if (content === undefined) {
            const organization = await this.organizationService.findById(
                project.id_organization,
            );
            content = emptyArchitectureContent({
                company: organization.name,
                title: project.name,
            });
        }
        const version = Version.create({
            id_project: idProject,
            label: dto.label,
            notes: dto.notes,
            content,
        });
        return this.repository.create(version);
    }

    async findById(id: string): Promise<VersionProps> {
        const props = await this.repository.findById(id);
        if (!props) throw new AppError('NOT_FOUND', 'Version not found');
        return props;
    }

    async update(id: string, data: unknown): Promise<VersionProps> {
        const dto = updateVersionSchema.parse(data);
        const version = Version.fromPrimitives(await this.findById(id));
        if (dto.label !== undefined) version.changeLabel(dto.label);
        if (dto.notes !== undefined) version.changeNotes(dto.notes);
        if (dto.content !== undefined) version.replaceContent(dto.content);
        return this.repository.update(version);
    }

    async delete(id: string): Promise<void> {
        await this.findById(id);
        await this.repository.delete(id);
    }

    async clone(id: string, data: unknown): Promise<VersionProps> {
        const dto = cloneVersionSchema.parse(data ?? {});
        const original = Version.fromPrimitives(await this.findById(id));
        if (dto.id_project !== undefined) {
            await this.projectService.findById(dto.id_project);
        }
        const copy = original.clone({
            label: dto.label,
            idProject: dto.id_project,
        });
        return this.repository.create(copy);
    }
}
