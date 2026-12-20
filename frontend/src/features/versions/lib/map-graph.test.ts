import { describe, expect, it } from 'vitest';
import type { ArchitectureContent } from '../types';
import {
  buildCsv,
  buildEdges,
  buildMapIndex,
  computeStats,
  defaultFilters,
  domainColor,
  sortIntegrations,
  systemConnections,
  systemVisible,
  toggleInSet,
  visibleIntegrations,
} from './map-graph';

const content: ArchitectureContent = {
  meta: { company: 'X', date: '2026-10-12' },
  owners: [
    { id: 'a', name: 'Ana', team: 'IT' },
    { id: 'b', name: 'Bob' },
  ],
  systems: [
    { id: 'sap', name: 'SAP', domain: 'ERP', type: 'onprem', owner: 'a', issues: ['old'] },
    { id: 'mule', name: 'Mule', domain: 'Integration', type: 'middleware' },
    { id: 'sfdc', name: 'Salesforce', domain: 'CRM', type: 'saas', owner: 'b' },
    { id: 'iics', name: 'IICS', domain: 'Integration', type: 'middleware' },
  ],
  integrations: [
    { id: 'i1', from: 'sap', to: 'sfdc', via: 'mule', pattern: 'api', monitored: false },
    { id: 'i2', from: 'sfdc', to: 'sap', pattern: 'manual', status: 'planned', issues: ['x', 'y'] },
    { id: 'i3', from: 'sap', to: 'ghost', pattern: 'file' },
  ],
};

describe('buildMapIndex', () => {
  const index = buildMapIndex(content);

  it('drops integrations with broken references and counts them', () => {
    expect(index.integrations.map((i) => i.id)).toEqual(['i1', 'i2']);
    expect(index.dropped).toBe(1);
  });

  it('orders domains by first appearance and colours them accordingly', () => {
    expect(index.domains).toEqual(['ERP', 'Integration', 'CRM']);
    expect(domainColor(index, 'ERP')).toBe('#2a78d6');
    expect(domainColor(index, 'Nope')).toBe('#898781');
  });

  it('uses the owner name as team when there is no team', () => {
    expect(index.teams).toEqual(['IT', 'Bob']);
  });
});

describe('filters', () => {
  const index = buildMapIndex(content);

  it('shows everything by default', () => {
    expect(visibleIntegrations(index, defaultFilters(index))).toHaveLength(2);
  });

  it('hides integrations outside the selected domains', () => {
    const filters = { ...defaultFilters(index), domains: new Set(['ERP']) };
    expect(visibleIntegrations(index, filters)).toHaveLength(0);
  });

  it('point-to-point only keeps integrations without via', () => {
    const filters = { ...defaultFilters(index), p2pOnly: true };
    expect(visibleIntegrations(index, filters).map((i) => i.id)).toEqual(['i2']);
  });

  it('hides a middleware with no own integrations in logical mode', () => {
    const filters = defaultFilters(index);
    expect(systemVisible(index, filters, 'logical', index.systems['mule']!)).toBe(false);
    expect(systemVisible(index, filters, 'physical', index.systems['mule']!)).toBe(true);
  });

  it('owner filter keeps systems connected to the owner through an integration', () => {
    const filters = { ...defaultFilters(index), owner: 'b' };
    expect(systemVisible(index, filters, 'physical', index.systems['sap']!)).toBe(true);
    expect(systemVisible(index, filters, 'physical', index.systems['iics']!)).toBe(false);
  });

  it('toggles chips the way the POC did', () => {
    const all = ['a', 'b', 'c'];
    expect([...toggleInSet(new Set(all), all, 'a')]).toEqual(['a']);
    expect([...toggleInSet(new Set(['a']), all, 'b')]).toEqual(['a', 'b']);
    expect([...toggleInSet(new Set(['a']), all, 'a')]).toEqual(all);
    expect([...toggleInSet(new Set(['a', 'b']), all, 'c', true)]).toEqual(['c']);
  });
});

describe('stats and edges', () => {
  const index = buildMapIndex(content);

  it('computes the summary tiles', () => {
    const stats = computeStats(index, defaultFilters(index), 'physical');
    expect(stats).toEqual({
      systems: 4,
      integrations: 2,
      viaPercent: 100,
      p2p: 1,
      issues: 3,
      unmonitored: 1,
      manual: 1,
    });
  });

  it('splits an integration through middleware into two edges in physical mode only', () => {
    expect(buildEdges(index, 'physical', false).map((e) => e.data.id)).toEqual(['i1__a', 'i1__b', 'i2']);
    expect(buildEdges(index, 'logical', false).map((e) => e.data.id)).toEqual(['i1', 'i2']);
  });

  it('lists incoming, outgoing and through connections of a system', () => {
    const sap = systemConnections(index, 'sap');
    expect(sap.outgoing.map((i) => i.id)).toEqual(['i1']);
    expect(sap.incoming.map((i) => i.id)).toEqual(['i2']);
    expect(systemConnections(index, 'mule').through.map((i) => i.id)).toEqual(['i1']);
  });
});

describe('table', () => {
  const index = buildMapIndex(content);

  it('sorts by a column in both directions', () => {
    const asc = sortIntegrations(index, index.integrations, { key: 'issues', desc: false });
    expect(asc.map((i) => i.id)).toEqual(['i1', 'i2']);
    const desc = sortIntegrations(index, index.integrations, { key: 'issues', desc: true });
    expect(desc.map((i) => i.id)).toEqual(['i2', 'i1']);
  });

  it('builds a semicolon separated CSV with a BOM', () => {
    const headers = Object.fromEntries(
      ['name', 'from', 'to', 'via', 'pattern', 'technology', 'frequency', 'direction', 'payload', 'owner', 'criticality', 'status', 'monitored', 'issues'].map((k) => [k, k.toUpperCase()]),
    ) as Record<string, string>;
    const csv = buildCsv(index, index.integrations, headers as never);
    expect(csv.startsWith('﻿"NAME";"FROM"')).toBe(true);
    expect(csv.split('\n')).toHaveLength(3);
    expect(csv).toContain('"Mule"');
  });
});
