'use client';

import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useRouter } from 'next/navigation';
import { Suspense, useCallback, useState, type ReactNode } from 'react';
import { useOrganizationDetail } from '@/features/organizations/hooks/useOrganizationDetail';
import { useProjectDetail } from '@/features/projects/hooks/useProjectDetail';
import { useBreadcrumbs } from '@/shared/components/Breadcrumbs';
import { LoadingState } from '@/shared/components/ListState';
import { formatDateTime } from '@/shared/lib/format';
import { messages } from '@/shared/messages';
import { ROUTES } from '@/shared/routes';
import { useVersionDetail } from '../hooks/useVersionDetail';
import type { Version, VersionSummary } from '../types';
import { CloneVersionDialog } from './CloneVersionDialog';
import { DeleteVersionDialog } from './DeleteVersionDialog';
import { VersionEditor } from './VersionEditor';

interface VersionDetailShellProps {
  versionId: string;
  children?: ReactNode;
}

// Persistent shell: owns the header, the dialogs and the editor; the route's
// page.tsx renders nothing so navigating between tabs never remounts it.
export function VersionDetailShell({ versionId, children }: VersionDetailShellProps) {
  const router = useRouter();
  const { version, loading, error, setVersion } = useVersionDetail(versionId);
  const { project } = useProjectDetail(version?.id_project ?? null);
  const { organization } = useOrganizationDetail(project?.id_organization ?? null);

  useBreadcrumbs([
    { label: messages.app.breadcrumbs.organizations, href: ROUTES.organizations },
    {
      label: organization?.name ?? messages.app.loading,
      href: project ? ROUTES.organizationDetail(project.id_organization) : undefined,
    },
    {
      label: project?.name ?? messages.app.loading,
      href: version ? ROUTES.projectDetail(version.id_project) : undefined,
    },
    { label: version?.label ?? messages.app.loading },
  ]);

  const [cloning, setCloning] = useState<VersionSummary | null>(null);
  const [deleting, setDeleting] = useState<VersionSummary | null>(null);
  const closeClone = useCallback(() => setCloning(null), []);
  const closeDelete = useCallback(() => setDeleting(null), []);
  const handleCloned = useCallback(
    (clone: Version) => {
      setCloning(null);
      router.push(ROUTES.versionDetail(clone.id));
    },
    [router],
  );
  const handleDeleted = useCallback(() => {
    if (version) router.push(ROUTES.projectDetail(version.id_project));
  }, [router, version]);

  if (error) return <Alert severity='error'>{error}</Alert>;
  if (loading || !version) return <LoadingState />;

  return (
    <Stack spacing={3}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2 }}>
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Typography variant='h4' component='h1'>
              {version.label}
            </Typography>
            {version.id_cloned_from && (
              <Chip size='small' variant='outlined' label={messages.versions.detail.clonedFrom} />
            )}
          </Box>
          <Typography variant='body2' color='text.secondary'>
            {messages.common.updated} {formatDateTime(version.updated_at)}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button startIcon={<ContentCopyOutlinedIcon />} onClick={() => setCloning(version)}>
            {messages.versions.table.clone}
          </Button>
          <Button color='error' startIcon={<DeleteOutlinedIcon />} onClick={() => setDeleting(version)}>
            {messages.common.delete}
          </Button>
        </Box>
      </Box>

      {/* useSearchParams inside needs a Suspense boundary above it. */}
      <Suspense fallback={<LoadingState />}>
        <VersionEditor key={version.id} version={version} onSaved={setVersion} />
      </Suspense>
      {children}

      <CloneVersionDialog version={cloning} onClose={closeClone} onCloned={handleCloned} />
      <DeleteVersionDialog version={deleting} onClose={closeDelete} onDeleted={handleDeleted} />
    </Stack>
  );
}
