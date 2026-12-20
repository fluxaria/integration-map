export const DETAIL_TABS = ['map', 'meta', 'owners', 'systems', 'integrations', 'json'] as const;
export type DetailTab = (typeof DETAIL_TABS)[number];

export function parseDetailTab(value: string | null): DetailTab {
  // The map is the default: opening a version should show the picture first.
  return (DETAIL_TABS as readonly string[]).includes(value ?? '') ? (value as DetailTab) : 'map';
}

/**
 * Maps an API error field ("content.systems.3.owner") to the form path
 * ("systems.3.owner") and the tab that shows it. Returns null for fields
 * the form has no input for, which then fall back to the generic alert.
 */
export function apiFieldToForm(field: string): { path: string; tab: DetailTab } | null {
  if (field === 'label' || field === 'notes') return { path: field, tab: 'meta' };
  const inner = field.startsWith('content.') ? field.slice('content.'.length) : null;
  if (!inner) return null;
  const [block] = inner.split('.');
  if (block === 'meta') return { path: inner, tab: 'meta' };
  if (block === 'owners' || block === 'systems' || block === 'integrations') {
    return { path: inner, tab: block };
  }
  return null;
}
