'use client';

import Autocomplete from '@mui/material/Autocomplete';
import Chip from '@mui/material/Chip';
import TextField from '@mui/material/TextField';
import { messages } from '@/shared/messages';

interface TagsInputProps {
  label: string;
  value: string[];
  onChange: (value: string[]) => void;
  helperText?: string;
  disabled?: boolean;
}

// Free-text chips: type, Enter adds, backspace or the chip's x removes.
export function TagsInput({ label, value, onChange, helperText, disabled }: TagsInputProps) {
  return (
    <Autocomplete
      multiple
      freeSolo
      size='small'
      options={[]}
      value={value}
      disabled={disabled}
      onChange={(_, next) => onChange(next.map((v) => String(v).trim()).filter(Boolean))}
      renderValue={(items, getItemProps) =>
        items.map((item, index) => {
          const { key, ...rest } = getItemProps({ index });
          return <Chip key={key} size='small' label={item} {...rest} />;
        })
      }
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          placeholder={messages.versions.tags.placeholder}
          helperText={helperText}
        />
      )}
    />
  );
}
