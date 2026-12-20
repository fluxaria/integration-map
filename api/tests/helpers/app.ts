import { createServer } from '@/app';

// The real app without listen(): supertest binds an ephemeral port itself.
export const app = createServer().getApp();
