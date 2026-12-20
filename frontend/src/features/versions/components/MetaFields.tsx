'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { Controller, type Control } from 'react-hook-form';
import { DetailSectionCard } from '@/shared/components/DetailSectionCard';
import { messages } from '@/shared/messages';
import type { VersionFormValues } from '../schemas/version-form.schema';

interface MetaFieldsProps {
  control: Control<VersionFormValues>;
  disabled: boolean;
}

const twoColumnsSx = {
  display: 'grid',
  gap: 2,
  gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
} as const;

export function MetaFields({ control, disabled }: MetaFieldsProps) {
  const copy = messages.versions.meta;
  const detail = messages.versions.detail;
  return (
    <Stack spacing={3}>
      <DetailSectionCard title={messages.versions.detail.tabs.meta}>
        <Box sx={twoColumnsSx}>
          <Controller
            name='label'
            control={control}
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                label={detail.labelLabel}
                error={!!fieldState.error}
                helperText={fieldState.error?.message}
                disabled={disabled}
                fullWidth
              />
            )}
          />
          <Controller
            name='notes'
            control={control}
            render={({ field }) => (
              <TextField {...field} label={detail.notesLabel} disabled={disabled} fullWidth />
            )}
          />
          <Controller
            name='meta.company'
            control={control}
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                label={copy.companyLabel}
                error={!!fieldState.error}
                helperText={fieldState.error?.message}
                disabled={disabled}
                fullWidth
              />
            )}
          />
          <Controller
            name='meta.title'
            control={control}
            render={({ field }) => (
              <TextField {...field} label={copy.titleLabel} disabled={disabled} fullWidth />
            )}
          />
          <Controller
            name='meta.assessedBy'
            control={control}
            render={({ field }) => (
              <TextField {...field} label={copy.assessedByLabel} disabled={disabled} fullWidth />
            )}
          />
          <Controller
            name='meta.date'
            control={control}
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                type='date'
                label={copy.dateLabel}
                error={!!fieldState.error}
                helperText={fieldState.error?.message ?? copy.dateHelper}
                disabled={disabled}
                slotProps={{ inputLabel: { shrink: true } }}
                fullWidth
              />
            )}
          />
          <Controller
            name='meta.version'
            control={control}
            render={({ field }) => (
              <TextField {...field} label={copy.versionLabel} disabled={disabled} fullWidth />
            )}
          />
        </Box>
        <Controller
          name='meta.notes'
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              label={copy.notesLabel}
              disabled={disabled}
              multiline
              minRows={3}
              fullWidth
            />
          )}
        />
      </DetailSectionCard>
    </Stack>
  );
}
