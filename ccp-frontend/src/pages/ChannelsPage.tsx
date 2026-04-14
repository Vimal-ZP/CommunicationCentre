import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Switch,
  Chip,
  Skeleton,
  Alert,
} from '@mui/material';
import EmailIcon from '@mui/icons-material/Email';
import SmsIcon from '@mui/icons-material/Sms';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import AppShortcutIcon from '@mui/icons-material/AppShortcut';
import WebhookIcon from '@mui/icons-material/Webhook';
import { useApiQuery, useApiMutation } from '@/hooks/useApi';
import { channelsApi } from '@/api/channels';
import { Channel } from '@/types';
import PageHeader from '@/components/PageHeader';

const channelIcons: Record<string, React.ReactNode> = {
  email: <EmailIcon sx={{ fontSize: 40 }} />,
  sms: <SmsIcon sx={{ fontSize: 40 }} />,
  push: <NotificationsActiveIcon sx={{ fontSize: 40 }} />,
  whatsapp: <WhatsAppIcon sx={{ fontSize: 40 }} />,
  in_app: <AppShortcutIcon sx={{ fontSize: 40 }} />,
  webhook: <WebhookIcon sx={{ fontSize: 40 }} />,
};

const channelColors: Record<string, string> = {
  email: '#1976d2',
  sms: '#2e7d32',
  push: '#ed6c02',
  whatsapp: '#25d366',
  in_app: '#9c27b0',
  webhook: '#616161',
};

export default function ChannelsPage() {
  const { data: channels, isLoading, error } = useApiQuery<Channel[]>(
    ['channels'],
    () => channelsApi.list(),
  );

  const toggleMutation = useApiMutation(
    ({ id, isActive }: { id: string; isActive: boolean }) => channelsApi.configure(id, { isActive }),
    { successMessage: 'Channel updated', invalidateKeys: [['channels']] },
  );

  if (error) return <Alert severity="error">Failed to load channels: {error.message}</Alert>;

  return (
    <Box>
      <PageHeader
        title="Channels"
        subtitle="Configure notification channels"
        breadcrumbs={[{ label: 'Dashboard', href: '/' }, { label: 'Channels' }]}
      />

      <Grid container spacing={3}>
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => (
              <Grid item xs={12} sm={6} md={4} key={i}>
                <Card>
                  <CardContent sx={{ p: 3 }}>
                    <Skeleton variant="circular" width={56} height={56} />
                    <Skeleton width="60%" height={32} sx={{ mt: 2 }} />
                    <Skeleton width="40%" height={24} />
                  </CardContent>
                </Card>
              </Grid>
            ))
          : (channels || []).map((channel) => {
              const color = channelColors[channel.type] || '#757575';
              return (
                <Grid item xs={12} sm={6} md={4} key={channel.id}>
                  <Card
                    sx={{
                      position: 'relative',
                      borderTop: `3px solid ${channel.isActive ? color : '#e0e0e0'}`,
                      opacity: channel.isActive ? 1 : 0.7,
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <CardContent sx={{ p: 3 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <Box
                          sx={{
                            width: 56,
                            height: 56,
                            borderRadius: 2,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: `${color}14`,
                            color,
                          }}
                        >
                          {channelIcons[channel.type] || <EmailIcon sx={{ fontSize: 40 }} />}
                        </Box>
                        <Switch
                          checked={channel.isActive}
                          onChange={() => toggleMutation.mutate({ id: channel.id, isActive: !channel.isActive })}
                          disabled={toggleMutation.isPending}
                        />
                      </Box>
                      <Typography variant="h6" fontWeight={600} sx={{ mt: 2 }}>
                        {channel.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        {channel.type.toUpperCase()}
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Chip
                          label={channel.isActive ? 'Active' : 'Inactive'}
                          size="small"
                          color={channel.isActive ? 'success' : 'default'}
                          variant="outlined"
                        />
                        <Typography variant="body2" color="text.secondary">
                          {channel.providerCount} provider{channel.providerCount !== 1 ? 's' : ''}
                        </Typography>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
      </Grid>
    </Box>
  );
}
