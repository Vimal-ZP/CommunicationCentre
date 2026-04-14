import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Button,
  Divider,
  Alert,
} from '@mui/material';
import {
  Timeline,
  TimelineItem,
  TimelineSeparator,
  TimelineConnector,
  TimelineContent,
  TimelineDot,
} from '@mui/lab';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ReplayIcon from '@mui/icons-material/Replay';
import { useApiQuery, useApiMutation } from '@/hooks/useApi';
import { messagesApi } from '@/api/messages';
import { Message, MessageLog } from '@/types';
import StatusBadge from '@/components/StatusBadge';
import PageHeader from '@/components/PageHeader';
import LoadingScreen from '@/components/LoadingScreen';
import { format } from 'date-fns';

const statusDotColor = (status: string): 'success' | 'error' | 'warning' | 'info' | 'grey' => {
  switch (status) {
    case 'delivered': return 'success';
    case 'failed': case 'bounced': return 'error';
    case 'queued': case 'pending': return 'warning';
    case 'processing': case 'sent': return 'info';
    default: return 'grey';
  }
};

export default function MessageDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: message, isLoading, error } = useApiQuery<Message>(
    ['message', id!],
    () => messagesApi.get(id!),
    { enabled: !!id },
  );

  const { data: logs, isLoading: logsLoading } = useApiQuery<MessageLog[]>(
    ['message-logs', id!],
    () => messagesApi.getLogs(id!),
    { enabled: !!id },
  );

  const retryMutation = useApiMutation(
    () => messagesApi.retry(id!),
    { successMessage: 'Message retry initiated', invalidateKeys: [['message', id!], ['message-logs', id!]] },
  );

  if (isLoading) return <LoadingScreen />;
  if (error) return <Alert severity="error">Failed to load message: {error.message}</Alert>;
  if (!message) return <Alert severity="warning">Message not found</Alert>;

  const canRetry = ['failed', 'bounced'].includes(message.status);

  return (
    <Box>
      <PageHeader
        title="Message Details"
        subtitle={`ID: ${message.id}`}
        breadcrumbs={[
          { label: 'Dashboard', href: '/' },
          { label: 'Messages', href: '/messages' },
          { label: message.id.substring(0, 8) },
        ]}
        extra={
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate('/messages')}>
              Back
            </Button>
            {canRetry && (
              <Button variant="contained" color="warning" startIcon={<ReplayIcon />} onClick={() => retryMutation.mutate(undefined)} disabled={retryMutation.isPending}>
                {retryMutation.isPending ? 'Retrying...' : 'Retry'}
              </Button>
            )}
          </Box>
        }
      />

      <Grid container spacing={3}>
        <Grid item xs={12} md={7}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>Message Information</Typography>
              <Divider sx={{ mb: 2 }} />
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Recipient</Typography>
                  <Typography variant="body1" fontWeight={500}>{message.recipient}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Channel</Typography>
                  <StatusBadge status={message.channel} />
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Status</Typography>
                  <StatusBadge status={message.status} />
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Priority</Typography>
                  <StatusBadge status={message.priority} />
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Application ID</Typography>
                  <Typography variant="body2" fontFamily="monospace">{message.applicationId}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Template ID</Typography>
                  <Typography variant="body2" fontFamily="monospace">{message.templateId || 'N/A'}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Created</Typography>
                  <Typography variant="body1">{format(new Date(message.createdAt), 'MMM dd, yyyy HH:mm:ss')}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Updated</Typography>
                  <Typography variant="body1">{format(new Date(message.updatedAt), 'MMM dd, yyyy HH:mm:ss')}</Typography>
                </Grid>
                <Grid item xs={12}>
                  <Typography variant="body2" color="text.secondary" gutterBottom>Content</Typography>
                  <Box sx={{ p: 2, bgcolor: 'background.default', borderRadius: 1, fontFamily: 'monospace', fontSize: '0.8125rem', whiteSpace: 'pre-wrap' }}>
                    {message.content}
                  </Box>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={5}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>Delivery Timeline</Typography>
              <Divider sx={{ mb: 2 }} />
              {logsLoading ? (
                <Typography color="text.secondary">Loading logs...</Typography>
              ) : (!logs || logs.length === 0) ? (
                <Typography color="text.secondary" sx={{ py: 2 }}>No delivery logs available</Typography>
              ) : (
                <Timeline sx={{ p: 0, m: 0, '& .MuiTimelineItem-root:before': { flex: 0, padding: 0 } }}>
                  {logs.map((log, idx) => (
                    <TimelineItem key={log.id}>
                      <TimelineSeparator>
                        <TimelineDot color={statusDotColor(log.status)} />
                        {idx < logs.length - 1 && <TimelineConnector />}
                      </TimelineSeparator>
                      <TimelineContent sx={{ pb: 2 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                          <StatusBadge status={log.status} />
                          <Typography variant="caption" color="text.secondary">
                            {format(new Date(log.timestamp), 'HH:mm:ss')}
                          </Typography>
                        </Box>
                        {log.providerId && (
                          <Typography variant="caption" color="text.secondary" display="block">
                            Provider: {log.providerId}
                          </Typography>
                        )}
                        {log.providerResponse && (
                          <Typography variant="caption" color="text.secondary" display="block" sx={{ fontFamily: 'monospace' }}>
                            {log.providerResponse}
                          </Typography>
                        )}
                      </TimelineContent>
                    </TimelineItem>
                  ))}
                </Timeline>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
