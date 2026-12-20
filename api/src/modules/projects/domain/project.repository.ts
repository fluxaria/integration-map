import type { Project, ProjectProps } from './project';

export interface ProjectRepository {
    create(project: Project): Promise<ProjectProps>;
    getAllByOrganization(idOrganization: string): Promise<ProjectProps[]>;
    findById(id: string): Promise<ProjectProps | null>;
    update(project: Project): Promise<ProjectProps>;
    delete(id: string): Promise<void>;
}
