import type { Version, VersionProps, VersionSummaryProps } from './version';

export interface VersionRepository {
    create(version: Version): Promise<VersionProps>;
    getAllByProject(idProject: string): Promise<VersionSummaryProps[]>;
    findById(id: string): Promise<VersionProps | null>;
    update(version: Version): Promise<VersionProps>;
    delete(id: string): Promise<void>;
}
