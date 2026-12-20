'use client';

import AddIcon from '@mui/icons-material/Add';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useEffect, useMemo } from 'react';
import { DetailSectionCard } from '@/shared/components/DetailSectionCard';
import { EmptyState } from '@/shared/components/ListState';
import { slugify } from '@/shared/lib/slug';
import { createUid } from '@/shared/lib/uid';
import { messages } from '@/shared/messages';
import { useEditorRows } from '../hooks/useEditorRows';
import { countSystemIntegrations, newSystemRow } from '../lib/content-form';
import { rowHasError, type RowErrorsList } from '../lib/row-errors';
import type { IntegrationRow, OwnerRow, SystemRow } from '../schemas/version-form.schema';
import { CRITICALITIES, STATUSES, SYSTEM_TYPES } from '../types';
import { EditorRow } from './EditorRow';
import { EntitySelect, type EntityOption } from './fields/EntitySelect';
import { EnumSelect } from './fields/EnumSelect';
import { IdField } from './fields/IdField';
import { TagsInput } from './fields/TagsInput';

const copy = messages.versions.systems;
const enums = messages.versions.enums;

const gridSx = {
  display: 'grid',
  gap: 2,
  gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' },
} as const;

const criticalityColor = { high: 'error', medium: 'warning', low: 'default' } as const;

interface SystemsEditorProps {
  value: SystemRow[];
  onChange: (rows: SystemRow[]) => void;
  errors: RowErrorsList<SystemRow>;
  owners: OwnerRow[];
  integrations: IntegrationRow[];
  onIdRenamed: (oldId: string, newId: string) => void;
  disabled: boolean;
}

export function SystemsEditor({
  value,
  onChange,
  errors,
  owners,
  integrations,
  onIdRenamed,
  disabled,
}: SystemsEditorProps) {
  const rows = useEditorRows();
  const { expand } = rows;

  useEffect(() => {
    expand(value.filter((_, i) => rowHasError(errors?.[i])).map((row) => row.uid));
  }, [errors, value, expand]);

  const ownerOptions = useMemo<EntityOption[]>(
    () => owners.filter((o) => o.id).map((o) => ({ id: o.id, label: o.name || o.id, caption: o.team || undefined })),
    [owners],
  );
  // Domains already in use, so the same word is not typed five ways.
  const domains = useMemo(
    () => Array.from(new Set(value.map((s) => s.domain.trim()).filter(Boolean))),
    [value],
  );

  const update = (index: number, patch: Partial<SystemRow>) =>
    onChange(value.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const changeName = (index: number, name: string) => {
    const row = value[index];
    if (!row) return;
    const patch: Partial<SystemRow> = { name };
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
    const row = newSystemRow();
    rows.setAutoId(row.uid, true);
    rows.expand([row.uid]);
    onChange([...value, row]);
  };

  const duplicate = (index: number) => {
    const row = value[index];
    if (!row) return;
    const copyRow: SystemRow = {
      ...row,
      uid: createUid(),
      id: row.id ? `${row.id}-copy` : '',
      name: row.name ? `${row.name} (copy)` : '',
      tags: [...row.tags],
      issues: [...row.issues],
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
            const count = countSystemIntegrations(row.id, integrations);
            return (
              <EditorRow
                key={row.uid}
                title={row.name || copy.untitled}
                summary={
                  <>
                    <Chip
                      size='small'
                      color={row.type === 'middleware' ? 'secondary' : 'default'}
                      label={enums.systemType[row.type]}
                    />
                    {row.domain && <Chip size='small' variant='outlined' label={row.domain} />}
                    {row.criticality && (
                      <Chip
                        size='small'
                        color={criticalityColor[row.criticality]}
                        label={enums.criticality[row.criticality]}
                      />
                    )}
                    {row.status && row.status !== 'active' && (
                      <Chip size='small' variant='outlined' label={enums.status[row.status]} />
                    )}
                    <Typography variant='caption' color='text.secondary' sx={{ ml: 0.5 }}>
                      {copy.integrationsCount(count)}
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
                      label={copy.vendorLabel}
                      value={row.vendor}
                      onChange={(event) => update(index, { vendor: event.target.value })}
                      disabled={disabled}
                      fullWidth
                    />
                    <Autocomplete
                      freeSolo
                      size='small'
                      options={domains}
                      inputValue={row.domain}
                      onInputChange={(_, domain) => update(index, { domain })}
                      disabled={disabled}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          label={copy.domainLabel}
                          error={!!rowErrors?.domain}
                          helperText={rowErrors?.domain?.message ?? copy.domainHelper}
                        />
                      )}
                    />
                    <EnumSelect
                      label={copy.typeLabel}
                      value={row.type}
                      onChange={(type) => type && update(index, { type })}
                      options={SYSTEM_TYPES}
                      labels={enums.systemType}
                      error={rowErrors?.type?.message}
                      disabled={disabled}
                    />
                    <EntitySelect
                      label={copy.ownerLabel}
                      value={row.owner}
                      onChange={(owner) => update(index, { owner })}
                      options={ownerOptions}
                      error={rowErrors?.owner?.message}
                      disabled={disabled}
                    />
                    <EnumSelect
                      label={copy.criticalityLabel}
                      value={row.criticality}
                      onChange={(criticality) => update(index, { criticality })}
                      options={CRITICALITIES}
                      labels={enums.criticality}
                      allowEmpty
                      disabled={disabled}
                    />
                    <EnumSelect
                      label={copy.statusLabel}
                      value={row.status}
                      onChange={(status) => update(index, { status })}
                      options={STATUSES}
                      labels={enums.status}
                      allowEmpty
                      disabled={disabled}
                    />
                    <TextField
                      size='small'
                      label={copy.usersLabel}
                      value={row.users}
                      onChange={(event) => update(index, { users: event.target.value })}
                      error={!!rowErrors?.users}
                      helperText={rowErrors?.users?.message}
                      disabled={disabled}
                      slotProps={{ htmlInput: { inputMode: 'numeric' } }}
                      fullWidth
                    />
                    <TextField
                      size='small'
                      label={copy.hostingLabel}
                      value={row.hosting}
                      onChange={(event) => update(index, { hosting: event.target.value })}
                      disabled={disabled}
                      fullWidth
                    />
                    <TextField
                      size='small'
                      label={copy.urlLabel}
                      value={row.url}
                      onChange={(event) => update(index, { url: event.target.value })}
                      disabled={disabled}
                      fullWidth
                    />
                    <TagsInput
                      label={copy.tagsLabel}
                      value={row.tags}
                      onChange={(tags) => update(index, { tags })}
                      disabled={disabled}
                    />
                  </Box>
                  <TagsInput
                    label={copy.issuesLabel}
                    value={row.issues}
                    onChange={(issues) => update(index, { issues })}
                    helperText={copy.issuesHelper}
                    disabled={disabled}
                  />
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
