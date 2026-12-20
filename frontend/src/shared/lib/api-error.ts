import { isAxiosError } from 'axios';
import type { ApiErrorDetail, ApiErrorResponse } from '@/shared/types/api';

interface ResolveApiErrorOptions {
  statusMessages?: Record<number, string>;
  fallback: string;
}

function isErrorDetail(value: unknown): value is ApiErrorDetail {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as ApiErrorDetail).message === 'string'
  );
}

/** The `details` array of a VALIDATION_ERROR, or an empty list. */
export function extractApiErrorDetails(err: unknown): ApiErrorDetail[] {
  if (!isAxiosError(err)) return [];
  const data = err.response?.data as ApiErrorResponse | undefined;
  const details = data?.error?.details;
  return Array.isArray(details) ? details.filter(isErrorDetail) : [];
}

// Validation errors carry the useful information in `details`, not in the
// generic top-level message, so surface those instead when present.
function formatDetails(details: ApiErrorDetail[]): string | undefined {
  const texts = details.map((d) => (d.field ? `${d.field}: ${d.message}` : d.message));
  return texts.length > 0 ? texts.join('. ') : undefined;
}

export function resolveApiError(
  err: unknown,
  { statusMessages = {}, fallback }: ResolveApiErrorOptions,
): string {
  if (isAxiosError(err)) {
    const status = err.response?.status;
    if (status !== undefined && statusMessages[status]) return statusMessages[status];
    const detailMessage = formatDetails(extractApiErrorDetails(err));
    if (detailMessage) return detailMessage;
    const data = err.response?.data as ApiErrorResponse | undefined;
    if (data?.error?.message) return data.error.message;
  }
  return fallback;
}
