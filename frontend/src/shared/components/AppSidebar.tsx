'use client';

import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import CorporateFareOutlinedIcon from '@mui/icons-material/CorporateFareOutlined';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactElement } from 'react';
import { messages } from '@/shared/messages';
import { ROUTES } from '@/shared/routes';

export const SIDEBAR_WIDTH = 240;

interface NavItem {
  label: string;
  href: string;
  icon: ReactElement;
  // Detail pages live under other prefixes (/projects, /versions) but
  // belong to the same section, so each item lists every prefix it owns.
  prefixes: string[];
}

const NAV_ITEMS: NavItem[] = [
  {
    label: messages.app.nav.organizations,
    href: ROUTES.organizations,
    icon: <CorporateFareOutlinedIcon fontSize='small' />,
    prefixes: ['/organizations', '/projects', '/versions'],
  },
];

export function AppSidebar() {
  const pathname = usePathname();
  return (
    <Drawer
      variant='permanent'
      sx={{
        width: SIDEBAR_WIDTH,
        flexShrink: 0,
        '& .MuiDrawer-paper': { width: SIDEBAR_WIDTH, boxSizing: 'border-box' },
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2.5, py: 2.5 }}>
        <AccountTreeOutlinedIcon color='primary' />
        <Box>
          <Typography variant='subtitle1' sx={{ fontWeight: 700, lineHeight: 1.2 }}>
            {messages.app.name}
          </Typography>
          <Typography variant='caption' color='text.secondary'>
            {messages.app.tagline}
          </Typography>
        </Box>
      </Box>
      <List sx={{ px: 1.5 }}>
        {NAV_ITEMS.map((item) => {
          const selected = item.prefixes.some((prefix) => pathname.startsWith(prefix));
          return (
            <ListItemButton
              key={item.href}
              component={Link}
              href={item.href}
              selected={selected}
              sx={{ borderRadius: 1 }}
            >
              <ListItemIcon sx={{ minWidth: 36 }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} />
            </ListItemButton>
          );
        })}
      </List>
    </Drawer>
  );
}
