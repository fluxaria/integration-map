'use client';

import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import Box from '@mui/material/Box';
import Collapse from '@mui/material/Collapse';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import { messages } from '@/shared/messages';

const copy = messages.versions.row;

interface EditorRowProps {
  title: string;
  summary?: ReactNode;
  expanded: boolean;
  hasError: boolean;
  disabled?: boolean;
  onToggle: () => void;
  onDuplicate: () => void;
  onRemove: () => void;
  children: ReactNode;
}

// One collapsible card per owner / system / integration: a one-line header
// with the essentials, the full form underneath.
export function EditorRow({
  title,
  summary,
  expanded,
  hasError,
  disabled,
  onToggle,
  onDuplicate,
  onRemove,
  children,
}: EditorRowProps) {
  return (
    <Paper
      variant='outlined'
      sx={{ borderColor: hasError ? 'error.main' : 'divider', overflow: 'hidden' }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          px: 1,
          py: 0.5,
          cursor: 'pointer',
          bgcolor: expanded ? 'action.hover' : 'transparent',
        }}
        onClick={onToggle}
      >
        <IconButton
          size='small'
          aria-label={expanded ? copy.collapse : copy.expand}
          sx={{ transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform 150ms' }}
        >
          <ExpandMoreIcon fontSize='small' />
        </IconButton>
        <Typography
          variant='subtitle2'
          color={hasError ? 'error.main' : 'text.primary'}
          sx={{ flexShrink: 0 }}
        >
          {title}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexWrap: 'wrap', flexGrow: 1 }}>
          {summary}
        </Box>
        <Box sx={{ display: 'flex' }} onClick={(event) => event.stopPropagation()}>
          <Tooltip title={copy.duplicate}>
            <span>
              <IconButton size='small' onClick={onDuplicate} disabled={disabled}>
                <ContentCopyOutlinedIcon fontSize='small' />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={copy.remove}>
            <span>
              <IconButton size='small' onClick={onRemove} disabled={disabled}>
                <DeleteOutlinedIcon fontSize='small' />
              </IconButton>
            </span>
          </Tooltip>
        </Box>
      </Box>
      <Collapse in={expanded} unmountOnExit>
        <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>{children}</Box>
      </Collapse>
    </Paper>
  );
}
