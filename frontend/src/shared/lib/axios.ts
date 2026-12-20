import axios from 'axios';
import { env } from '@/shared/config/env';

export const api = axios.create({
  headers: { 'Content-Type': 'application/json' },
});

// baseURL is resolved per request, not at module load: env.apiUrl reads
// window.__ENV__, which only exists once the root layout has rendered.
api.interceptors.request.use((config) => {
  config.baseURL = env.apiUrl;
  return config;
});
