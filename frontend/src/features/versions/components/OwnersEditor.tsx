'use client';

import AddIcon from '@mui/icons-material/Add';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useEffect } from 'react';
import { DetailSectionCard } from '@/shared/components/DetailSectionCard';
import { EmptyState } from '@/shared/components/ListState';
import { slugify } from '@/shared/lib/slug';
import { createUid } from '@/shared/lib/uid';
import { messages } from '@/shared/messages';
import { useEditorRows } from '../hooks/useEditorRows';
import { countOwnerUsages, newOwnerRow } from '../lib/content-form';
import { rowHasError, type RowErrorsList } from '../lib/row-errors';
import type { OwnerRow, VersionFormValues } from '../schemas/version-form.schema';
import { EditorRow } from './EditorRow';
import { IdField } from './fields/IdField';

const copy = messages.versions.owners;

const gridSx = {
  display: 'grid',
  gap: 2,
  gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
} as const;

interface OwnersEditorProps {
  value: OwnerRow[];
  onChange: (rows: OwnerRow[]) => void;
  errors: RowErrorsList<OwnerRow>;
  usage: Pick<VersionFormValues, 'systems' | 'integrations'>;
  onIdRenamed: (oldId: string, newId: string) => void;
  disabled: boolean;
}

export function OwnersEditor({ value, onChange, errors, usage, onIdRenamed, disabled }: OwnersEditorProps) {
  const rows = useEditorRows();
  const { expand } = rows;

  // A failed submit opens every card that has something to fix.
  useEffect(() => {
    expand(value.filter((_, i) => rowHasError(errors?.[i])).map((row) => row.uid));
  }, [errors, value, expand]);

  const update = (index: number, patch: Partial<OwnerRow>) =>
    onChange(value.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const changeName = (index: number, name: string) => {
    const row = value[index];
    if (!row) return;
    const patch: Partial<OwnerRow> = { name };
    if (rows.isAutoId(row.uid)) {
      const id = slugify(name);
      if (id !== row.id) {
        patch.id = id;
        onIdRenamed(row.id, id);
      }
    }
    update(index, patch);
  };

  const changeId = (index: number, id: string, auto: boolean) => {
    const row = value[index];
    if (!row) return;
    rows.setAutoId(row.uid, auto);
    if (id !== row.id) onIdRenamed(row.id, id);
    update(index, { id });
  };

  const add = () => {
    const row = newOwnerRow();
    rows.setAutoId(row.uid, true);
    rows.expand([row.uid]);
    onChange([...value, row]);
  };

  const duplicate = (index: number) => {
    const row = value[index];
    if (!row) return;
    const copyRow: OwnerRow = {
      ...row,
      uid: createUid(),
      id: row.id ? `${row.id}-copy` : '',
      name: row.name ? `${row.name} (copy)` : '',
    };
    rows.expand([copyRow.uid]);
    onChange([...value.slice(0, index + 1), copyRow, ...value.slice(index + 1)]);
  };

  const remove = (index: number) => onChange(value.filter((_, i) => i !== index));

  return (
    <DetailSectionCard
      title={copy.title}
      description={copy.description}
      action={
        <Button variant='outlined' startIcon={<AddIcon />} onClick={add} disabled={disabled}>
          {copy.add}
        </Button>
      }
    >
      {value.length === 0 ? (
        <EmptyState text={copy.empty} />
      ) : (
        <Stack spacing={1.5}>
          {value.map((row, index) => {
            const rowErrors = errors?.[index];
            const usages = countOwnerUsages(row.id, usage);
            return (
              <EditorRow
                key={row.uid}
                title={row.name || copy.untitled}
                summary={
                  <>
                    {row.team && <Chip size='small' label={row.team} />}
                    {row.external && <Chip size='small' color='warning' label={copy.externalChip} />}
                    <Typography variant='caption' color='text.secondary' sx={{ ml: 0.5 }}>
                      {usages > 0 ? copy.usedBy(usages) : copy.unused}
                    </Typography>
                  </>
                }
                expanded={rows.isExpanded(row.uid)}
                hasError={rowHasError(rowErrors)}
                disabled={disabled}
                onToggle={() => rows.toggle(row.uid)}
                onDuplicate={() => duplicate(index)}
                onRemove={() => remove(index)}
              >
                <Stack spacing={2}>
                  <Box sx={gridSx}>
                    <TextField
                      size='small'
                      label={copy.nameLabel}
                      value={row.name}
                      onChange={(event) => changeName(index, event.target.value)}
                      error={!!rowErrors?.name}
                      helperText={rowErrors?.name?.message}
                      disabled={disabled}
                      fullWidth
                    />
                    <IdField
                      label={copy.idLabel}
                      value={row.id}
                      name={row.name}
                      auto={rows.isAutoId(row.uid)}
                      onChange={(id, auto) => changeId(index, id, auto)}
                      error={rowErrors?.id?.message}
                      disabled={disabled}
                    />
                    <TextField
                      size='small'
                      label={copy.teamLabel}
                      value={row.team}
                      onChange={(event) => update(index, { team: event.target.value })}
                      disabled={disabled}
                      fullWidth
                    />
                    <TextField
                      size='small'
                      label={copy.roleLabel}
                      value={row.role}
                      onChange={(event) => update(index, { role: event.target.value })}
                      disabled={disabled}
                      fullWidth
                    />
                    <TextField
                      size='small'
                      label={copy.emailLabel}
                      value={row.email}
                      onChange={(event) => update(index, { email: event.target.value })}
                      disabled={disabled}
                      fullWidth
                    />
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={row.external}
                          onChange={(event) => update(index, { external: event.target.checked })}
                          disabled={disabled}
                        />
                      }
                      label={copy.externalLabel}
                    />
                  </Box>
                  <TextField
                    size='small'
                    label={copy.notesLabel}
                    value={row.notes}
                    onChange={(event) => update(index, { notes: event.target.value })}
                    disabled={disabled}
                    multiline
                    minRows={2}
                    fullWidth
                  />
                </Stack>
              </EditorRow>
            );
          })}
        </Stack>
      )}
    </DetailSectionCard>
  );
}
