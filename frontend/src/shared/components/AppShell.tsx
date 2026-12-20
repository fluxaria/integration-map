'use client';

import Box from '@mui/material/Box';
import type { ReactNode } from 'react';
import { AppSidebar } from './AppSidebar';
import { BreadcrumbsProvider } from './Breadcrumbs';
import { TopBar } from './TopBar';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppSidebar />
      <BreadcrumbsProvider>
        <Box sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <TopBar />
          <Box component='main' sx={{ flexGrow: 1, p: 3 }}>
            {children}
          </Box>
        </Box>
      </BreadcrumbsProvider>
    </Box>
  );
}
