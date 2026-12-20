'use client';

import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { messages } from '@/shared/messages';

interface EnumSelectProps<T extends string> {
  label: string;
  value: T | '';
  onChange: (value: T | '') => void;
  options: readonly T[];
  labels: Record<T, string>;
  // Optional enums show a "None" entry that maps to ''.
  allowEmpty?: boolean;
  emptyLabel?: string;
  error?: string;
  helperText?: string;
  disabled?: boolean;
}

export function EnumSelect<T extends string>({
  label,
  value,
  onChange,
  options,
  labels,
  allowEmpty = false,
  emptyLabel = messages.common.none,
  error,
  helperText,
  disabled,
}: EnumSelectProps<T>) {
  return (
    <TextField
      select
      size='small'
      label={label}
      value={value}
      onChange={(event) => onChange(event.target.value as T | '')}
      error={!!error}
      helperText={error ?? helperText}
      disabled={disabled}
      fullWidth
    >
      {allowEmpty && (
        <MenuItem value=''>
          <em>{emptyLabel}</em>
        </MenuItem>
      )}
      {options.map((option) => (
        <MenuItem key={option} value={option}>
          {labels[option]}
        </MenuItem>
      ))}
    </TextField>
  );
}
