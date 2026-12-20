'use client';

import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardActions from '@mui/material/CardActions';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import { formatDateTime } from '@/shared/lib/format';
import { messages } from '@/shared/messages';
import { ROUTES } from '@/shared/routes';
import type { Organization } from '../types';

interface OrganizationCardProps {
  organization: Organization;
  onEdit: (organization: Organization) => void;
  onDelete: (organization: Organization) => void;
}

export function OrganizationCard({ organization, onEdit, onDelete }: OrganizationCardProps) {
  return (
    <Card variant='outlined' sx={{ display: 'flex', flexDirection: 'column' }}>
      <CardActionArea
        component={Link}
        href={ROUTES.organizationDetail(organization.id)}
        sx={{ flexGrow: 1 }}
      >
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <Typography variant='h6' component='h2' sx={{ flexGrow: 1 }} noWrap>
              {organization.name}
            </Typography>
            <Chip size='small' label={organization.slug} />
          </Box>
          <Typography variant='body2' color='text.secondary' sx={{ minHeight: 40 }}>
            {organization.description ?? messages.organizations.detail.noDescription}
          </Typography>
        </CardContent>
      </CardActionArea>
      <CardActions sx={{ justifyContent: 'space-between', px: 2 }}>
        <Typography variant='caption' color='text.secondary'>
          {messages.common.updated} {formatDateTime(organization.updated_at)}
        </Typography>
        <Box>
          <Tooltip title={messages.common.edit}>
            <IconButton size='small' onClick={() => onEdit(organization)}>
              <EditOutlinedIcon fontSize='small' />
            </IconButton>
          </Tooltip>
          <Tooltip title={messages.common.delete}>
            <IconButton size='small' onClick={() => onDelete(organization)}>
              <DeleteOutlinedIcon fontSize='small' />
            </IconButton>
          </Tooltip>
        </Box>
      </CardActions>
    </Card>
  );
}
