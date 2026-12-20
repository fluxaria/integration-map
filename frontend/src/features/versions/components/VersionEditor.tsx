'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect } from 'react';
import { Controller, useForm, useWatch, type FieldErrors, type Path } from 'react-hook-form';
import { DraftFooter } from '@/shared/components/DraftFooter';
import { messages } from '@/shared/messages';
import type { ApiErrorDetail } from '@/shared/types/api';
import { useUpdateVersion } from '../hooks/useUpdateVersion';
import {
  renameOwnerReferences,
  renameSystemReferences,
  toArchitectureContent,
  toContentFormValues,
  toVersionFormValues,
} from '../lib/content-form';
import { apiFieldToForm, parseDetailTab, type DetailTab } from '../lib/detail';
import { countRowsWithErrors, type RowErrorsList } from '../lib/row-errors';
import {
  versionFormSchema,
  type IntegrationRow,
  type OwnerRow,
  type SystemRow,
  type VersionFormValues,
} from '../schemas/version-form.schema';
import type { ArchitectureContent, Version } from '../types';
import { IntegrationsEditor } from './IntegrationsEditor';
import { JsonTab } from './JsonTab';
import { MapView } from './map/MapView';
import type { MapSelection } from './map/MapCanvas';
import { MetaFields } from './MetaFields';
import { OwnersEditor } from './OwnersEditor';
import { SystemsEditor } from './SystemsEditor';

const copy = messages.versions.detail;

interface VersionEditorProps {
  version: Version;
  onSaved: (version: Version) => void;
}

function metaErrorCount(errors: FieldErrors<VersionFormValues>): number {
  return (errors.label ? 1 : 0) + (errors.notes ? 1 : 0) + Object.keys(errors.meta ?? {}).length;
}

export function VersionEditor({ version, onSaved }: VersionEditorProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tab = parseDetailTab(searchParams.get('tab'));
  const goToTab = useCallback(
    (next: DetailTab) => router.replace(`${pathname}?tab=${next}`, { scroll: false }),
    [router, pathname],
  );

  const {
    control,
    handleSubmit,
    reset,
    getValues,
    setValue,
    setError,
    formState: { errors, isDirty, isSubmitted },
  } = useForm<VersionFormValues>({
    resolver: zodResolver(versionFormSchema),
    defaultValues: toVersionFormValues(version),
    // Validate on submit only, then re-validate as the user types so the
    // cards close their errors as soon as they are fixed.
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  });

  const handleUpdated = useCallback(
    (updated: Version) => {
      onSaved(updated);
      // Fresh defaults so isDirty goes back to false and new uids are issued.
      reset(toVersionFormValues(updated));
    },
    [onSaved, reset],
  );

  // The API runs the same rules plus whatever it adds in the future: map
  // its "content.systems.3.owner" details onto the inputs so the user never
  // has to count rows by hand.
  const handleRejected = useCallback(
    (details: ApiErrorDetail[]) => {
      let firstTab: DetailTab | null = null;
      for (const detail of details) {
        const target = detail.field ? apiFieldToForm(detail.field) : null;
        if (!target) continue;
        setError(target.path as Path<VersionFormValues>, { type: 'server', message: detail.message });
        firstTab ??= target.tab;
      }
      if (firstTab) goToTab(firstTab);
      return firstTab !== null;
    },
    [setError, goToTab],
  );

  const { submit, loading, error, clearError } = useUpdateVersion(handleUpdated, handleRejected);

  const onSubmit = (values: VersionFormValues) =>
    submit(version.id, {
      label: values.label,
      notes: values.notes.trim() || null,
      content: toArchitectureContent(values),
    });

  const onInvalid = (invalid: FieldErrors<VersionFormValues>) => {
    const first: DetailTab | null =
      metaErrorCount(invalid) > 0
        ? 'meta'
        : invalid.owners
          ? 'owners'
          : invalid.systems
            ? 'systems'
            : invalid.integrations
              ? 'integrations'
              : null;
    if (first) goToTab(first);
  };

  const discard = () => {
    reset();
    clearError();
  };

  // Keep every reference in step when an id is renamed in another tab.
  const renameOwner = useCallback(
    (oldId: string, newId: string) => {
      if (!oldId || oldId === newId) return;
      const next = renameOwnerReferences(
        { systems: getValues('systems'), integrations: getValues('integrations') },
        oldId,
        newId,
      );
      setValue('systems', next.systems, { shouldDirty: true });
      setValue('integrations', next.integrations, { shouldDirty: true });
    },
    [getValues, setValue],
  );
  const renameSystem = useCallback(
    (oldId: string, newId: string) => {
      if (!oldId || oldId === newId) return;
      setValue('integrations', renameSystemReferences(getValues('integrations'), oldId, newId), {
        shouldDirty: true,
      });
    },
    [getValues, setValue],
  );

  const replaceContent = useCallback(
    (content: ArchitectureContent) => {
      const next = toContentFormValues(content);
      for (const key of ['schemaRef', 'meta', 'owners', 'systems', 'integrations'] as const) {
        setValue(key, next[key], { shouldDirty: true, shouldValidate: isSubmitted });
      }
    },
    [setValue, isSubmitted],
  );

  // A browser-level guard; in-app navigation is rare enough from here that
  // the sticky footer's "Unsaved changes" does the rest.
  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);

  const [owners, systems, integrations] = useWatch({ control, name: ['owners', 'systems', 'integrations'] });

  // "Edit" in the map's details panel jumps to the row's tab.
  const editFromMap = useCallback(
    (selection: MapSelection) => goToTab(selection.kind === 'system' ? 'systems' : 'integrations'),
    [goToTab],
  );

  const counts: Record<DetailTab, number> = {
    map: 0,
    meta: metaErrorCount(errors),
    owners: countRowsWithErrors(errors.owners as RowErrorsList<OwnerRow>),
    systems: countRowsWithErrors(errors.systems as RowErrorsList<SystemRow>),
    integrations: countRowsWithErrors(errors.integrations as RowErrorsList<IntegrationRow>),
    json: 0,
  };
  const invalid = Object.values(counts).some((count) => count > 0);
  const fileName = `${version.label || 'architecture'}.json`.replace(/[^\w.-]+/g, '-');

  return (
    <Box component='form' onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate>
      <Stack spacing={3}>
        <Tabs value={tab} onChange={(_, next: DetailTab) => goToTab(next)} variant='scrollable'>
          {(Object.keys(copy.tabs) as DetailTab[]).map((key) => (
            <Tab
              key={key}
              value={key}
              label={
                <Badge
                  color='error'
                  badgeContent={counts[key] || 0}
                  sx={{ '& .MuiBadge-badge': { right: -14 } }}
                >
                  {copy.tabs[key]}
                </Badge>
              }
            />
          ))}
        </Tabs>

        {error && <Alert severity='error'>{error}</Alert>}

        {tab === 'map' && (
          <MapView control={control} fileBaseName={fileName.replace(/\.json$/, '')} onEdit={editFromMap} />
        )}

        {tab === 'meta' && <MetaFields control={control} disabled={loading} />}

        {tab === 'owners' && (
          <Controller
            name='owners'
            control={control}
            render={({ field }) => (
              <OwnersEditor
                value={field.value}
                onChange={field.onChange}
                errors={errors.owners as RowErrorsList<OwnerRow>}
                usage={{ systems, integrations }}
                onIdRenamed={renameOwner}
                disabled={loading}
              />
            )}
          />
        )}

        {tab === 'systems' && (
          <Controller
            name='systems'
            control={control}
            render={({ field }) => (
              <SystemsEditor
                value={field.value}
                onChange={field.onChange}
                errors={errors.systems as RowErrorsList<SystemRow>}
                owners={owners}
                integrations={integrations}
                onIdRenamed={renameSystem}
                disabled={loading}
              />
            )}
          />
        )}

        {tab === 'integrations' && (
          <Controller
            name='integrations'
            control={control}
            render={({ field }) => (
              <IntegrationsEditor
                value={field.value}
                onChange={field.onChange}
                errors={errors.integrations as RowErrorsList<IntegrationRow>}
                systems={systems}
                owners={owners}
                disabled={loading}
              />
            )}
          />
        )}

        {tab === 'json' && (
          <JsonTab control={control} fileName={fileName} onReplace={replaceContent} disabled={loading} />
        )}

        <DraftFooter dirty={isDirty} saving={loading} invalid={invalid} onDiscard={discard} />
      </Stack>
    </Box>
  );
}
