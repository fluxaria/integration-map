export const EMPTY_PLACEHOLDER = '—';

const dateTimeFormatter = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return EMPTY_PLACEHOLDER;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? EMPTY_PLACEHOLDER : dateTimeFormatter.format(date);
}

/** Today as YYYY-MM-DD in local time, the format meta.date uses. */
export function todayIsoDate(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}
