import { AppError } from '@/shared/helpers/handleErrorApp';
import { Organization, type OrganizationProps } from '../domain/organization';
import type { OrganizationRepository } from '../domain/organization.repository';
import { createOrganizationSchema } from './dto/create-organization.dto';
import { updateOrganizationSchema } from './dto/update-organization.dto';

export class OrganizationService {
    constructor(private readonly repository: OrganizationRepository) {}

    list(): Promise<OrganizationProps[]> {
        return this.repository.getAll();
    }

    create(data: unknown): Promise<OrganizationProps> {
        const dto = createOrganizationSchema.parse(data);
        const organization = Organization.create(dto);
        return this.repository.create(organization);
    }

    async findById(id: string): Promise<OrganizationProps> {
        const props = await this.repository.findById(id);
        if (!props) throw new AppError('NOT_FOUND', 'Organization not found');
        return props;
    }

    async update(id: string, data: unknown): Promise<OrganizationProps> {
        const dto = updateOrganizationSchema.parse(data);
        const organization = Organization.fromPrimitives(
            await this.findById(id),
        );
        if (dto.name !== undefined) organization.changeName(dto.name);
        if (dto.slug !== undefined) organization.changeSlug(dto.slug);
        if (dto.description !== undefined) {
            organization.changeDescription(dto.description);
        }
        return this.repository.update(organization);
    }

    async delete(id: string): Promise<void> {
        await this.findById(id);
        await this.repository.delete(id);
    }
}
