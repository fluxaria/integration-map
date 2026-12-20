import { describe, expect, it } from 'vitest';
import { apiFieldToForm, parseDetailTab } from './detail';

describe('parseDetailTab', () => {
  it.each([
    ['owners', 'owners'],
    ['json', 'json'],
    ['map', 'map'],
    ['nope', 'map'],
    [null, 'map'],
  ])('maps %j to %j', (input, expected) => {
    expect(parseDetailTab(input)).toBe(expected);
  });
});

describe('apiFieldToForm', () => {
  it('strips the content prefix and picks the tab', () => {
    expect(apiFieldToForm('content.systems.3.owner')).toEqual({ path: 'systems.3.owner', tab: 'systems' });
    expect(apiFieldToForm('content.meta.date')).toEqual({ path: 'meta.date', tab: 'meta' });
    expect(apiFieldToForm('label')).toEqual({ path: 'label', tab: 'meta' });
  });

  it('returns null for fields without an input', () => {
    expect(apiFieldToForm('content')).toBeNull();
    expect(apiFieldToForm('something.else')).toBeNull();
  });
});
