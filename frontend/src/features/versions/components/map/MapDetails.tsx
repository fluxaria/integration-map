'use client';

import CloseIcon from '@mui/icons-material/Close';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import { messages } from '@/shared/messages';
import {
  integrationLabel,
  nodeColor,
  systemConnections,
  type MapIndex,
  type MapViewKind,
} from '../../lib/map-graph';
import type { ContentIntegration, ContentSystem } from '../../types';
import type { MapSelection } from './MapCanvas';

const copy = messages.versions.map.details;
const enums = messages.versions.enums;

interface MapDetailsProps {
  index: MapIndex;
  view: MapViewKind;
  selection: MapSelection;
  onSelect: (selection: MapSelection) => void;
  onClose: () => void;
  onEdit: (selection: MapSelection) => void;
}

export function MapDetails({ index, view, selection, onSelect, onClose, onEdit }: MapDetailsProps) {
  const system = selection.kind === 'system' ? index.systems[selection.id] : undefined;
  const integration = selection.kind === 'integration' ? index.integrationById[selection.id] : undefined;
  if (!system && !integration) return null;

  return (
    <Stack spacing={1.5} sx={{ p: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant='overline' color='text.secondary'>
          {system
            ? copy.system
            : `${copy.integration} · ${integration?.via ? copy.viaMiddleware : copy.pointToPoint}`}
        </Typography>
        <Box>
          <Button size='small' startIcon={<EditOutlinedIcon />} onClick={() => onEdit(selection)}>
            {copy.editInTab}
          </Button>
          <IconButton size='small' onClick={onClose} aria-label={messages.common.close}>
            <CloseIcon fontSize='small' />
          </IconButton>
        </Box>
      </Box>
      {system && <SystemDetails index={index} view={view} system={system} onSelect={onSelect} />}
      {integration && <IntegrationDetails index={index} view={view} integration={integration} onSelect={onSelect} />}
    </Stack>
  );
}

interface SectionProps {
  title: string;
  children: ReactNode;
}

function Section({ title, children }: SectionProps) {
  return (
    <Box>
      <Typography variant='overline' color='text.secondary' sx={{ lineHeight: 1.5 }}>
        {title}
      </Typography>
      {children}
    </Box>
  );
}

function KeyValues({ rows }: { rows: [string, string | number | undefined][] }) {
  const present = rows.filter(([, v]) => v !== undefined && v !== '');
  if (present.length === 0) return null;
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: '110px 1fr', columnGap: 1.5, rowGap: 0.5 }}>
      {present.map(([k, v]) => (
        <Box key={k} sx={{ display: 'contents' }}>
          <Typography variant='body2' color='text.secondary'>
            {k}
          </Typography>
          <Typography variant='body2' sx={{ wordBreak: 'break-word' }}>
            {v}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

function OwnerCard({ index, ownerId, title }: { index: MapIndex; ownerId: string | undefined; title: string }) {
  const owner = ownerId ? index.owners[ownerId] : undefined;
  return (
    <Section title={title}>
      {!owner ? (
        <Typography variant='body2' color='text.secondary'>
          {copy.noOwner}
        </Typography>
      ) : (
        <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', bgcolor: 'action.hover', borderRadius: 1, p: 1.25 }}>
          <Avatar sx={{ width: 32, height: 32, fontSize: 12, bgcolor: owner.external ? 'text.disabled' : 'primary.main' }}>
            {owner.name
              .split(/\s+/)
              .map((w) => w[0])
              .slice(0, 2)
              .join('')
              .toUpperCase()}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant='body2' sx={{ fontWeight: 600 }}>
              {owner.name} {owner.external && <Chip size='small' label={copy.external} sx={{ ml: 0.5 }} />}
            </Typography>
            <Typography variant='caption' color='text.secondary' sx={{ display: 'block' }}>
              {[owner.role, owner.team].filter(Boolean).join(' · ')}
            </Typography>
            {owner.email && (
              <Typography variant='caption' color='text.secondary' sx={{ display: 'block' }}>
                {owner.email}
              </Typography>
            )}
          </Box>
        </Box>
      )}
    </Section>
  );
}

function Issues({ issues }: { issues: string[] | undefined }) {
  return (
    <Section title={copy.issues}>
      {!issues || issues.length === 0 ? (
        <Typography variant='body2' color='text.secondary'>
          {copy.noIssues}
        </Typography>
      ) : (
        <Stack spacing={0.5}>
          {issues.map((issue, i) => (
            <Typography
              key={i}
              variant='body2'
              sx={{ borderLeft: 3, borderColor: 'warning.main', bgcolor: 'rgba(236,131,90,.10)', px: 1, py: 0.5, borderRadius: '0 6px 6px 0' }}
            >
              ⚠ {issue}
            </Typography>
          ))}
        </Stack>
      )}
    </Section>
  );
}

function Notes({ notes }: { notes: string | undefined }) {
  if (!notes) return null;
  return (
    <Section title={copy.notes}>
      <Typography variant='body2' color='text.secondary' sx={{ whiteSpace: 'pre-wrap' }}>
        {notes}
      </Typography>
    </Section>
  );
}

function StatusChips({ status, criticality }: { status?: ContentSystem['status']; criticality?: ContentSystem['criticality'] }) {
  return (
    <>
      {status && status !== 'active' && <Chip size='small' variant='outlined' label={enums.status[status]} />}
      {criticality && (
        <Chip size='small' color={criticality === 'high' ? 'error' : 'default'} label={enums.criticality[criticality]} />
      )}
    </>
  );
}

function IntegrationRow({
  index,
  integration,
  perspective,
  onSelect,
}: {
  index: MapIndex;
  integration: ContentIntegration;
  perspective: string;
  onSelect: (selection: MapSelection) => void;
}) {
  const other = integration.from === perspective ? integration.to : integration.from;
  const dir = integration.direction === 'bidirectional' ? '⇄' : integration.from === perspective ? '→' : '←';
  const via = integration.via ? index.systems[integration.via] : undefined;
  return (
    <Box
      onClick={() => onSelect({ kind: 'integration', id: integration.id })}
      sx={{
        display: 'grid',
        gridTemplateColumns: '10px 1fr auto',
        gap: 1,
        alignItems: 'center',
        px: 1,
        py: 0.75,
        border: 1,
        borderColor: 'divider',
        borderRadius: 1,
        cursor: 'pointer',
        '&:hover': { bgcolor: 'action.hover' },
      }}
    >
      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: via ? '#8d8b84' : '#ec835a' }} />
      <Box sx={{ minWidth: 0 }}>
        <Typography variant='body2' sx={{ fontWeight: 600 }} noWrap>
          {dir} {index.systems[other]?.name ?? other}
        </Typography>
        <Typography variant='caption' color='text.secondary' noWrap sx={{ display: 'block' }}>
          {integrationLabel(integration)} · {enums.pattern[integration.pattern]}
          {integration.frequency ? ` · ${enums.frequency[integration.frequency]}` : ''}
        </Typography>
      </Box>
      <Chip size='small' variant='outlined' color={via ? 'secondary' : 'warning'} label={via ? `${copy.via} ${via.name}` : copy.p2pShort} />
    </Box>
  );
}

function IntegrationList({
  title,
  items,
  perspective,
  index,
  onSelect,
}: {
  title: string;
  items: ContentIntegration[];
  perspective: (i: ContentIntegration) => string;
  index: MapIndex;
  onSelect: (selection: MapSelection) => void;
}) {
  return (
    <Section title={`${title} · ${items.length}`}>
      {items.length === 0 ? (
        <Typography variant='body2' color='text.secondary'>
          {copy.none}
        </Typography>
      ) : (
        <Stack spacing={0.5}>
          {items.map((i) => (
            <IntegrationRow key={i.id} index={index} integration={i} perspective={perspective(i)} onSelect={onSelect} />
          ))}
        </Stack>
      )}
    </Section>
  );
}

function SystemDetails({
  index,
  view,
  system,
  onSelect,
}: {
  index: MapIndex;
  view: MapViewKind;
  system: ContentSystem;
  onSelect: (selection: MapSelection) => void;
}) {
  const { incoming, outgoing, through } = systemConnections(index, system.id);
  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25 }}>
        <Box sx={{ width: 12, height: 12, borderRadius: 0.75, bgcolor: nodeColor(index, system, view), mt: 0.75, flex: 'none' }} />
        <Typography variant='h6' sx={{ lineHeight: 1.25 }}>
          {system.name}
        </Typography>
      </Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
        {system.type === 'middleware' && <Chip size='small' color='secondary' label={copy.middleware} />}
        <StatusChips status={system.status} criticality={system.criticality} />
      </Box>
      <KeyValues
        rows={[
          [copy.domain, system.domain],
          [copy.type, enums.systemType[system.type]],
          [copy.vendor, system.vendor],
          [copy.hosting, system.hosting],
          [copy.users, system.users === undefined ? undefined : new Intl.NumberFormat('en-US').format(system.users)],
          [copy.tags, system.tags?.join(', ')],
          [copy.url, system.url],
          [copy.id, system.id],
        ]}
      />
      <OwnerCard index={index} ownerId={system.owner} title={copy.systemOwner} />
      {through.length > 0 && (
        <IntegrationList title={copy.through} items={through} perspective={(i) => i.from} index={index} onSelect={onSelect} />
      )}
      <IntegrationList title={copy.outgoing} items={outgoing} perspective={() => system.id} index={index} onSelect={onSelect} />
      <IntegrationList title={copy.incoming} items={incoming} perspective={() => system.id} index={index} onSelect={onSelect} />
      <Issues issues={system.issues} />
      <Notes notes={system.notes} />
    </>
  );
}

function Flag({ label, value }: { label: string; value: boolean | undefined }) {
  const symbol = value === true ? '✓' : value === false ? '✕' : '–';
  const color = value === true ? 'success.main' : value === false ? 'error.main' : 'text.disabled';
  return (
    <Typography variant='body2' color='text.secondary' sx={{ display: 'flex', gap: 0.5 }}>
      <Box component='span' sx={{ color }}>
        {symbol}
      </Box>
      {label}
    </Typography>
  );
}

function IntegrationDetails({
  index,
  view,
  integration,
  onSelect,
}: {
  index: MapIndex;
  view: MapViewKind;
  integration: ContentIntegration;
  onSelect: (selection: MapSelection) => void;
}) {
  const from = index.systems[integration.from]!;
  const to = index.systems[integration.to]!;
  const via = integration.via ? index.systems[integration.via] : undefined;
  const arrow = integration.direction === 'bidirectional' ? '⇄' : '→';
  const node = (s: ContentSystem) => (
    <Chip
      size='small'
      label={s.name}
      onClick={() => onSelect({ kind: 'system', id: s.id })}
      sx={{
        fontWeight: 600,
        borderColor: nodeColor(index, s, view),
        bgcolor: s.type === 'middleware' ? nodeColor(index, s, view) : 'action.hover',
        color: s.type === 'middleware' ? '#fff' : 'text.primary',
        border: 1.5,
      }}
    />
  );
  return (
    <>
      <Typography variant='h6' sx={{ lineHeight: 1.25 }}>
        {integrationLabel(integration)}
      </Typography>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
        {node(from)}
        <Typography color='text.secondary'>{arrow}</Typography>
        {via && (
          <>
            {node(via)}
            <Typography color='text.secondary'>{arrow}</Typography>
          </>
        )}
        {node(to)}
      </Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
        {via ? (
          <Chip size='small' color='secondary' variant='outlined' label={`${copy.via} ${via.name}`} />
        ) : (
          <Chip size='small' color='warning' variant='outlined' label={copy.pointToPoint} />
        )}
        <StatusChips status={integration.status} criticality={integration.criticality} />
      </Box>
      <Box sx={{ display: 'flex', gap: 2 }}>
        <Flag label={copy.monitored} value={integration.monitored} />
        <Flag label={copy.documented} value={integration.documented} />
      </Box>
      <KeyValues
        rows={[
          [copy.pattern, enums.pattern[integration.pattern]],
          [copy.technology, integration.technology],
          [copy.frequency, integration.frequency ? enums.frequency[integration.frequency] : undefined],
          [copy.direction, enums.direction[integration.direction ?? 'one-way']],
          [copy.payload, integration.payload],
          [copy.volume, integration.volume],
          [copy.tags, integration.tags?.join(', ')],
          [copy.id, integration.id],
        ]}
      />
      <OwnerCard index={index} ownerId={integration.owner} title={copy.integrationOwner} />
      <Issues issues={integration.issues} />
      <Notes notes={integration.notes} />
    </>
  );
}
