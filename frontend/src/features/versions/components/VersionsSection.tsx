'use client';

import AddIcon from '@mui/icons-material/Add';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import MuiLink from '@mui/material/Link';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import { DetailSectionCard } from '@/shared/components/DetailSectionCard';
import { EmptyState, LoadingState } from '@/shared/components/ListState';
import { EMPTY_PLACEHOLDER, formatDateTime } from '@/shared/lib/format';
import { messages } from '@/shared/messages';
import { ROUTES } from '@/shared/routes';
import { useVersions } from '../hooks/useVersions';
import type { Version, VersionSummary } from '../types';
import { CloneVersionDialog } from './CloneVersionDialog';
import { DeleteVersionDialog } from './DeleteVersionDialog';
import { VersionFormDialog } from './VersionFormDialog';

const copy = messages.projects.detail;
const table = messages.versions.table;

interface VersionsSectionProps {
  projectId: string;
}

export function VersionsSection({ projectId }: VersionsSectionProps) {
  const router = useRouter();
  const { versions, loading, error, refetch } = useVersions(projectId);

  const [formOpen, setFormOpen] = useState(false);
  const [cloning, setCloning] = useState<VersionSummary | null>(null);
  const [deleting, setDeleting] = useState<VersionSummary | null>(null);

  const closeForm = useCallback(() => setFormOpen(false), []);
  const closeClone = useCallback(() => setCloning(null), []);
  const closeDelete = useCallback(() => setDeleting(null), []);
  // Creating or cloning lands straight in the editor: that is what you
  // want to do next in both cases.
  const openEditor = useCallback(
    (version: Version) => router.push(ROUTES.versionDetail(version.id)),
    [router],
  );
  const handleDeleted = useCallback(() => {
    setDeleting(null);
    refetch();
  }, [refetch]);

  const labelOf = (id: string | null): string => {
    if (!id) return EMPTY_PLACEHOLDER;
    return versions.find((v) => v.id === id)?.label ?? table.originalDeleted;
  };

  return (
    <DetailSectionCard
      title={copy.versionsTitle}
      description={copy.versionsDescription}
      action={
        <Button variant='contained' startIcon={<AddIcon />} onClick={() => setFormOpen(true)}>
          {copy.newVersion}
        </Button>
      }
    >
      {error && <Alert severity='error'>{error}</Alert>}
      {loading ? (
        <LoadingState />
      ) : versions.length === 0 ? (
        <EmptyState text={messages.versions.empty} />
      ) : (
        <TableContainer>
          <Table size='small'>
            <TableHead>
              <TableRow>
                <TableCell>{table.label}</TableCell>
                <TableCell>{table.notes}</TableCell>
                <TableCell>{table.clonedFrom}</TableCell>
                <TableCell>{table.created}</TableCell>
                <TableCell>{table.updated}</TableCell>
                <TableCell align='right'>{messages.common.actions}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {versions.map((version) => (
                <TableRow key={version.id} hover>
                  <TableCell>
                    <MuiLink
                      component={Link}
                      href={ROUTES.versionDetail(version.id)}
                      underline='hover'
                      sx={{ fontWeight: 600 }}
                    >
                      {version.label}
                    </MuiLink>
                  </TableCell>
                  <TableCell>
                    <Typography variant='body2' color='text.secondary'>
                      {version.notes ?? EMPTY_PLACEHOLDER}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant='body2' color='text.secondary'>
                      {labelOf(version.id_cloned_from)}
                    </Typography>
                  </TableCell>
                  <TableCell>{formatDateTime(version.created_at)}</TableCell>
                  <TableCell>{formatDateTime(version.updated_at)}</TableCell>
                  <TableCell align='right'>
                    <Tooltip title={table.clone}>
                      <IconButton size='small' onClick={() => setCloning(version)}>
                        <ContentCopyOutlinedIcon fontSize='small' />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title={table.delete}>
                      <IconButton size='small' onClick={() => setDeleting(version)}>
                        <DeleteOutlinedIcon fontSize='small' />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <VersionFormDialog open={formOpen} projectId={projectId} onClose={closeForm} onCreated={openEditor} />
      <CloneVersionDialog version={cloning} onClose={closeClone} onCloned={openEditor} />
      <DeleteVersionDialog version={deleting} onClose={closeDelete} onDeleted={handleDeleted} />
    </DetailSectionCard>
  );
}
