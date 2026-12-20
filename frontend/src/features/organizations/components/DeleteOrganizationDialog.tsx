'use client';

import DialogContentText from '@mui/material/DialogContentText';
import { useEffect } from 'react';
import { ConfirmActionDialog } from '@/shared/components/ConfirmActionDialog';
import { messages } from '@/shared/messages';
import { useDeleteOrganization } from '../hooks/useDeleteOrganization';
import type { Organization } from '../types';

const copy = messages.organizations.deleteDialog;

interface DeleteOrganizationDialogProps {
  // null = closed.
  organization: Organization | null;
  onClose: () => void;
  onDeleted: () => void;
}

export function DeleteOrganizationDialog({
  organization,
  onClose,
  onDeleted,
}: DeleteOrganizationDialogProps) {
  const { remove, loading, error, clearError } = useDeleteOrganization(onDeleted);
  useEffect(() => {
    if (organization) clearError();
  }, [organization, clearError]);

  return (
    <ConfirmActionDialog
      open={!!organization}
      title={copy.title}
      description={
        <DialogContentText>
          {copy.body} <strong>{organization?.name}</strong>. {copy.cascade}{' '}
          {messages.common.irreversible}
        </DialogContentText>
      }
      confirmLabel={messages.common.delete}
      confirmingLabel={messages.common.deleting}
      confirmColor='error'
      loading={loading}
      error={error}
      onClose={onClose}
      onConfirm={() => organization && remove(organization.id)}
    />
  );
}
