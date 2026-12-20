'use client';

import AddIcon from '@mui/icons-material/Add';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import MuiLink from '@mui/material/Link';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import { useCallback, useState } from 'react';
import { DetailSectionCard } from '@/shared/components/DetailSectionCard';
import { EmptyState, LoadingState } from '@/shared/components/ListState';
import { formatDateTime } from '@/shared/lib/format';
import { messages } from '@/shared/messages';
import { ROUTES } from '@/shared/routes';
import { useProjects } from '../hooks/useProjects';
import type { Project } from '../types';
import { DeleteProjectDialog } from './DeleteProjectDialog';
import { ProjectFormDialog } from './ProjectFormDialog';

const copy = messages.organizations.detail;

interface ProjectsSectionProps {
  organizationId: string;
}

export function ProjectsSection({ organizationId }: ProjectsSectionProps) {
  const { projects, loading, error, refetch } = useProjects(organizationId);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);

  const openCreate = useCallback(() => {
    setEditing(null);
    setFormOpen(true);
  }, []);
  const closeForm = useCallback(() => setFormOpen(false), []);
  const closeDelete = useCallback(() => setDeleting(null), []);
  const handleDeleted = useCallback(() => {
    setDeleting(null);
    refetch();
  }, [refetch]);

  return (
    <DetailSectionCard
      title={copy.projectsTitle}
      description={copy.projectsDescription}
      action={
        <Button variant='contained' startIcon={<AddIcon />} onClick={openCreate}>
          {copy.newProject}
        </Button>
      }
    >
      {error && <Alert severity='error'>{error}</Alert>}
      {loading ? (
        <LoadingState />
      ) : projects.length === 0 ? (
        <EmptyState text={messages.projects.empty} />
      ) : (
        <TableContainer>
          <Table size='small'>
            <TableHead>
              <TableRow>
                <TableCell>{messages.projects.formDialog.nameLabel}</TableCell>
                <TableCell>{messages.projects.formDialog.slugLabel}</TableCell>
                <TableCell>{messages.projects.formDialog.descriptionLabel}</TableCell>
                <TableCell>{messages.common.updated}</TableCell>
                <TableCell align='right'>{messages.common.actions}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {projects.map((project) => (
                <TableRow key={project.id} hover>
                  <TableCell>
                    <MuiLink
                      component={Link}
                      href={ROUTES.projectDetail(project.id)}
                      underline='hover'
                      sx={{ fontWeight: 600 }}
                    >
                      {project.name}
                    </MuiLink>
                  </TableCell>
                  <TableCell>
                    <Chip size='small' label={project.slug} />
                  </TableCell>
                  <TableCell>
                    <Typography variant='body2' color='text.secondary'>
                      {project.description ?? copy.noDescription}
                    </Typography>
                  </TableCell>
                  <TableCell>{formatDateTime(project.updated_at)}</TableCell>
                  <TableCell align='right'>
                    <Tooltip title={messages.common.edit}>
                      <IconButton
                        size='small'
                        onClick={() => {
                          setEditing(project);
                          setFormOpen(true);
                        }}
                      >
                        <EditOutlinedIcon fontSize='small' />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title={messages.common.delete}>
                      <IconButton size='small' onClick={() => setDeleting(project)}>
                        <DeleteOutlinedIcon fontSize='small' />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <ProjectFormDialog
        open={formOpen}
        organizationId={organizationId}
        project={editing}
        onClose={closeForm}
        onSaved={refetch}
      />
      <DeleteProjectDialog project={deleting} onClose={closeDelete} onDeleted={handleDeleted} />
    </DetailSectionCard>
  );
}
