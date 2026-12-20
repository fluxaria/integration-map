import type { OrganizationService } from '@/modules/organizations/application/organization.service';
import { AppError } from '@/shared/helpers/handleErrorApp';
import { Project, type ProjectProps } from '../domain/project';
import type { ProjectRepository } from '../domain/project.repository';
import { createProjectSchema } from './dto/create-project.dto';
import { updateProjectSchema } from './dto/update-project.dto';

export class ProjectService {
    // The organization service is injected directly rather than through a
    // port: the only need is "does it exist", not worth an abstraction yet.
    constructor(
        private readonly repository: ProjectRepository,
        private readonly organizationService: OrganizationService,
    ) {}

    async listByOrganization(idOrganization: string): Promise<ProjectProps[]> {
        // 404 on a missing organization instead of an empty list, so the
        // client can tell "no projects yet" from "wrong id".
        await this.organizationService.findById(idOrganization);
        return this.repository.getAllByOrganization(idOrganization);
    }

    async create(idOrganization: string, data: unknown): Promise<ProjectProps> {
        const dto = createProjectSchema.parse(data);
        await this.organizationService.findById(idOrganization);
        const project = Project.create({
            id_organization: idOrganization,
            ...dto,
        });
        return this.repository.create(project);
    }

    async findById(id: string): Promise<ProjectProps> {
        const props = await this.repository.findById(id);
        if (!props) throw new AppError('NOT_FOUND', 'Project not found');
        return props;
    }

    async update(id: string, data: unknown): Promise<ProjectProps> {
        const dto = updateProjectSchema.parse(data);
        const project = Project.fromPrimitives(await this.findById(id));
        if (dto.name !== undefined) project.changeName(dto.name);
        if (dto.slug !== undefined) project.changeSlug(dto.slug);
        if (dto.description !== undefined) {
            project.changeDescription(dto.description);
        }
        return this.repository.update(project);
    }

    async delete(id: string): Promise<void> {
        await this.findById(id);
        await this.repository.delete(id);
    }
}
