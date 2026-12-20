'use client';

import AddIcon from '@mui/icons-material/Add';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useCallback, useState } from 'react';
import { useBreadcrumbs } from '@/shared/components/Breadcrumbs';
import { EmptyState, LoadingState } from '@/shared/components/ListState';
import { messages } from '@/shared/messages';
import { ROUTES } from '@/shared/routes';
import { useOrganizations } from '../hooks/useOrganizations';
import type { Organization } from '../types';
import { DeleteOrganizationDialog } from './DeleteOrganizationDialog';
import { OrganizationCard } from './OrganizationCard';
import { OrganizationFormDialog } from './OrganizationFormDialog';

const copy = messages.organizations;

const gridSx = {
  display: 'grid',
  gap: 2,
  gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
} as const;

export function OrganizationsView() {
  useBreadcrumbs([{ label: messages.app.breadcrumbs.organizations, href: ROUTES.organizations }]);
  const { organizations, loading, error, refetch } = useOrganizations();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Organization | null>(null);
  const [deleting, setDeleting] = useState<Organization | null>(null);

  const openCreate = useCallback(() => {
    setEditing(null);
    setFormOpen(true);
  }, []);
  const openEdit = useCallback((organization: Organization) => {
    setEditing(organization);
    setFormOpen(true);
  }, []);
  const closeForm = useCallback(() => setFormOpen(false), []);
  const closeDelete = useCallback(() => setDeleting(null), []);
  const handleDeleted = useCallback(() => {
    setDeleting(null);
    refetch();
  }, [refetch]);

  return (
    <Stack spacing={3}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2 }}>
        <Box>
          <Typography variant='h4' component='h1'>
            {copy.title}
          </Typography>
          <Typography variant='body2' color='text.secondary'>
            {copy.subtitle}
          </Typography>
        </Box>
        <Button variant='contained' startIcon={<AddIcon />} onClick={openCreate}>
          {copy.newButton}
        </Button>
      </Box>

      {error && <Alert severity='error'>{error}</Alert>}

      {loading ? (
        <LoadingState />
      ) : organizations.length === 0 ? (
        <EmptyState text={copy.empty} />
      ) : (
        <Box sx={gridSx}>
          {organizations.map((organization) => (
            <OrganizationCard
              key={organization.id}
              organization={organization}
              onEdit={openEdit}
              onDelete={setDeleting}
            />
          ))}
        </Box>
      )}

      <OrganizationFormDialog
        open={formOpen}
        organization={editing}
        onClose={closeForm}
        onSaved={refetch}
      />
      <DeleteOrganizationDialog
        organization={deleting}
        onClose={closeDelete}
        onDeleted={handleDeleted}
      />
    </Stack>
  );
}
