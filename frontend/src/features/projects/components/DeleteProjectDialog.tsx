'use client';

import DialogContentText from '@mui/material/DialogContentText';
import { useEffect } from 'react';
import { ConfirmActionDialog } from '@/shared/components/ConfirmActionDialog';
import { messages } from '@/shared/messages';
import { useDeleteProject } from '../hooks/useDeleteProject';
import type { Project } from '../types';

const copy = messages.projects.deleteDialog;

interface DeleteProjectDialogProps {
  project: Project | null;
  onClose: () => void;
  onDeleted: () => void;
}

export function DeleteProjectDialog({ project, onClose, onDeleted }: DeleteProjectDialogProps) {
  const { remove, loading, error, clearError } = useDeleteProject(onDeleted);
  useEffect(() => {
    if (project) clearError();
  }, [project, clearError]);

  return (
    <ConfirmActionDialog
      open={!!project}
      title={copy.title}
      description={
        <DialogContentText>
          {copy.body} <strong>{project?.name}</strong>. {copy.cascade}{' '}
          {messages.common.irreversible}
        </DialogContentText>
      }
      confirmLabel={messages.common.delete}
      confirmingLabel={messages.common.deleting}
      confirmColor='error'
      loading={loading}
      error={error}
      onClose={onClose}
      onConfirm={() => project && remove(project.id)}
    />
  );
}
