'use client';

import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import { useOrganizationDetail } from '@/features/organizations/hooks/useOrganizationDetail';
import { VersionsSection } from '@/features/versions';
import { useBreadcrumbs } from '@/shared/components/Breadcrumbs';
import { LoadingState } from '@/shared/components/ListState';
import { messages } from '@/shared/messages';
import { ROUTES } from '@/shared/routes';
import { useProjectDetail } from '../hooks/useProjectDetail';
import type { Project } from '../types';
import { DeleteProjectDialog } from './DeleteProjectDialog';
import { ProjectFormDialog } from './ProjectFormDialog';

interface ProjectDetailViewProps {
  projectId: string;
}

export function ProjectDetailView({ projectId }: ProjectDetailViewProps) {
  const router = useRouter();
  const { project, loading, error, setProject } = useProjectDetail(projectId);
  const { organization } = useOrganizationDetail(project?.id_organization ?? null);

  useBreadcrumbs([
    { label: messages.app.breadcrumbs.organizations, href: ROUTES.organizations },
    {
      label: organization?.name ?? messages.app.loading,
      href: project ? ROUTES.organizationDetail(project.id_organization) : undefined,
    },
    { label: project?.name ?? messages.app.loading },
  ]);

  const [editOpen, setEditOpen] = useState(false);
  const [deleting, setDeleting] = useState<Project | null>(null);
  const closeEdit = useCallback(() => setEditOpen(false), []);
  const closeDelete = useCallback(() => setDeleting(null), []);
  const handleDeleted = useCallback(() => {
    if (project) router.push(ROUTES.organizationDetail(project.id_organization));
  }, [router, project]);

  if (error) return <Alert severity='error'>{error}</Alert>;
  if (loading || !project) return <LoadingState />;

  return (
    <Stack spacing={3}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2 }}>
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Typography variant='h4' component='h1'>
              {project.name}
            </Typography>
            <Chip size='small' label={project.slug} />
          </Box>
          <Typography variant='body2' color='text.secondary'>
            {project.description ?? messages.projects.detail.noDescription}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button startIcon={<EditOutlinedIcon />} onClick={() => setEditOpen(true)}>
            {messages.common.edit}
          </Button>
          <Button color='error' startIcon={<DeleteOutlinedIcon />} onClick={() => setDeleting(project)}>
            {messages.common.delete}
          </Button>
        </Box>
      </Box>

      <VersionsSection projectId={project.id} />

      <ProjectFormDialog
        open={editOpen}
        organizationId={project.id_organization}
        project={project}
        onClose={closeEdit}
        onSaved={setProject}
      />
      <DeleteProjectDialog project={deleting} onClose={closeDelete} onDeleted={handleDeleted} />
    </Stack>
  );
}
