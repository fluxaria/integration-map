import { describe, expect, it } from 'vitest';
import { EMPTY_PLACEHOLDER, formatDateTime, todayIsoDate } from './format';

describe('formatDateTime', () => {
  it('returns the placeholder for empty or invalid input', () => {
    expect(formatDateTime(null)).toBe(EMPTY_PLACEHOLDER);
    expect(formatDateTime('nope')).toBe(EMPTY_PLACEHOLDER);
  });

  it('formats an ISO timestamp', () => {
    expect(formatDateTime('2026-10-12T10:30:00.000Z')).toMatch(/2026/);
  });
});

describe('todayIsoDate', () => {
  it('matches YYYY-MM-DD', () => {
    expect(todayIsoDate()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
