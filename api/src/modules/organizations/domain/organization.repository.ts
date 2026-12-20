import type { Organization, OrganizationProps } from './organization';

export interface OrganizationRepository {
    create(organization: Organization): Promise<OrganizationProps>;
    getAll(): Promise<OrganizationProps[]>;
    findById(id: string): Promise<OrganizationProps | null>;
    update(organization: Organization): Promise<OrganizationProps>;
    delete(id: string): Promise<void>;
}
