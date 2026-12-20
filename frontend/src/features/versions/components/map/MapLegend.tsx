'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { messages } from '@/shared/messages';
import { MAP_EDGE_P2P, MAP_EDGE_VIA } from '../../lib/map-style';

const copy = messages.versions.map.legend;
const MUTED = '#898781';

interface RowProps {
  label: string;
  children: React.ReactNode;
  width?: number;
}

function Row({ label, children, width = 46 }: RowProps) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <Box component='svg' viewBox={`0 0 ${width} 14`} sx={{ width, height: 14, flex: 'none' }}>
        {children}
      </Box>
      <Typography variant='caption' color='text.secondary'>
        {label}
      </Typography>
    </Box>
  );
}

export function MapLegend() {
  return (
    <Stack spacing={1}>
      <Typography variant='overline' color='text.secondary' sx={{ lineHeight: 1.5 }}>
        {copy.title}
      </Typography>
      <Row label={copy.via}>
        <line x1='2' y1='7' x2='38' y2='7' stroke={MAP_EDGE_VIA} strokeWidth='2' />
        <path d='M36 3l8 4-8 4z' fill={MAP_EDGE_VIA} />
      </Row>
      <Row label={copy.p2p}>
        <line x1='2' y1='7' x2='38' y2='7' stroke={MAP_EDGE_P2P} strokeWidth='2' strokeDasharray='5 3' />
        <path d='M36 3l8 4-8 4z' fill={MAP_EDGE_P2P} />
      </Row>
      <Row label={copy.planned}>
        <line x1='2' y1='7' x2='38' y2='7' stroke={MUTED} strokeWidth='2' strokeDasharray='2 3' />
        <path d='M36 3l8 4-8 4z' fill={MUTED} opacity='.6' />
      </Row>
      <Row label={copy.legacy}>
        <rect x='2' y='2' width='42' height='10' rx='3' fill='none' stroke={MUTED} strokeWidth='1.5' strokeDasharray='4 2' />
      </Row>
      <Typography variant='overline' color='text.secondary' sx={{ lineHeight: 1.5, mt: 1 }}>
        {copy.arrows}
      </Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0.5 }}>
        <Row label={copy.api} width={28}>
          <line x1='0' y1='7' x2='18' y2='7' stroke={MUTED} strokeWidth='2' />
          <path d='M17 2l10 5-10 5z' fill={MUTED} />
        </Row>
        <Row label={copy.event} width={28}>
          <line x1='0' y1='7' x2='18' y2='7' stroke={MUTED} strokeWidth='2' />
          <circle cx='22' cy='7' r='5' fill={MUTED} />
        </Row>
        <Row label={copy.file} width={28}>
          <line x1='0' y1='7' x2='18' y2='7' stroke={MUTED} strokeWidth='2' />
          <rect x='17' y='2' width='10' height='10' fill={MUTED} />
        </Row>
        <Row label={copy.etl} width={28}>
          <line x1='0' y1='7' x2='18' y2='7' stroke={MUTED} strokeWidth='2' />
          <path d='M22 1l6 6-6 6-6-6z' fill={MUTED} />
        </Row>
        <Row label={copy.native} width={28}>
          <line x1='0' y1='7' x2='18' y2='7' stroke={MUTED} strokeWidth='2' />
          <path d='M17 2l10 5-10 5 4-5z' fill={MUTED} />
        </Row>
        <Row label={copy.manual} width={28}>
          <line x1='0' y1='7' x2='22' y2='7' stroke={MUTED} strokeWidth='2' />
          <line x1='22' y1='1' x2='22' y2='13' stroke={MUTED} strokeWidth='3' />
        </Row>
      </Box>
    </Stack>
  );
}
