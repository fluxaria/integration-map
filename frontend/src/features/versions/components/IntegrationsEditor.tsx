'use client';

import AddIcon from '@mui/icons-material/Add';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import Alert from '@mui/material/Alert';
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
import { newIntegrationRow } from '../lib/content-form';
import { rowHasError, type RowErrorsList } from '../lib/row-errors';
import {
  TRI_STATE,
  type IntegrationRow,
  type OwnerRow,
  type SystemRow,
} from '../schemas/version-form.schema';
import { CRITICALITIES, DIRECTIONS, FREQUENCIES, PATTERNS, STATUSES } from '../types';
import { EditorRow } from './EditorRow';
import { EntitySelect, type EntityOption } from './fields/EntitySelect';
import { EnumSelect } from './fields/EnumSelect';
import { IdField } from './fields/IdField';
import { TagsInput } from './fields/TagsInput';

const copy = messages.versions.integrations;
const enums = messages.versions.enums;

const gridSx = {
  display: 'grid',
  gap: 2,
  gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' },
} as const;

const triStateLabels = {
  '': messages.common.unknown,
  yes: messages.common.yes,
  no: messages.common.no,
} as const;

interface IntegrationsEditorProps {
  value: IntegrationRow[];
  onChange: (rows: IntegrationRow[]) => void;
  errors: RowErrorsList<IntegrationRow>;
  systems: SystemRow[];
  owners: OwnerRow[];
  disabled: boolean;
}

export function IntegrationsEditor({
  value,
  onChange,
  errors,
  systems,
  owners,
  disabled,
}: IntegrationsEditorProps) {
  const rows = useEditorRows();
  const { expand } = rows;

  useEffect(() => {
    expand(value.filter((_, i) => rowHasError(errors?.[i])).map((row) => row.uid));
  }, [errors, value, expand]);

  const systemOptions = useMemo<EntityOption[]>(
    () =>
      systems
        .filter((s) => s.id)
        .map((s) => ({ id: s.id, label: s.name || s.id, caption: `${s.domain} · ${enums.systemType[s.type]}` })),
    [systems],
  );
  const middlewareOptions = useMemo(
    () => systems.filter((s) => s.id && s.type === 'middleware').map((s) => ({ id: s.id, label: s.name || s.id })),
    [systems],
  );
  const ownerOptions = useMemo<EntityOption[]>(
    () => owners.filter((o) => o.id).map((o) => ({ id: o.id, label: o.name || o.id, caption: o.team || undefined })),
    [owners],
  );
  const systemName = (id: string) => systems.find((s) => s.id === id)?.name || id;

  const update = (index: number, patch: Partial<IntegrationRow>) =>
    onChange(value.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  // The id follows "from-to" (or the name once typed) until the user takes
  // over, so a map of forty integrations does not need forty ids typed.
  const autoIdFor = (row: IntegrationRow): string =>
    row.name ? slugify(row.name) : row.from && row.to ? `${row.from}-${row.to}` : '';

  const updateWithAutoId = (index: number, patch: Partial<IntegrationRow>) => {
    const row = value[index];
    if (!row) return;
    const next = { ...row, ...patch };
    if (rows.isAutoId(row.uid)) next.id = autoIdFor(next);
    onChange(value.map((r, i) => (i === index ? next : r)));
  };

  const changeId = (index: number, id: string, auto: boolean) => {
    const row = value[index];
    if (!row) return;
    rows.setAutoId(row.uid, auto);
    update(index, { id: auto ? autoIdFor(row) : id });
  };

  const add = () => {
    const row = newIntegrationRow();
    rows.setAutoId(row.uid, true);
    rows.expand([row.uid]);
    onChange([...value, row]);
  };

  const duplicate = (index: number) => {
    const row = value[index];
    if (!row) return;
    const copyRow: IntegrationRow = {
      ...row,
      uid: createUid(),
      id: row.id ? `${row.id}-copy` : '',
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
        <Button
          variant='outlined'
          startIcon={<AddIcon />}
          onClick={add}
          disabled={disabled || systemOptions.length < 2}
        >
          {copy.add}
        </Button>
      }
    >
      {systemOptions.length < 2 && <Alert severity='info'>{copy.needsSystems}</Alert>}
      {value.length === 0 ? (
        <EmptyState text={copy.empty} />
      ) : (
        <Stack spacing={1.5}>
          {value.map((row, index) => {
            const rowErrors = errors?.[index];
            return (
              <EditorRow
                key={row.uid}
                title={row.name || copy.untitled}
                summary={
                  <>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Typography variant='body2'>{systemName(row.from) || '?'}</Typography>
                      {row.direction === 'bidirectional' ? (
                        <SwapHorizIcon fontSize='inherit' color='action' />
                      ) : (
                        <ArrowForwardIcon fontSize='inherit' color='action' />
                      )}
                      <Typography variant='body2'>{systemName(row.to) || '?'}</Typography>
                    </Box>
                    {row.via ? (
                      <Chip size='small' color='secondary' variant='outlined' label={systemName(row.via)} />
                    ) : (
                      <Chip size='small' color='warning' variant='outlined' label={copy.p2pChip} />
                    )}
                    <Chip size='small' label={enums.pattern[row.pattern]} />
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
                    <EntitySelect
                      label={copy.fromLabel}
                      value={row.from}
                      onChange={(from) => updateWithAutoId(index, { from })}
                      options={systemOptions}
                      error={rowErrors?.from?.message}
                      disabled={disabled}
                    />
                    <EntitySelect
                      label={copy.toLabel}
                      value={row.to}
                      onChange={(to) => updateWithAutoId(index, { to })}
                      options={systemOptions}
                      error={rowErrors?.to?.message}
                      disabled={disabled}
                    />
                    <EntitySelect
                      label={copy.viaLabel}
                      value={row.via}
                      onChange={(via) => update(index, { via })}
                      options={middlewareOptions}
                      error={rowErrors?.via?.message}
                      helperText={copy.viaHelper}
                      disabled={disabled}
                    />
                    <TextField
                      size='small'
                      label={copy.nameLabel}
                      value={row.name}
                      onChange={(event) => updateWithAutoId(index, { name: event.target.value })}
                      helperText={copy.nameHelper}
                      disabled={disabled}
                      fullWidth
                    />
                    <IdField
                      label={copy.idLabel}
                      value={row.id}
                      name={row.name || `${row.from} ${row.to}`}
                      auto={rows.isAutoId(row.uid)}
                      onChange={(id, auto) => changeId(index, id, auto)}
                      error={rowErrors?.id?.message}
                      disabled={disabled}
                    />
                    <EnumSelect
                      label={copy.patternLabel}
                      value={row.pattern}
                      onChange={(pattern) => pattern && update(index, { pattern })}
                      options={PATTERNS}
                      labels={enums.pattern}
                      error={rowErrors?.pattern?.message}
                      disabled={disabled}
                    />
                    <EnumSelect
                      label={copy.directionLabel}
                      value={row.direction}
                      onChange={(direction) => update(index, { direction })}
                      options={DIRECTIONS}
                      labels={enums.direction}
                      allowEmpty
                      emptyLabel={enums.direction['one-way']}
                      disabled={disabled}
                    />
                    <TextField
                      size='small'
                      label={copy.technologyLabel}
                      value={row.technology}
                      onChange={(event) => update(index, { technology: event.target.value })}
                      helperText={copy.technologyHelper}
                      disabled={disabled}
                      fullWidth
                    />
                    <EnumSelect
                      label={copy.frequencyLabel}
                      value={row.frequency}
                      onChange={(frequency) => update(index, { frequency })}
                      options={FREQUENCIES}
                      labels={enums.frequency}
                      allowEmpty
                      disabled={disabled}
                    />
                    <TextField
                      size='small'
                      label={copy.payloadLabel}
                      value={row.payload}
                      onChange={(event) => update(index, { payload: event.target.value })}
                      helperText={copy.payloadHelper}
                      disabled={disabled}
                      fullWidth
                    />
                    <TextField
                      size='small'
                      label={copy.volumeLabel}
                      value={row.volume}
                      onChange={(event) => update(index, { volume: event.target.value })}
                      disabled={disabled}
                      fullWidth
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
                    <EnumSelect
                      label={copy.monitoredLabel}
                      value={row.monitored}
                      onChange={(monitored) => update(index, { monitored: monitored || '' })}
                      options={TRI_STATE}
                      labels={triStateLabels}
                      disabled={disabled}
                    />
                    <EnumSelect
                      label={copy.documentedLabel}
                      value={row.documented}
                      onChange={(documented) => update(index, { documented: documented || '' })}
                      options={TRI_STATE}
                      labels={triStateLabels}
                      disabled={disabled}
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
