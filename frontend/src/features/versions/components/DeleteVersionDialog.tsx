'use client';

import DialogContentText from '@mui/material/DialogContentText';
import { useEffect } from 'react';
import { ConfirmActionDialog } from '@/shared/components/ConfirmActionDialog';
import { messages } from '@/shared/messages';
import { useDeleteVersion } from '../hooks/useDeleteVersion';
import type { VersionSummary } from '../types';

const copy = messages.versions.deleteDialog;

interface DeleteVersionDialogProps {
  version: VersionSummary | null;
  onClose: () => void;
  onDeleted: () => void;
}

export function DeleteVersionDialog({ version, onClose, onDeleted }: DeleteVersionDialogProps) {
  const { remove, loading, error, clearError } = useDeleteVersion(onDeleted);
  useEffect(() => {
    if (version) clearError();
  }, [version, clearError]);

  return (
    <ConfirmActionDialog
      open={!!version}
      title={copy.title}
      description={
        <DialogContentText>
          {copy.body} <strong>{version?.label}</strong>. {copy.clonesNote}{' '}
          {messages.common.irreversible}
        </DialogContentText>
      }
      confirmLabel={messages.common.delete}
      confirmingLabel={messages.common.deleting}
      confirmColor='error'
      loading={loading}
      error={error}
      onClose={onClose}
      onConfirm={() => version && remove(version.id)}
    />
  );
}
