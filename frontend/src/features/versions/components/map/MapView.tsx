'use client';

import CenterFocusStrongOutlinedIcon from '@mui/icons-material/CenterFocusStrongOutlined';
import FullscreenExitOutlinedIcon from '@mui/icons-material/FullscreenExitOutlined';
import FullscreenOutlinedIcon from '@mui/icons-material/FullscreenOutlined';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import ShuffleOutlinedIcon from '@mui/icons-material/ShuffleOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useWatch, type Control } from 'react-hook-form';
import { LoadingState } from '@/shared/components/ListState';
import { messages } from '@/shared/messages';
import { toArchitectureContent } from '../../lib/content-form';
import {
  MAP_LAYOUTS,
  MAP_MODES,
  MAP_VIEWS,
  buildEdges,
  buildMapIndex,
  buildNodes,
  computeStats,
  defaultFilters,
  integrationVisible,
  systemVisible,
  visibleIntegrations,
  type MapFilters as Filters,
  type MapLayout,
  type MapMode,
  type MapViewKind,
  type TableSort,
} from '../../lib/map-graph';
import type { VersionFormValues } from '../../schemas/version-form.schema';
import type { MapSelection } from './MapCanvas';
import { MapDetails } from './MapDetails';
import { MapFilters } from './MapFilters';
import { MapTable } from './MapTable';

// cytoscape touches window at import time; keep it out of the server bundle.
const MapCanvas = dynamic(() => import('./MapCanvas').then((m) => m.MapCanvas), {
  ssr: false,
  loading: () => <LoadingState />,
});

const copy = messages.versions.map;

interface MapViewProps {
  control: Control<VersionFormValues>;
  fileBaseName: string;
  onEdit: (selection: MapSelection) => void;
}

const SIDEBAR_WIDTH = 250;
const DETAILS_WIDTH = 360;

export function MapView({ control, fileBaseName, onEdit }: MapViewProps) {
  // The map reads the live form, so unsaved edits show up immediately.
  const values = useWatch({ control }) as VersionFormValues;
  const index = useMemo(() => buildMapIndex(toArchitectureContent(values)), [values]);

  const [view, setView] = useState<MapViewKind>('map');
  const [mode, setMode] = useState<MapMode>('physical');
  const prevMode = useRef<MapMode>('physical');
  const [layout, setLayout] = useState<MapLayout>('fcose');
  const [labels, setLabels] = useState(false);
  const [filters, setFilters] = useState<Filters>(() => defaultFilters(index));
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<MapSelection | null>(null);
  const [sort, setSort] = useState<TableSort>({ key: 'name', desc: false });
  const [relayoutToken, setRelayoutToken] = useState(0);
  const [fitToken, setFitToken] = useState(0);
  const [pngToken, setPngToken] = useState(0);
  // A fixed overlay rather than the Fullscreen API: MUI menus and
  // tooltips portal to document.body, which a fullscreen element hides.
  const [fullscreen, setFullscreen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  // Domains added in the editor should appear switched on, not filtered out.
  const domainsKey = index.domains.join('|');
  const [lastDomainsKey, setLastDomainsKey] = useState(domainsKey);
  if (lastDomainsKey !== domainsKey) {
    setLastDomainsKey(domainsKey);
    setFilters((current) => ({ ...current, domains: new Set(index.domains) }));
  }

  const switchView = useCallback(
    (next: MapViewKind) => {
      setView((current) => {
        if (current === next) return current;
        // Hub always routes physically; leaving it restores the previous
        // choice and drops the concentric layout it forced.
        if (next === 'hub') {
          prevMode.current = mode;
          setMode('physical');
          setLayout('concentric');
        } else if (current === 'hub') {
          setMode(prevMode.current);
          setLayout((l) => (l === 'concentric' ? 'fcose' : l));
        }
        return next;
      });
    },
    [mode],
  );

  const nodes = useMemo(() => buildNodes(index, view), [index, view]);
  const edges = useMemo(() => buildEdges(index, mode, labels), [index, mode, labels]);
  const hiddenSystems = useMemo(
    () => new Set(Object.values(index.systems).filter((s) => !systemVisible(index, filters, mode, s)).map((s) => s.id)),
    [index, filters, mode],
  );
  const hiddenIntegrations = useMemo(
    () => new Set(index.integrations.filter((i) => !integrationVisible(index, filters, i)).map((i) => i.id)),
    [index, filters],
  );
  const stats = useMemo(() => computeStats(index, filters, mode), [index, filters, mode]);
  const tableRows = useMemo(() => visibleIntegrations(index, filters), [index, filters]);

  // Keyboard: "/" jumps to the search box; Esc clears the selection, and
  // with nothing selected it leaves full screen.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && target.matches('input, select, textarea')) {
        if (event.key === 'Escape' && target === searchRef.current) {
          setSearch('');
          target.blur();
        }
        return;
      }
      if (event.key === 'Escape') {
        setSelected((current) => {
          if (current === null) setFullscreen(false);
          return null;
        });
      }
      if (event.key === '/') {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const selectFirstMatch = () => {
    const q = search.trim().toLowerCase();
    if (!q) return;
    const match = Object.values(index.systems).find((s) => s.name.toLowerCase().includes(q) && !hiddenSystems.has(s.id));
    if (match) {
      if (view === 'table') switchView('map');
      setSelected({ kind: 'system', id: match.id });
    }
  };

  const selectFromPanel = (selection: MapSelection) => {
    if (view === 'table' && selection.kind === 'system') switchView('map');
    setSelected(selection);
  };

  const empty = Object.keys(index.systems).length === 0;

  return (
    <Stack
      spacing={2}
      sx={
        fullscreen
          ? {
              position: 'fixed',
              inset: 0,
              // The editor's Stack gives its children a top margin, which
              // would push a fixed element down by that much.
              mt: '0 !important',
              // Above the sidebar and app bar, below MUI popovers (modal).
              zIndex: (theme) => theme.zIndex.drawer + 1,
              bgcolor: 'background.default',
              p: 2,
            }
          : undefined
      }
    >
      <Paper variant='outlined' sx={{ p: 1.5, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
        <Tooltip title={copy.viewsHelp}>
          <ToggleButtonGroup size='small' exclusive value={view} onChange={(_, v: MapViewKind | null) => v && switchView(v)}>
            {MAP_VIEWS.map((v) => (
              <ToggleButton key={v} value={v}>
                {copy.views[v]}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </Tooltip>
        <Tooltip title={copy.modesHelp}>
          <ToggleButtonGroup
            size='small'
            exclusive
            value={mode}
            disabled={view === 'hub' || view === 'table'}
            onChange={(_, m: MapMode | null) => m && setMode(m)}
          >
            {MAP_MODES.map((m) => (
              <ToggleButton key={m} value={m}>
                {copy.modes[m]}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </Tooltip>
        <TextField
          select
          size='small'
          label={copy.layoutLabel}
          value={layout}
          onChange={(event) => setLayout(event.target.value as MapLayout)}
          disabled={view === 'table'}
          sx={{ minWidth: 150 }}
        >
          {MAP_LAYOUTS.map((l) => (
            <MenuItem key={l} value={l}>
              {copy.layouts[l]}
            </MenuItem>
          ))}
        </TextField>
        <Tooltip title={copy.relayout}>
          <span>
            <IconButton size='small' disabled={view === 'table'} onClick={() => setRelayoutToken((t) => t + 1)}>
              <ShuffleOutlinedIcon fontSize='small' />
            </IconButton>
          </span>
        </Tooltip>
        <Tooltip title={copy.fit}>
          <span>
            <IconButton size='small' disabled={view === 'table'} onClick={() => setFitToken((t) => t + 1)}>
              <CenterFocusStrongOutlinedIcon fontSize='small' />
            </IconButton>
          </span>
        </Tooltip>
        <Tooltip title={copy.downloadPng}>
          <span>
            <IconButton size='small' disabled={view === 'table'} onClick={() => setPngToken((t) => t + 1)}>
              <ImageOutlinedIcon fontSize='small' />
            </IconButton>
          </span>
        </Tooltip>
        <Tooltip title={fullscreen ? copy.exitFullscreen : copy.fullscreen}>
          <IconButton size='small' onClick={() => setFullscreen((f) => !f)}>
            {fullscreen ? <FullscreenExitOutlinedIcon fontSize='small' /> : <FullscreenOutlinedIcon fontSize='small' />}
          </IconButton>
        </Tooltip>
        <Box sx={{ flexGrow: 1 }} />
        <TextField
          inputRef={searchRef}
          size='small'
          placeholder={copy.searchPlaceholder}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') selectFirstMatch();
          }}
          sx={{ minWidth: 220 }}
        />
      </Paper>

      {index.dropped > 0 && <Alert severity='warning'>{copy.dropped(index.dropped)}</Alert>}

      <Box
        sx={
          fullscreen
            ? { display: 'flex', gap: 2, flex: 1, minHeight: 0 }
            : { display: 'flex', gap: 2, height: 'calc(100vh - 330px)', minHeight: 560 }
        }
      >
        <Paper variant='outlined' sx={{ width: SIDEBAR_WIDTH, flex: 'none', overflow: 'auto', p: 2 }}>
          <MapFilters
            index={index}
            view={view}
            filters={filters}
            stats={stats}
            labels={labels}
            onFilters={setFilters}
            onLabels={setLabels}
          />
        </Paper>

        <Paper
          variant='outlined'
          sx={{
            flex: 1,
            minWidth: 0,
            position: 'relative',
            overflow: 'hidden',
            backgroundImage: 'radial-gradient(rgba(0,0,0,.09) 1px, transparent 1px)',
            backgroundSize: '22px 22px',
          }}
        >
          {empty ? (
            <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
              <Typography variant='body2' color='text.secondary'>
                {copy.empty}
              </Typography>
            </Box>
          ) : view === 'table' ? (
            <MapTable
              index={index}
              integrations={tableRows}
              sort={sort}
              selected={selected}
              csvFileName={`${fileBaseName}-integrations.csv`}
              onSort={setSort}
              onSelect={setSelected}
            />
          ) : (
            <>
              <MapCanvas
                index={index}
                nodes={nodes}
                edges={edges}
                view={view}
                layout={layout}
                labels={labels}
                hiddenSystems={hiddenSystems}
                hiddenIntegrations={hiddenIntegrations}
                search={search}
                selected={selected}
                onSelect={setSelected}
                relayoutToken={relayoutToken}
                fitToken={fitToken}
                pngToken={pngToken}
                pngFileName={`${fileBaseName}-map.png`}
              />
              <Typography
                variant='caption'
                color='text.secondary'
                sx={{ position: 'absolute', left: 12, bottom: 10, bgcolor: 'background.paper', px: 1, py: 0.25, borderRadius: 1, pointerEvents: 'none' }}
              >
                {copy.hint}
              </Typography>
            </>
          )}
        </Paper>

        {selected && (
          <Paper variant='outlined' sx={{ width: DETAILS_WIDTH, flex: 'none', overflow: 'auto' }}>
            <MapDetails
              index={index}
              view={view}
              selection={selected}
              onSelect={selectFromPanel}
              onClose={() => setSelected(null)}
              onEdit={onEdit}
            />
          </Paper>
        )}
      </Box>
    </Stack>
  );
}
