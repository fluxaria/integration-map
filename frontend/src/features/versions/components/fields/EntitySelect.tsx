'use client';

import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useMemo } from 'react';

export interface EntityOption {
  id: string;
  label: string;
  caption?: string;
  // The current value points at an id that no longer exists in the form.
  missing?: boolean;
}

interface EntitySelectProps {
  label: string;
  value: string;
  onChange: (id: string) => void;
  options: EntityOption[];
  error?: string;
  helperText?: string;
  disabled?: boolean;
}

/**
 * Picks a related row (owner, system) by id. A dangling reference is kept
 * visible as its own option flagged `missing`, so the user sees what the
 * validation complains about instead of an empty field.
 */
export function EntitySelect({
  label,
  value,
  onChange,
  options,
  error,
  helperText,
  disabled,
}: EntitySelectProps) {
  const allOptions = useMemo(() => {
    if (!value || options.some((o) => o.id === value)) return options;
    return [{ id: value, label: value, missing: true }, ...options];
  }, [options, value]);
  const selected = allOptions.find((o) => o.id === value) ?? null;

  return (
    <Autocomplete
      size='small'
      options={allOptions}
      value={selected}
      disabled={disabled}
      onChange={(_, next) => onChange(next?.id ?? '')}
      getOptionLabel={(option) => option.label}
      isOptionEqualToValue={(option, current) => option.id === current.id}
      renderOption={(props, option) => {
        const { key, ...rest } = props;
        return (
          <Box component='li' key={key} {...rest} sx={{ display: 'block !important' }}>
            <Typography variant='body2' color={option.missing ? 'error.main' : undefined}>
              {option.label}
            </Typography>
            {option.caption && (
              <Typography variant='caption' color='text.secondary'>
                {option.caption}
              </Typography>
            )}
          </Box>
        );
      }}
      renderInput={(params) => (
        <TextField {...params} label={label} error={!!error} helperText={error ?? helperText} />
      )}
    />
  );
}
