'use client';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { useEffect, useState } from 'react';
import { messages } from '@/shared/messages';
import { useCloneVersion } from '../hooks/useCloneVersion';
import type { Version, VersionSummary } from '../types';

const copy = messages.versions.cloneDialog;

interface CloneVersionDialogProps {
  // null = closed.
  version: VersionSummary | null;
  onClose: () => void;
  onCloned: (version: Version) => void;
}

export function CloneVersionDialog({ version, onClose, onCloned }: CloneVersionDialogProps) {
  const { clone, loading, error, clearError } = useCloneVersion(onCloned);
  const [label, setLabel] = useState('');
  // A fresh label each time a different version is opened, reset during
  // render rather than in an effect.
  const [lastVersion, setLastVersion] = useState(version);
  if (lastVersion !== version) {
    setLastVersion(version);
    setLabel('');
  }

  useEffect(() => {
    if (version) clearError();
  }, [version, clearError]);

  const confirm = () => {
    if (!version) return;
    const trimmed = label.trim();
    // Omitted, never empty: the API then derives "<label> (copy)".
    void clone(version.id, trimmed ? { label: trimmed } : {});
  };

  return (
    <Dialog open={!!version} onClose={loading ? undefined : onClose} fullWidth maxWidth='xs'>
      <DialogTitle>{copy.title}</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          {error && <Alert severity='error'>{error}</Alert>}
          <DialogContentText>
            {copy.body} <strong>{version?.label}</strong>.
          </DialogContentText>
          <TextField
            label={copy.labelLabel}
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            helperText={copy.labelHelper}
            disabled={loading}
            autoFocus
            fullWidth
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={loading}>
          {messages.common.cancel}
        </Button>
        <Button variant='contained' disabled={loading} onClick={confirm}>
          {loading ? copy.cloning : copy.confirm}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
