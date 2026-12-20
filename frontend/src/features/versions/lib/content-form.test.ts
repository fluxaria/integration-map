import { describe, expect, it } from 'vitest';
import type { ArchitectureContent } from '../types';
import {
  countOwnerUsages,
  countSystemIntegrations,
  newSystemRow,
  renameOwnerReferences,
  renameSystemReferences,
  toArchitectureContent,
  toContentFormValues,
  toContentSystem,
} from './content-form';

const sample: ArchitectureContent = {
  $schema: './schema.json',
  meta: { company: 'Nortia Retail', date: '2026-10-12', title: 'Map' },
  owners: [
    { id: 'jgarcia', name: 'Juan García', team: 'IT Core' },
    { id: 'acme', name: 'Acme', external: true },
  ],
  systems: [
    { id: 'mule', name: 'MuleSoft', domain: 'Integration', type: 'middleware', owner: 'jgarcia' },
    { id: 'sap', name: 'SAP', domain: 'ERP', type: 'onprem', users: 1200, tags: ['core'] },
    { id: 'sfdc', name: 'Salesforce', domain: 'CRM', type: 'saas', owner: 'acme' },
  ],
  integrations: [
    {
      id: 'sap-sfdc',
      from: 'sap',
      to: 'sfdc',
      via: 'mule',
      pattern: 'api',
      monitored: true,
      documented: false,
      owner: 'jgarcia',
    },
  ],
};

describe('content <-> form round trip', () => {
  it('rebuilds the same JSON after converting to form values and back', () => {
    const form = toContentFormValues(sample);
    const rebuilt = toArchitectureContent({ label: 'x', notes: '', ...form });
    expect(rebuilt).toEqual(sample);
  });

  it('gives every row a uid and strings for optional fields', () => {
    const form = toContentFormValues(sample);
    expect(form.systems[1]?.uid).toBeTruthy();
    expect(form.systems[1]?.users).toBe('1200');
    expect(form.systems[0]?.users).toBe('');
    expect(form.integrations[0]?.monitored).toBe('yes');
    expect(form.integrations[0]?.documented).toBe('no');
    expect(form.owners[0]?.external).toBe(false);
  });
});

describe('toContentSystem', () => {
  it('omits empty optionals instead of sending empty strings or arrays', () => {
    const row = { ...newSystemRow(), id: 'x', name: 'X', domain: 'D', users: ' ', tags: ['', ' '] };
    const system = toContentSystem(row);
    expect(system).toEqual({ id: 'x', name: 'X', domain: 'D', type: 'saas' });
    expect('users' in system).toBe(false);
  });

  it('parses users into a number', () => {
    expect(toContentSystem({ ...newSystemRow(), id: 'x', name: 'X', domain: 'D', users: '42' }).users).toBe(42);
  });
});

describe('renaming references', () => {
  const form = toContentFormValues(sample);

  it('follows an owner rename into systems and integrations', () => {
    const renamed = renameOwnerReferences(form, 'jgarcia', 'juan');
    expect(renamed.systems[0]?.owner).toBe('juan');
    expect(renamed.systems[2]?.owner).toBe('acme');
    expect(renamed.integrations[0]?.owner).toBe('juan');
  });

  it('follows a system rename into from, to and via', () => {
    const renamed = renameSystemReferences(form.integrations, 'mule', 'anypoint');
    expect(renamed[0]?.via).toBe('anypoint');
    expect(renamed[0]?.from).toBe('sap');
  });

  it('counts usages', () => {
    expect(countOwnerUsages('jgarcia', form)).toBe(2);
    expect(countOwnerUsages('', form)).toBe(0);
    expect(countSystemIntegrations('mule', form.integrations)).toBe(1);
  });
});
