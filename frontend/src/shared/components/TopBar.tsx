'use client';

import AppBar from '@mui/material/AppBar';
import Breadcrumbs from '@mui/material/Breadcrumbs';
import MuiLink from '@mui/material/Link';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import { useCrumbs } from './Breadcrumbs';

export function TopBar() {
  const crumbs = useCrumbs();
  return (
    <AppBar
      position='sticky'
      color='inherit'
      elevation={0}
      sx={{ borderBottom: 1, borderColor: 'divider' }}
    >
      <Toolbar variant='dense'>
        <Breadcrumbs aria-label='breadcrumb'>
          {crumbs.map((crumb, index) => {
            const last = index === crumbs.length - 1;
            if (last || !crumb.href) {
              return (
                <Typography key={index} color={last ? 'text.primary' : 'text.secondary'}>
                  {crumb.label}
                </Typography>
              );
            }
            return (
              <MuiLink
                key={index}
                component={Link}
                href={crumb.href}
                underline='hover'
                color='text.secondary'
              >
                {crumb.label}
              </MuiLink>
            );
          })}
        </Breadcrumbs>
      </Toolbar>
    </AppBar>
  );
}
