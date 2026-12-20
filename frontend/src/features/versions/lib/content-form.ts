import { createUid } from '@/shared/lib/uid';
import { todayIsoDate } from '@/shared/lib/format';
import type {
  IntegrationRow,
  OwnerRow,
  SystemRow,
  VersionFormValues,
} from '../schemas/version-form.schema';
import type {
  ArchitectureContent,
  ContentIntegration,
  ContentOwner,
  ContentSystem,
  Version,
} from '../types';

// Pure conversions between the API JSON and the editor's form model. The
// payload side omits every empty optional so the stored JSON stays as
// tidy as a hand-written one: no "vendor": "", no "tags": [].

export function newOwnerRow(): OwnerRow {
  return { uid: createUid(), id: '', name: '', team: '', role: '', email: '', external: false, notes: '' };
}

export function newSystemRow(): SystemRow {
  return {
    uid: createUid(),
    id: '',
    name: '',
    vendor: '',
    domain: '',
    type: 'saas',
    owner: '',
    criticality: '',
    status: '',
    users: '',
    hosting: '',
    tags: [],
    url: '',
    issues: [],
    notes: '',
  };
}

export function newIntegrationRow(): IntegrationRow {
  return {
    uid: createUid(),
    id: '',
    name: '',
    from: '',
    to: '',
    via: '',
    direction: '',
    pattern: 'api',
    technology: '',
    frequency: '',
    payload: '',
    volume: '',
    owner: '',
    criticality: '',
    status: '',
    monitored: '',
    documented: '',
    tags: [],
    issues: [],
    notes: '',
  };
}

export function toOwnerRow(owner: ContentOwner): OwnerRow {
  return {
    uid: createUid(),
    id: owner.id,
    name: owner.name,
    team: owner.team ?? '',
    role: owner.role ?? '',
    email: owner.email ?? '',
    external: owner.external ?? false,
    notes: owner.notes ?? '',
  };
}

export function toSystemRow(system: ContentSystem): SystemRow {
  return {
    uid: createUid(),
    id: system.id,
    name: system.name,
    vendor: system.vendor ?? '',
    domain: system.domain,
    type: system.type,
    owner: system.owner ?? '',
    criticality: system.criticality ?? '',
    status: system.status ?? '',
    users: system.users === undefined ? '' : String(system.users),
    hosting: system.hosting ?? '',
    tags: system.tags ?? [],
    url: system.url ?? '',
    issues: system.issues ?? [],
    notes: system.notes ?? '',
  };
}

function toTriState(value: boolean | undefined): IntegrationRow['monitored'] {
  if (value === undefined) return '';
  return value ? 'yes' : 'no';
}

export function toIntegrationRow(integration: ContentIntegration): IntegrationRow {
  return {
    uid: createUid(),
    id: integration.id,
    name: integration.name ?? '',
    from: integration.from,
    to: integration.to,
    via: integration.via ?? '',
    direction: integration.direction ?? '',
    pattern: integration.pattern,
    technology: integration.technology ?? '',
    frequency: integration.frequency ?? '',
    payload: integration.payload ?? '',
    volume: integration.volume ?? '',
    owner: integration.owner ?? '',
    criticality: integration.criticality ?? '',
    status: integration.status ?? '',
    monitored: toTriState(integration.monitored),
    documented: toTriState(integration.documented),
    tags: integration.tags ?? [],
    issues: integration.issues ?? [],
    notes: integration.notes ?? '',
  };
}

export function toContentFormValues(
  content: ArchitectureContent,
): Pick<VersionFormValues, 'schemaRef' | 'meta' | 'owners' | 'systems' | 'integrations'> {
  return {
    schemaRef: content.$schema ?? '',
    meta: {
      company: content.meta.company,
      title: content.meta.title ?? '',
      assessedBy: content.meta.assessedBy ?? '',
      date: content.meta.date || todayIsoDate(),
      version: content.meta.version ?? '',
      notes: content.meta.notes ?? '',
    },
    owners: content.owners.map(toOwnerRow),
    systems: content.systems.map(toSystemRow),
    integrations: content.integrations.map(toIntegrationRow),
  };
}

export function toVersionFormValues(version: Version): VersionFormValues {
  return {
    label: version.label,
    notes: version.notes ?? '',
    ...toContentFormValues(version.content),
  };
}

const text = (value: string): string | undefined => {
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
};
const list = (values: string[]): string[] | undefined => {
  const cleaned = values.map((v) => v.trim()).filter(Boolean);
  return cleaned.length > 0 ? cleaned : undefined;
};
const fromTriState = (value: IntegrationRow['monitored']): boolean | undefined =>
  value === '' ? undefined : value === 'yes';

// `undefined` values are dropped by JSON.stringify, which is what makes the
// omission real on the wire.
function compact<T extends object>(obj: T): T {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T;
}

export function toContentOwner(row: OwnerRow): ContentOwner {
  return compact({
    id: row.id.trim(),
    name: row.name.trim(),
    team: text(row.team),
    role: text(row.role),
    email: text(row.email),
    external: row.external ? true : undefined,
    notes: text(row.notes),
  });
}

export function toContentSystem(row: SystemRow): ContentSystem {
  return compact({
    id: row.id.trim(),
    name: row.name.trim(),
    vendor: text(row.vendor),
    domain: row.domain.trim(),
    type: row.type,
    owner: text(row.owner),
    criticality: row.criticality || undefined,
    status: row.status || undefined,
    users: row.users.trim() === '' ? undefined : Number(row.users),
    hosting: text(row.hosting),
    tags: list(row.tags),
    url: text(row.url),
    issues: list(row.issues),
    notes: text(row.notes),
  }) as ContentSystem;
}

export function toContentIntegration(row: IntegrationRow): ContentIntegration {
  return compact({
    id: row.id.trim(),
    name: text(row.name),
    from: row.from,
    to: row.to,
    via: text(row.via),
    direction: row.direction || undefined,
    pattern: row.pattern,
    technology: text(row.technology),
    frequency: row.frequency || undefined,
    payload: text(row.payload),
    volume: text(row.volume),
    owner: text(row.owner),
    criticality: row.criticality || undefined,
    status: row.status || undefined,
    monitored: fromTriState(row.monitored),
    documented: fromTriState(row.documented),
    tags: list(row.tags),
    issues: list(row.issues),
    notes: text(row.notes),
  }) as ContentIntegration;
}

export function toArchitectureContent(values: VersionFormValues): ArchitectureContent {
  return compact({
    $schema: text(values.schemaRef),
    meta: compact({
      company: values.meta.company.trim(),
      title: text(values.meta.title),
      assessedBy: text(values.meta.assessedBy),
      date: values.meta.date,
      version: text(values.meta.version),
      notes: text(values.meta.notes),
    }),
    owners: values.owners.map(toContentOwner),
    systems: values.systems.map(toContentSystem),
    integrations: values.integrations.map(toContentIntegration),
  });
}

/** Replaces every reference to `oldId` so renaming an owner keeps the map consistent. */
export function renameOwnerReferences(
  values: Pick<VersionFormValues, 'systems' | 'integrations'>,
  oldId: string,
  newId: string,
): Pick<VersionFormValues, 'systems' | 'integrations'> {
  return {
    systems: values.systems.map((s) => (s.owner === oldId ? { ...s, owner: newId } : s)),
    integrations: values.integrations.map((i) => (i.owner === oldId ? { ...i, owner: newId } : i)),
  };
}

/** Same for systems: integrations point at them through from / to / via. */
export function renameSystemReferences(
  integrations: IntegrationRow[],
  oldId: string,
  newId: string,
): IntegrationRow[] {
  return integrations.map((i) => {
    if (i.from !== oldId && i.to !== oldId && i.via !== oldId) return i;
    return {
      ...i,
      from: i.from === oldId ? newId : i.from,
      to: i.to === oldId ? newId : i.to,
      via: i.via === oldId ? newId : i.via,
    };
  });
}

export function countOwnerUsages(
  ownerId: string,
  values: Pick<VersionFormValues, 'systems' | 'integrations'>,
): number {
  if (!ownerId) return 0;
  return (
    values.systems.filter((s) => s.owner === ownerId).length +
    values.integrations.filter((i) => i.owner === ownerId).length
  );
}

export function countSystemIntegrations(systemId: string, integrations: IntegrationRow[]): number {
  if (!systemId) return 0;
  return integrations.filter((i) => i.from === systemId || i.to === systemId || i.via === systemId)
    .length;
}
