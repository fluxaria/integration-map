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
import { ProjectsSection } from '@/features/projects';
import { useBreadcrumbs } from '@/shared/components/Breadcrumbs';
import { LoadingState } from '@/shared/components/ListState';
import { messages } from '@/shared/messages';
import { ROUTES } from '@/shared/routes';
import { useOrganizationDetail } from '../hooks/useOrganizationDetail';
import type { Organization } from '../types';
import { DeleteOrganizationDialog } from './DeleteOrganizationDialog';
import { OrganizationFormDialog } from './OrganizationFormDialog';

interface OrganizationDetailViewProps {
  organizationId: string;
}

export function OrganizationDetailView({ organizationId }: OrganizationDetailViewProps) {
  const router = useRouter();
  const { organization, loading, error, setOrganization } = useOrganizationDetail(organizationId);

  useBreadcrumbs([
    { label: messages.app.breadcrumbs.organizations, href: ROUTES.organizations },
    { label: organization?.name ?? messages.app.loading },
  ]);

  const [editOpen, setEditOpen] = useState(false);
  const [deleting, setDeleting] = useState<Organization | null>(null);
  const closeEdit = useCallback(() => setEditOpen(false), []);
  const closeDelete = useCallback(() => setDeleting(null), []);
  const handleDeleted = useCallback(() => router.push(ROUTES.organizations), [router]);

  if (error) return <Alert severity='error'>{error}</Alert>;
  if (loading || !organization) return <LoadingState />;

  return (
    <Stack spacing={3}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2 }}>
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Typography variant='h4' component='h1'>
              {organization.name}
            </Typography>
            <Chip size='small' label={organization.slug} />
          </Box>
          <Typography variant='body2' color='text.secondary'>
            {organization.description ?? messages.organizations.detail.noDescription}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button startIcon={<EditOutlinedIcon />} onClick={() => setEditOpen(true)}>
            {messages.common.edit}
          </Button>
          <Button
            color='error'
            startIcon={<DeleteOutlinedIcon />}
            onClick={() => setDeleting(organization)}
          >
            {messages.common.delete}
          </Button>
        </Box>
      </Box>

      <ProjectsSection organizationId={organization.id} />

      <OrganizationFormDialog
        open={editOpen}
        organization={organization}
        onClose={closeEdit}
        onSaved={setOrganization}
      />
      <DeleteOrganizationDialog
        organization={deleting}
        onClose={closeDelete}
        onDeleted={handleDeleted}
      />
    </Stack>
  );
}
