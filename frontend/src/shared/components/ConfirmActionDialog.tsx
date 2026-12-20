'use client';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import type { ReactNode } from 'react';
import { messages } from '@/shared/messages';

interface ConfirmActionDialogProps {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  confirmingLabel?: string;
  confirmColor?: 'error' | 'primary';
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => void;
}

// The caller owns the request: this only renders the question and the
// busy/error state it is given.
export function ConfirmActionDialog({
  open,
  title,
  description,
  confirmLabel,
  confirmingLabel,
  confirmColor = 'primary',
  loading,
  error,
  onClose,
  onConfirm,
}: ConfirmActionDialogProps) {
  return (
    <Dialog open={open} onClose={loading ? undefined : onClose} fullWidth maxWidth='xs'>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          {error && <Alert severity='error'>{error}</Alert>}
          {description}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={loading}>
          {messages.common.cancel}
        </Button>
        <Button variant='contained' color={confirmColor} disabled={loading} onClick={onConfirm}>
          {loading ? (confirmingLabel ?? confirmLabel) : confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
