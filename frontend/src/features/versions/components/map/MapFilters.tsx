'use client';

import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import FormControlLabel from '@mui/material/FormControlLabel';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { messages } from '@/shared/messages';
import {
  domainColor,
  isFiltered,
  teamColor,
  toggleInSet,
  type MapFilters as Filters,
  type MapIndex,
  type MapStats,
  type MapViewKind,
} from '../../lib/map-graph';
import { PATTERNS, STATUSES, type Pattern, type Status } from '../../types';
import { MapLegend } from './MapLegend';

const copy = messages.versions.map;
const enums = messages.versions.enums;

interface MapFiltersProps {
  index: MapIndex;
  view: MapViewKind;
  filters: Filters;
  stats: MapStats;
  labels: boolean;
  onFilters: (filters: Filters) => void;
  onLabels: (labels: boolean) => void;
}

interface SectionProps {
  title: string;
  onAll?: () => void;
  children: React.ReactNode;
}

function Section({ title, onAll, children }: SectionProps) {
  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
        <Typography variant='overline' color='text.secondary' sx={{ lineHeight: 1.5 }}>
          {title}
        </Typography>
        {onAll && (
          <Link component='button' type='button' variant='caption' underline='hover' onClick={onAll}>
            {copy.filters.all}
          </Link>
        )}
      </Box>
      {children}
    </Box>
  );
}

interface SwatchChipProps {
  label: string;
  color?: string;
  on: boolean;
  onClick?: (event: React.MouseEvent) => void;
}

function SwatchChip({ label, color, on, onClick }: SwatchChipProps) {
  return (
    <Chip
      size='small'
      variant='outlined'
      label={label}
      onClick={onClick}
      icon={
        color ? (
          <Box sx={{ width: 10, height: 10, borderRadius: 0.5, bgcolor: on ? color : 'divider', ml: '6px !important' }} />
        ) : undefined
      }
      sx={{ opacity: on ? 1 : 0.42 }}
    />
  );
}

interface TileProps {
  value: string | number;
  label: string;
  warn?: boolean;
}

function Tile({ value, label, warn }: TileProps) {
  return (
    <Box sx={{ bgcolor: 'action.hover', borderRadius: 1, px: 1.5, py: 1 }}>
      <Typography variant='h5' sx={{ fontWeight: 650, lineHeight: 1.1, color: warn ? 'warning.dark' : 'text.primary' }}>
        {value}
      </Typography>
      <Typography variant='caption' color='text.secondary'>
        {label}
      </Typography>
    </Box>
  );
}

export function MapFilters({ index, view, filters, stats, labels, onFilters, onLabels }: MapFiltersProps) {
  const set = (patch: Partial<Filters>) => onFilters({ ...filters, ...patch });

  return (
    <Stack spacing={2.5}>
      <Section title={`${copy.stats.title} ${isFiltered(index, filters) ? copy.stats.filtered : ''}`}>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
          <Tile value={stats.systems} label={copy.stats.systems} />
          <Tile value={stats.integrations} label={copy.stats.integrations} />
          <Tile value={`${stats.viaPercent}%`} label={copy.stats.viaMiddleware} />
          <Tile value={stats.p2p} label={copy.stats.p2p} warn />
        </Box>
        <Typography variant='caption' color='text.secondary' sx={{ display: 'block', mt: 0.75 }}>
          {copy.stats.issues(stats.issues)} · {copy.stats.unmonitored(stats.unmonitored)} ·{' '}
          {copy.stats.manual(stats.manual)}
        </Typography>
      </Section>

      <Section title={copy.filters.domain} onAll={() => set({ domains: new Set(index.domains) })}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
          {index.domains.map((domain) => (
            <SwatchChip
              key={domain}
              label={domain}
              color={view === 'owners' ? undefined : domainColor(index, domain)}
              on={filters.domains.has(domain)}
              onClick={(event) =>
                set({ domains: toggleInSet(filters.domains, index.domains, domain, event.altKey || event.metaKey) })
              }
            />
          ))}
        </Box>
        <Typography variant='caption' color='text.secondary'>
          {copy.filters.altHint}
        </Typography>
      </Section>

      {view === 'owners' && (
        <Section title={copy.filters.teams}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
            {index.teams.map((team) => (
              <SwatchChip key={team} label={team} color={teamColor(index, team)} on />
            ))}
          </Box>
        </Section>
      )}

      <Section title={copy.filters.pattern} onAll={() => set({ patterns: new Set(PATTERNS) })}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
          {PATTERNS.map((pattern: Pattern) => (
            <SwatchChip
              key={pattern}
              label={enums.pattern[pattern]}
              on={filters.patterns.has(pattern)}
              onClick={() => set({ patterns: toggleInSet(filters.patterns, PATTERNS, pattern) })}
            />
          ))}
        </Box>
      </Section>

      <Section title={copy.filters.status} onAll={() => set({ statuses: new Set(STATUSES) })}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
          {STATUSES.map((status: Status) => (
            <SwatchChip
              key={status}
              label={enums.status[status]}
              on={filters.statuses.has(status)}
              onClick={() => set({ statuses: toggleInSet(filters.statuses, STATUSES, status) })}
            />
          ))}
        </Box>
      </Section>

      <Section title={copy.filters.owner}>
        <TextField
          select
          size='small'
          fullWidth
          value={filters.owner}
          onChange={(event) => set({ owner: event.target.value })}
        >
          <MenuItem value=''>{copy.filters.allOwners}</MenuItem>
          {Object.values(index.owners).map((owner) => (
            <MenuItem key={owner.id} value={owner.id}>
              {owner.name}
              {owner.team ? ` · ${owner.team}` : ''}
            </MenuItem>
          ))}
        </TextField>
        <Stack sx={{ mt: 0.5 }}>
          <FormControlLabel
            control={<Checkbox size='small' checked={filters.p2pOnly} onChange={(e) => set({ p2pOnly: e.target.checked })} />}
            label={<Typography variant='body2'>{copy.filters.p2pOnly}</Typography>}
          />
          <FormControlLabel
            control={<Checkbox size='small' checked={filters.issuesOnly} onChange={(e) => set({ issuesOnly: e.target.checked })} />}
            label={<Typography variant='body2'>{copy.filters.issuesOnly}</Typography>}
          />
          <FormControlLabel
            control={<Checkbox size='small' checked={labels} onChange={(e) => onLabels(e.target.checked)} />}
            label={<Typography variant='body2'>{copy.filters.labels}</Typography>}
          />
        </Stack>
      </Section>

      <Divider />
      <MapLegend />
    </Stack>
  );
}
