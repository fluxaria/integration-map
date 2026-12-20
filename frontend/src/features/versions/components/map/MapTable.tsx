'use client';

import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import Typography from '@mui/material/Typography';
import { messages } from '@/shared/messages';
import {
  TABLE_KEYS,
  buildCsv,
  integrationLabel,
  sortIntegrations,
  tableValue,
  type MapIndex,
  type TableKey,
  type TableSort,
} from '../../lib/map-graph';
import type { ContentIntegration } from '../../types';
import type { MapSelection } from './MapCanvas';

const copy = messages.versions.map.table;
const enums = messages.versions.enums;

interface MapTableProps {
  index: MapIndex;
  integrations: ContentIntegration[];
  sort: TableSort;
  selected: MapSelection | null;
  csvFileName: string;
  onSort: (sort: TableSort) => void;
  onSelect: (selection: MapSelection) => void;
}

function Cell({ index, integration, column }: { index: MapIndex; integration: ContentIntegration; column: TableKey }) {
  const value = tableValue(index, integration, column);
  switch (column) {
    case 'name':
      return (
        <>
          <Typography variant='body2' sx={{ fontWeight: 600 }}>
            {integrationLabel(integration)}
          </Typography>
          <Typography variant='caption' color='text.secondary'>
            {integration.id}
          </Typography>
        </>
      );
    case 'via':
      return value ? (
        <Chip size='small' variant='outlined' color='secondary' label={String(value)} />
      ) : (
        <Chip size='small' variant='outlined' color='warning' label={messages.versions.map.details.p2pShort} />
      );
    case 'pattern':
      return enums.pattern[integration.pattern];
    case 'frequency':
      return integration.frequency ? enums.frequency[integration.frequency] : '';
    case 'direction':
      return integration.direction === 'bidirectional' ? '⇄' : '→';
    case 'criticality':
      return integration.criticality ? enums.criticality[integration.criticality] : '';
    case 'status': {
      const status = integration.status ?? 'active';
      return status === 'active' ? enums.status[status] : <Chip size='small' label={enums.status[status]} />;
    }
    case 'monitored':
      return integration.monitored === undefined ? (
        '–'
      ) : (
        <Chip size='small' color={integration.monitored ? 'success' : 'warning'} label={integration.monitored ? messages.common.yes : messages.common.no} />
      );
    case 'issues':
      return value ? <Chip size='small' color='warning' label={String(value)} /> : '';
    default:
      return String(value);
  }
}

export function MapTable({ index, integrations, sort, selected, csvFileName, onSort, onSelect }: MapTableProps) {
  const rows = sortIntegrations(index, integrations, sort);

  const exportCsv = () => {
    const csv = buildCsv(index, rows, copy.columns);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = csvFileName;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Box sx={{ position: 'absolute', inset: 0, overflow: 'auto', p: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
        <Typography variant='subtitle1' sx={{ fontWeight: 600 }}>
          {copy.title}
        </Typography>
        <Typography variant='body2' color='text.secondary'>
          {copy.count(rows.length, index.integrations.length)}
        </Typography>
        <Box sx={{ flexGrow: 1 }} />
        <Button size='small' startIcon={<DownloadOutlinedIcon />} onClick={exportCsv}>
          {copy.exportCsv}
        </Button>
      </Box>
      <TableContainer sx={{ border: 1, borderColor: 'divider', borderRadius: 1 }}>
        <Table size='small' stickyHeader>
          <TableHead>
            <TableRow>
              {TABLE_KEYS.map((key) => (
                <TableCell key={key} sortDirection={sort.key === key ? (sort.desc ? 'desc' : 'asc') : false}>
                  <TableSortLabel
                    active={sort.key === key}
                    direction={sort.key === key && sort.desc ? 'desc' : 'asc'}
                    onClick={() => onSort({ key, desc: sort.key === key ? !sort.desc : false })}
                  >
                    {copy.columns[key]}
                  </TableSortLabel>
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((integration) => (
              <TableRow
                key={integration.id}
                hover
                selected={selected?.kind === 'integration' && selected.id === integration.id}
                sx={{ cursor: 'pointer' }}
                onClick={() => onSelect({ kind: 'integration', id: integration.id })}
              >
                {TABLE_KEYS.map((key) => (
                  <TableCell key={key} align={key === 'issues' ? 'right' : 'left'}>
                    <Cell index={index} integration={integration} column={key} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
