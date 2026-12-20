'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { useCallback, useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { messages } from '@/shared/messages';
import { useCreateVersion } from '../hooks/useCreateVersion';
import type { Version } from '../types';

const copy = messages.versions.formDialog;
const validation = messages.versions.validation;

const createVersionFormSchema = z.object({
  label: z.string().trim().min(1, validation.labelRequired).max(255, validation.labelMax),
  notes: z.string().trim(),
});
type CreateVersionFormValues = z.infer<typeof createVersionFormSchema>;

const EMPTY: CreateVersionFormValues = { label: '', notes: '' };

interface VersionFormDialogProps {
  open: boolean;
  projectId: string;
  onClose: () => void;
  onCreated: (version: Version) => void;
}

// Only label and notes: the content is edited in the version page. The API
// seeds an empty map with the organization and project names.
export function VersionFormDialog({ open, projectId, onClose, onCreated }: VersionFormDialogProps) {
  const { control, handleSubmit, reset } = useForm<CreateVersionFormValues>({
    resolver: zodResolver(createVersionFormSchema),
    defaultValues: EMPTY,
  });

  const handleCreated = useCallback(
    (version: Version) => {
      onCreated(version);
      onClose();
    },
    [onCreated, onClose],
  );
  const { submit, loading, error, clearError } = useCreateVersion(projectId, handleCreated);

  useEffect(() => {
    if (open) {
      reset(EMPTY);
      clearError();
    }
  }, [open, reset, clearError]);

  const onSubmit = (values: CreateVersionFormValues) =>
    submit({ label: values.label, notes: values.notes || null });

  return (
    <Dialog open={open} onClose={loading ? undefined : onClose} fullWidth maxWidth='sm'>
      <Box component='form' onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle>{copy.createTitle}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {error && <Alert severity='error'>{error}</Alert>}
            <Controller
              name='label'
              control={control}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  label={copy.labelLabel}
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message ?? copy.labelHelper}
                  disabled={loading}
                  autoFocus
                  fullWidth
                />
              )}
            />
            <Controller
              name='notes'
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label={copy.notesLabel}
                  disabled={loading}
                  multiline
                  minRows={2}
                  fullWidth
                />
              )}
            />
            <DialogContentText>{copy.emptyHint}</DialogContentText>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={loading}>
            {messages.common.cancel}
          </Button>
          <Button type='submit' variant='contained' disabled={loading}>
            {loading ? messages.common.creating : messages.common.create}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
