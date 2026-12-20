// Manual dependency injection: every service is a singleton created here in
// dependency order. Routers import from this file; nothing else news a
// service. Swapping an engine (sqlite -> mongo) is a one-line change per
// repository here.
import { InstallService } from '@/modules/install/application/install.service';
import { OrganizationService } from '@/modules/organizations/application/organization.service';
import { OrganizationRepositoryImplementation } from '@/modules/organizations/infrastructure/persistence/sqlite/organization.repository-implementation';
import { ProjectService } from '@/modules/projects/application/project.service';
import { ProjectRepositoryImplementation } from '@/modules/projects/infrastructure/persistence/sqlite/project.repository-implementation';
import { VersionService } from '@/modules/versions/application/version.service';
import { VersionRepositoryImplementation } from '@/modules/versions/infrastructure/persistence/sqlite/version.repository-implementation';

// ===== Install =====
export const installService = new InstallService();

// ===== Organizations =====
export const organizationRepository =
    new OrganizationRepositoryImplementation();
export const organizationService = new OrganizationService(
    organizationRepository,
);

// ===== Projects (needs organizations) =====
export const projectRepository = new ProjectRepositoryImplementation();
export const projectService = new ProjectService(
    projectRepository,
    organizationService,
);

// ===== Versions (needs projects and organizations) =====
export const versionRepository = new VersionRepositoryImplementation();
export const versionService = new VersionService(
    versionRepository,
    projectService,
    organizationService,
);
