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
import { useCreateOrganization } from '../hooks/useCreateOrganization';
import { useUpdateOrganization } from '../hooks/useUpdateOrganization';
import {
  EMPTY_ORGANIZATION_FORM,
  organizationFormSchema,
  toOrganizationFormValues,
  type OrganizationFormValues,
} from '../schemas/organization.schema';
import type { Organization } from '../types';

const copy = messages.organizations.formDialog;

interface OrganizationFormDialogProps {
  open: boolean;
  // null = create, otherwise edit this one.
  organization: Organization | null;
  onClose: () => void;
  onSaved: (organization: Organization) => void;
}

export function OrganizationFormDialog({
  open,
  organization,
  onClose,
  onSaved,
}: OrganizationFormDialogProps) {
  const editing = organization !== null;
  const { control, handleSubmit, reset, setValue } = useForm<OrganizationFormValues>({
    resolver: zodResolver(organizationFormSchema),
    defaultValues: EMPTY_ORGANIZATION_FORM,
  });

  const handleSaved = useCallback(
    (saved: Organization) => {
      onSaved(saved);
      onClose();
    },
    [onSaved, onClose],
  );
  const create = useCreateOrganization(handleSaved);
  const update = useUpdateOrganization(handleSaved);
  const loading = create.loading || update.loading;
  const error = create.error ?? update.error;
  const { clearError: clearCreateError } = create;
  const { clearError: clearUpdateError } = update;

  // The slug follows the name until the user types in it; on edit the slug
  // is already chosen so it never auto-changes.
  const [slugTouched, setSlugTouched] = useState(false);
  // Reset while rendering (not in an effect) when the dialog (re)opens:
  // editing keeps the chosen slug, creating lets it follow the name.
  const [lastOpen, setLastOpen] = useState(open);
  if (lastOpen !== open) {
    setLastOpen(open);
    setSlugTouched(organization !== null);
  }

  useEffect(() => {
    if (!open) return;
    reset(organization ? toOrganizationFormValues(organization) : EMPTY_ORGANIZATION_FORM);
    clearCreateError();
    clearUpdateError();
  }, [open, organization, reset, clearCreateError, clearUpdateError]);

  const [name] = useWatch({ control, name: ['name'] });
  useEffect(() => {
    if (!slugTouched) setValue('slug', slugify(name ?? ''), { shouldValidate: false });
  }, [name, slugTouched, setValue]);

  const submit = (values: OrganizationFormValues) =>
    editing ? update.submit(organization.id, values) : create.submit(values);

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
