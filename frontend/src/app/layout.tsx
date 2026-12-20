import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';
import type { Metadata } from 'next';
import { connection } from 'next/server';
import type { ReactNode } from 'react';
import { AppShell } from '@/shared/components/AppShell';
import { AppThemeProvider } from '@/shared/components/AppThemeProvider';
import { readServerEnv } from '@/shared/config/env';
import { messages } from '@/shared/messages';
import './globals.css';

export const metadata: Metadata = {
  title: messages.app.name,
  description: messages.app.tagline,
};

interface RootLayoutProps {
  children: ReactNode;
}

export default async function RootLayout({ children }: RootLayoutProps) {
  // Leave the prerender: the env is read per request so the same build
  // serves whatever API_URL the container was started with.
  await connection();
  const runtimeEnv = readServerEnv();
  return (
    <html lang='en'>
      <body>
        <script
          // JSON.stringify output is safe inside a script tag as long as
          // "<" is escaped, which it does not do on its own.
          dangerouslySetInnerHTML={{
            __html: `window.__ENV__=${JSON.stringify(runtimeEnv).replace(/</g, '\\u003c')};`,
          }}
        />
        <AppRouterCacheProvider>
          <AppThemeProvider>
            <AppShell>{children}</AppShell>
          </AppThemeProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
