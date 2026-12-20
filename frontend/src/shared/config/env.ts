import { z } from 'zod';

// Runtime configuration. On the server it comes from process.env; in the
// browser the root layout serialises it into window.__ENV__ so the same
// build can point at any API without rebuilding. NEXT_PUBLIC_* would freeze
// the URL into the bundle, which is exactly what we do not want.

export interface RuntimeEnv {
  API_URL: string;
}

declare global {
  interface Window {
    __ENV__?: RuntimeEnv;
  }
}

const runtimeEnvSchema = z.object({
  API_URL: z.url({ message: 'API_URL must be an absolute URL' }),
});

export function readServerEnv(): RuntimeEnv {
  return runtimeEnvSchema.parse({ API_URL: process.env.API_URL });
}

let cached: RuntimeEnv | null = null;

function readEnv(): RuntimeEnv {
  if (cached) return cached;
  const raw =
    typeof window === 'undefined' ? { API_URL: process.env.API_URL } : window.__ENV__;
  const result = runtimeEnvSchema.safeParse(raw ?? {});
  if (!result.success) {
    throw new Error(
      'Missing runtime configuration: set API_URL (see example.env.local)',
    );
  }
  cached = result.data;
  return cached;
}

// Lazy getters: a missing variable fails on first use with a clear message
// instead of at import time, which would break every page at once.
export const env = {
  get apiUrl(): string {
    return readEnv().API_URL;
  },
};
