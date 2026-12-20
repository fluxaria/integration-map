import type {
  ArchitectureContent,
  ContentIntegration,
  ContentOwner,
  ContentSystem,
  Pattern,
  Status,
} from '../types';
import { PATTERNS, STATUSES } from '../types';

// Pure model behind the map tab: a port of the POC viewer's state and
// filtering, with nothing that touches the DOM or cytoscape so it can be
// unit tested. MapCanvas turns the elements built here into a graph.

export const MAP_VIEWS = ['map', 'hub', 'owners', 'table'] as const;
export type MapViewKind = (typeof MAP_VIEWS)[number];

export const MAP_MODES = ['logical', 'physical'] as const;
export type MapMode = (typeof MAP_MODES)[number];

export const MAP_LAYOUTS = ['fcose', 'dagreLR', 'dagreTB', 'concentric', 'circle'] as const;
export type MapLayout = (typeof MAP_LAYOUTS)[number];

// First appearance order of a domain in `systems` fixes its colour, as in
// the POC: put the ERP first if you want the ERP blue.
export const DOMAIN_PALETTE = [
  '#2a78d6',
  '#eb6834',
  '#1baf7a',
  '#eda100',
  '#e87ba4',
  '#008300',
  '#6250d6',
  '#e34948',
] as const;
export const OTHER_COLOR = '#898781';

export const ARROW_BY_PATTERN: Record<Pattern, string> = {
  api: 'triangle',
  event: 'circle',
  file: 'square',
  etl: 'diamond',
  database: 'vee',
  native: 'vee',
  manual: 'tee',
};

export interface MapIndex {
  systems: Record<string, ContentSystem>;
  owners: Record<string, ContentOwner>;
  // Only integrations whose from / to / via resolve: a dangling reference
  // would break the graph, so it is dropped here and counted in `dropped`.
  integrations: ContentIntegration[];
  integrationById: Record<string, ContentIntegration>;
  domains: string[];
  teams: string[];
  dropped: number;
}

export function buildMapIndex(content: ArchitectureContent): MapIndex {
  const systems: Record<string, ContentSystem> = {};
  const owners: Record<string, ContentOwner> = {};
  const domains: string[] = [];
  const teams: string[] = [];
  for (const owner of content.owners) {
    owners[owner.id] = owner;
    const team = owner.team || owner.name;
    if (!teams.includes(team)) teams.push(team);
  }
  for (const system of content.systems) {
    systems[system.id] = system;
    if (!domains.includes(system.domain)) domains.push(system.domain);
  }
  const integrations = content.integrations.filter(
    (i) => systems[i.from] && systems[i.to] && (!i.via || systems[i.via]),
  );
  const integrationById: Record<string, ContentIntegration> = {};
  for (const integration of integrations) integrationById[integration.id] = integration;
  return {
    systems,
    owners,
    integrations,
    integrationById,
    domains,
    teams,
    dropped: content.integrations.length - integrations.length,
  };
}

export function domainColor(index: MapIndex, domain: string): string {
  const i = index.domains.indexOf(domain);
  return i >= 0 && i < DOMAIN_PALETTE.length ? DOMAIN_PALETTE[i]! : OTHER_COLOR;
}

export function teamColor(index: MapIndex, team: string): string {
  const i = index.teams.indexOf(team);
  return i >= 0 && i < DOMAIN_PALETTE.length ? DOMAIN_PALETTE[i]! : OTHER_COLOR;
}

export function teamOf(index: MapIndex, ownerId: string | undefined): string {
  const owner = ownerId ? index.owners[ownerId] : undefined;
  return owner ? owner.team || owner.name : '';
}

export function nodeColor(index: MapIndex, system: ContentSystem, view: MapViewKind): string {
  return view === 'owners'
    ? teamColor(index, teamOf(index, system.owner))
    : domainColor(index, system.domain);
}

export interface MapFilters {
  domains: ReadonlySet<string>;
  patterns: ReadonlySet<Pattern>;
  statuses: ReadonlySet<Status>;
  owner: string;
  p2pOnly: boolean;
  issuesOnly: boolean;
}

export function defaultFilters(index: MapIndex): MapFilters {
  return {
    domains: new Set(index.domains),
    patterns: new Set(PATTERNS),
    statuses: new Set(STATUSES),
    owner: '',
    p2pOnly: false,
    issuesOnly: false,
  };
}

export function isFiltered(index: MapIndex, filters: MapFilters): boolean {
  return (
    filters.domains.size < index.domains.length ||
    filters.patterns.size < PATTERNS.length ||
    filters.statuses.size < STATUSES.length ||
    filters.owner !== '' ||
    filters.p2pOnly ||
    filters.issuesOnly
  );
}

/**
 * Chip toggling rule from the POC: with everything on, clicking isolates
 * that value; otherwise it toggles, and emptying the set brings all back.
 */
export function toggleInSet<T>(current: ReadonlySet<T>, all: readonly T[], value: T, isolate = false): Set<T> {
  if (isolate || current.size === all.length) return new Set([value]);
  const next = new Set(current);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next.size === 0 ? new Set(all) : next;
}

export function integrationVisible(index: MapIndex, filters: MapFilters, i: ContentIntegration): boolean {
  if (!filters.patterns.has(i.pattern)) return false;
  if (!filters.statuses.has(i.status ?? 'active')) return false;
  if (filters.p2pOnly && i.via) return false;
  if (filters.issuesOnly && !(i.issues && i.issues.length > 0)) return false;
  const from = index.systems[i.from]!;
  const to = index.systems[i.to]!;
  if (filters.owner) {
    if (!(i.owner === filters.owner || from.owner === filters.owner || to.owner === filters.owner)) return false;
  }
  if (!filters.domains.has(from.domain) || !filters.domains.has(to.domain)) return false;
  return true;
}

function touches(i: ContentIntegration, systemId: string): boolean {
  return i.from === systemId || i.to === systemId || i.via === systemId;
}

export function systemVisible(index: MapIndex, filters: MapFilters, mode: MapMode, s: ContentSystem): boolean {
  if (!filters.domains.has(s.domain)) return false;
  // Logical view hides a middleware unless it has integrations of its own
  // (not just traffic passing through it).
  if (mode === 'logical' && s.type === 'middleware' && !index.integrations.some((i) => i.from === s.id || i.to === s.id)) {
    return false;
  }
  const hasVisibleIntegration = () =>
    index.integrations.some((i) => integrationVisible(index, filters, i) && touches(i, s.id));
  if (filters.owner && s.owner !== filters.owner) return hasVisibleIntegration();
  if (filters.issuesOnly && !(s.issues && s.issues.length > 0)) return hasVisibleIntegration();
  return true;
}

export function visibleIntegrations(index: MapIndex, filters: MapFilters): ContentIntegration[] {
  return index.integrations.filter((i) => integrationVisible(index, filters, i));
}

export function visibleSystems(index: MapIndex, filters: MapFilters, mode: MapMode): ContentSystem[] {
  return Object.values(index.systems).filter((s) => systemVisible(index, filters, mode, s));
}

export interface MapStats {
  systems: number;
  integrations: number;
  viaPercent: number;
  p2p: number;
  issues: number;
  unmonitored: number;
  manual: number;
}

export function computeStats(index: MapIndex, filters: MapFilters, mode: MapMode): MapStats {
  const ints = visibleIntegrations(index, filters);
  const systems = visibleSystems(index, filters, mode);
  const via = ints.filter((i) => i.via).length;
  // Planned integrations do not count towards the middleware ratio: the
  // ratio describes what runs today.
  const real = ints.filter((i) => (i.status ?? 'active') !== 'planned');
  const viaPercent = real.length ? Math.round((100 * real.filter((i) => i.via).length) / real.length) : 0;
  const issues =
    ints.reduce((acc, i) => acc + (i.issues?.length ?? 0), 0) +
    systems.reduce((acc, s) => acc + (s.issues?.length ?? 0), 0);
  return {
    systems: systems.length,
    integrations: ints.length,
    viaPercent,
    p2p: ints.length - via,
    issues,
    unmonitored: ints.filter((i) => i.monitored === false).length,
    manual: ints.filter((i) => i.pattern === 'manual').length,
  };
}

export interface GraphNode {
  data: { id: string; label: string; color: string };
  classes: string;
}

export interface GraphEdge {
  data: { id: string; source: string; target: string; integration: string; label: string };
  classes: string;
}

export function buildNodes(index: MapIndex, view: MapViewKind): GraphNode[] {
  return Object.values(index.systems).map((s) => ({
    data: { id: s.id, label: s.name, color: nodeColor(index, s, view) },
    classes: [s.type, `st-${s.status ?? 'active'}`, `crit-${s.criticality ?? 'medium'}`].join(' '),
  }));
}

export function integrationLabel(i: ContentIntegration): string {
  return i.name || i.payload || i.id;
}

// Physical mode draws an integration that goes through a middleware as two
// edges (from → via → to); logical mode draws one straight edge.
export function buildEdges(index: MapIndex, mode: MapMode, labels: boolean): GraphEdge[] {
  const out: GraphEdge[] = [];
  for (const i of index.integrations) {
    const base = { integration: i.id, label: integrationLabel(i) };
    const classes = [
      i.via ? 'via' : 'p2p',
      `st-${i.status ?? 'active'}`,
      `pat-${i.pattern}`,
      `crit-${i.criticality ?? 'medium'}`,
      i.direction === 'bidirectional' ? 'bidir' : '',
      labels ? 'labeled' : '',
    ]
      .filter(Boolean)
      .join(' ');
    if (mode === 'physical' && i.via) {
      out.push({ data: { ...base, id: `${i.id}__a`, source: i.from, target: i.via }, classes });
      out.push({ data: { ...base, id: `${i.id}__b`, source: i.via, target: i.to }, classes });
    } else {
      out.push({ data: { ...base, id: i.id, source: i.from, target: i.to }, classes });
    }
  }
  return out;
}

export function matchesSearch(system: ContentSystem, query: string): boolean {
  const q = query.trim().toLowerCase();
  return q !== '' && system.name.toLowerCase().includes(q);
}

export interface SystemConnections {
  incoming: ContentIntegration[];
  outgoing: ContentIntegration[];
  through: ContentIntegration[];
}

export function systemConnections(index: MapIndex, systemId: string): SystemConnections {
  const system = index.systems[systemId];
  const incoming = index.integrations.filter(
    (i) => i.to === systemId || (i.direction === 'bidirectional' && i.from === systemId),
  );
  const outgoing = index.integrations.filter(
    (i) => i.from === systemId && !(i.direction === 'bidirectional' && incoming.includes(i)),
  );
  const through = system?.type === 'middleware' ? index.integrations.filter((i) => i.via === systemId) : [];
  return { incoming, outgoing, through };
}

export function systemDegree(index: MapIndex, systemId: string): number {
  return index.integrations.filter((i) => touches(i, systemId)).length;
}

export const TABLE_KEYS = [
  'name',
  'from',
  'to',
  'via',
  'pattern',
  'technology',
  'frequency',
  'direction',
  'payload',
  'owner',
  'criticality',
  'status',
  'monitored',
  'issues',
] as const;
export type TableKey = (typeof TABLE_KEYS)[number];

export interface TableSort {
  key: TableKey;
  desc: boolean;
}

/** Raw cell value for sorting and CSV; the table component renders labels. */
export function tableValue(index: MapIndex, i: ContentIntegration, key: TableKey): string | number {
  switch (key) {
    case 'name':
      return integrationLabel(i);
    case 'from':
      return index.systems[i.from]?.name ?? i.from;
    case 'to':
      return index.systems[i.to]?.name ?? i.to;
    case 'via':
      return i.via ? (index.systems[i.via]?.name ?? i.via) : '';
    case 'pattern':
      return i.pattern;
    case 'technology':
      return i.technology ?? '';
    case 'frequency':
      return i.frequency ?? '';
    case 'direction':
      return i.direction ?? 'one-way';
    case 'payload':
      return i.payload ?? '';
    case 'owner':
      return i.owner ? (index.owners[i.owner]?.name ?? i.owner) : '';
    case 'criticality':
      return i.criticality ?? '';
    case 'status':
      return i.status ?? 'active';
    case 'monitored':
      return i.monitored === undefined ? '' : i.monitored ? 'yes' : 'no';
    case 'issues':
      return i.issues?.length ?? 0;
  }
}

export function sortIntegrations(
  index: MapIndex,
  integrations: ContentIntegration[],
  sort: TableSort,
): ContentIntegration[] {
  return [...integrations].sort((a, b) => {
    const x = tableValue(index, a, sort.key);
    const y = tableValue(index, b, sort.key);
    const r = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
    return sort.desc ? -r : r;
  });
}

export function buildCsv(
  index: MapIndex,
  integrations: ContentIntegration[],
  headers: Record<TableKey, string>,
): string {
  const quote = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const rows = [
    TABLE_KEYS.map((key) => quote(headers[key])).join(';'),
    ...integrations.map((i) => TABLE_KEYS.map((key) => quote(tableValue(index, i, key))).join(';')),
  ];
  // BOM so Excel opens the UTF-8 as such.
  return `﻿${rows.join('\n')}`;
}
