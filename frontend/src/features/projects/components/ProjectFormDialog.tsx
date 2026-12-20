'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { useCallback, useEffect, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { slugify } from '@/shared/lib/slug';
import { messages } from '@/shared/messages';
import { useCreateProject } from '../hooks/useCreateProject';
import { useUpdateProject } from '../hooks/useUpdateProject';
import {
  EMPTY_PROJECT_FORM,
  projectFormSchema,
  toProjectFormValues,
  type ProjectFormValues,
} from '../schemas/project.schema';
import type { Project } from '../types';

const copy = messages.projects.formDialog;

interface ProjectFormDialogProps {
  open: boolean;
  organizationId: string;
  // null = create, otherwise edit this one.
  project: Project | null;
  onClose: () => void;
  onSaved: (project: Project) => void;
}

export function ProjectFormDialog({
  open,
  organizationId,
  project,
  onClose,
  onSaved,
}: ProjectFormDialogProps) {
  const editing = project !== null;
  const { control, handleSubmit, reset, setValue } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: EMPTY_PROJECT_FORM,
  });

  const handleSaved = useCallback(
    (saved: Project) => {
      onSaved(saved);
      onClose();
    },
    [onSaved, onClose],
  );
  const create = useCreateProject(organizationId, handleSaved);
  const update = useUpdateProject(handleSaved);
  const loading = create.loading || update.loading;
  const error = create.error ?? update.error;
  const { clearError: clearCreateError } = create;
  const { clearError: clearUpdateError } = update;

  const [slugTouched, setSlugTouched] = useState(false);
  // Reset while rendering (not in an effect) when the dialog (re)opens:
  // editing keeps the chosen slug, creating lets it follow the name.
  const [lastOpen, setLastOpen] = useState(open);
  if (lastOpen !== open) {
    setLastOpen(open);
    setSlugTouched(project !== null);
  }

  useEffect(() => {
    if (!open) return;
    reset(project ? toProjectFormValues(project) : EMPTY_PROJECT_FORM);
    clearCreateError();
    clearUpdateError();
  }, [open, project, reset, clearCreateError, clearUpdateError]);

  const [name] = useWatch({ control, name: ['name'] });
  useEffect(() => {
    if (!slugTouched) setValue('slug', slugify(name ?? ''), { shouldValidate: false });
  }, [name, slugTouched, setValue]);

  const submit = (values: ProjectFormValues) =>
    editing ? update.submit(project.id, values) : create.submit(values);

  return (
    <Dialog open={open} onClose={loading ? undefined : onClose} fullWidth maxWidth='sm'>
      <Box component='form' onSubmit={handleSubmit(submit)} noValidate>
        <DialogTitle>{editing ? copy.editTitle : copy.createTitle}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {error && <Alert severity='error'>{error}</Alert>}
            <Controller
              name='name'
              control={control}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  label={copy.nameLabel}
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message}
                  disabled={loading}
                  autoFocus
                  fullWidth
                />
              )}
            />
            <Controller
              name='slug'
              control={control}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  onChange={(event) => {
                    setSlugTouched(true);
                    field.onChange(event);
                  }}
                  label={copy.slugLabel}
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message ?? copy.slugHelper}
                  disabled={loading}
                  fullWidth
                />
              )}
            />
            <Controller
              name='description'
              control={control}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  label={copy.descriptionLabel}
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message}
                  disabled={loading}
                  multiline
                  minRows={2}
                  fullWidth
                />
              )}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={loading}>
            {messages.common.cancel}
          </Button>
          <Button type='submit' variant='contained' disabled={loading}>
            {loading
              ? editing
                ? messages.common.saving
                : messages.common.creating
              : editing
                ? messages.common.save
                : messages.common.create}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
