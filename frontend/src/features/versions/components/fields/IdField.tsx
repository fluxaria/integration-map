'use client';

import AutoFixHighOutlinedIcon from '@mui/icons-material/AutoFixHighOutlined';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import { slugify } from '@/shared/lib/slug';
import { messages } from '@/shared/messages';

interface IdFieldProps {
  label: string;
  value: string;
  name: string;
  auto: boolean;
  onChange: (id: string, auto: boolean) => void;
  error?: string;
  disabled?: boolean;
}

/**
 * The kebab-case id other rows reference. While `auto` is on it follows the
 * name; typing in it takes over, and the wand hands control back to the
 * name again.
 */
export function IdField({ label, value, name, auto, onChange, error, disabled }: IdFieldProps) {
  const copy = messages.versions.row;
  return (
    <TextField
      size='small'
      label={label}
      value={value}
      onChange={(event) => onChange(event.target.value, false)}
      error={!!error}
      helperText={error ?? (auto ? copy.idLocked : undefined)}
      disabled={disabled}
      fullWidth
      slotProps={{
        input: {
          endAdornment: (
            <InputAdornment position='end'>
              <Tooltip title={copy.idFromName}>
                <span>
                  <IconButton
                    size='small'
                    edge='end'
                    disabled={disabled || auto}
                    onClick={() => onChange(slugify(name), true)}
                  >
                    <AutoFixHighOutlinedIcon fontSize='small' />
                  </IconButton>
                </span>
              </Tooltip>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}
