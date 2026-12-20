'use client';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { messages } from '@/shared/messages';

interface DraftFooterProps {
  dirty: boolean;
  saving: boolean;
  invalid?: boolean;
  onDiscard: () => void;
}

// Sticky bar under a large form: the save button is the form's submit so
// the validation runs through react-hook-form, discard resets it.
export function DraftFooter({ dirty, saving, invalid = false, onDiscard }: DraftFooterProps) {
  const copy = messages.common;
  return (
    <Paper
      variant='outlined'
      sx={{
        position: 'sticky',
        bottom: 16,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        px: 2,
        py: 1.5,
        zIndex: 1,
      }}
    >
      <Typography
        variant='body2'
        color={invalid ? 'error.main' : dirty ? 'warning.main' : 'text.secondary'}
      >
        {invalid ? messages.versions.detail.fixErrors : dirty ? copy.unsavedChanges : copy.noChanges}
      </Typography>
      <Box sx={{ display: 'flex', gap: 1 }}>
        <Button onClick={onDiscard} disabled={!dirty || saving}>
          {copy.discard}
        </Button>
        <Button type='submit' variant='contained' disabled={!dirty || saving}>
          {saving ? copy.saving : copy.save}
        </Button>
      </Box>
    </Paper>
  );
}
