import React from 'react';
import { Grid, Card, CardContent, Typography, Box, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material';
import { Line, Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import EmailIcon from '@mui/icons-material/Email';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DescriptionIcon from '@mui/icons-material/Description';
import CloudIcon from '@mui/icons-material/Cloud';
import { useApiQuery } from '@/hooks/useApi';
import { analyticsApi } from '@/api/analytics';
import { messagesApi } from '@/api/messages';
import { Message } from '@/types';
import StatsCard from '@/components/StatsCard';
import StatusBadge from '@/components/StatusBadge';
import PageHeader from '@/components/PageHeader';
import LoadingScreen from '@/components/LoadingScreen';
import EmptyState from '@/components/EmptyState';
import { format } from 'date-fns';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Title, Tooltip, Legend, Filler);

interface SummaryResponse {
  period: string;
  since: string;
  summary: Record<string, number>;
}

interface ChannelItem {
  channel: string;
  total: number;
  statuses: { status: string; count: number }[];
}

export default function DashboardPage() {
  const { data: summaryData, isLoading: summaryLoading } = useApiQuery<SummaryResponse>(
    ['analytics', 'summary'],
    () => analyticsApi.getSummary('7d'),
  );

  const { data: volumeData, isLoading: volumeLoading } = useApiQuery<{ date: string; count: number }[]>(
    ['analytics', 'volume', '7d'],
    () => analyticsApi.getMessageVolume('7d'),
  );

  const { data: channelData, isLoading: channelLoading } = useApiQuery<ChannelItem[]>(
    ['analytics', 'channels', '7d'],
    () => analyticsApi.getChannelStats('7d'),
  );

  const { data: recentData, isLoading: recentLoading } = useApiQuery<{ data: Message[] }>(
    ['messages', 'recent'],
    () => messagesApi.list({ pageSize: 10 }),
  );

  const isLoading = summaryLoading || volumeLoading || channelLoading || recentLoading;

  if (isLoading) return <LoadingScreen />;

  const summary = summaryData?.summary || {};
  const totalMessages = summary.total || 0;
  const delivered = summary.delivered || 0;
  const deliveryRate = totalMessages > 0 ? (delivered / totalMessages) * 100 : 0;

  const volume = volumeData || [];
  const channels = channelData || [];
  const recentMessages = (recentData as any)?.data || recentData || [];

  const lineChartData = {
    labels: volume.map((d) => format(new Date(d.date), 'MMM dd')),
    datasets: [
      {
        label: 'Messages',
        data: volume.map((d) => d.count),
        borderColor: '#1976d2',
        backgroundColor: 'rgba(25, 118, 210, 0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
    ],
  };

  const pieChartData = {
    labels: channels.map((d) => d.channel?.toUpperCase()),
    datasets: [
      {
        data: channels.map((d) => d.total || 0),
        backgroundColor: ['#1976d2', '#9c27b0', '#2e7d32', '#ed6c02', '#d32f2f', '#0288d1'],
        borderWidth: 2,
        borderColor: '#fff',
      },
    ],
  };

  return (
    <Box>
      <PageHeader title="Dashboard" subtitle="Overview of your communication platform" />

      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard
            title="Messages (7d)"
            value={totalMessages.toLocaleString()}
            icon={EmailIcon}
            color="#1976d2"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard
            title="Delivery Rate"
            value={`${deliveryRate.toFixed(1)}%`}
            icon={CheckCircleIcon}
            color="#2e7d32"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard
            title="Delivered"
            value={delivered.toLocaleString()}
            icon={DescriptionIcon}
            color="#9c27b0"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard
            title="Failed"
            value={(summary.failed || 0).toLocaleString()}
            icon={CloudIcon}
            color="#ed6c02"
          />
        </Grid>
      </Grid>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom fontWeight={600}>
                Messages Over Time
              </Typography>
              <Box sx={{ height: 300 }}>
                {volume.length === 0 ? (
                  <EmptyState title="No data" description="No message volume data available." />
                ) : (
                  <Line
                    data={lineChartData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { display: false } },
                      scales: {
                        y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.06)' } },
                        x: { grid: { display: false } },
                      },
                    }}
                  />
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom fontWeight={600}>
                Channel Distribution
              </Typography>
              <Box sx={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {channels.length === 0 ? (
                  <EmptyState title="No data" description="No channel data available." />
                ) : (
                  <Pie
                    data={pieChartData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { position: 'bottom' } },
                    }}
                  />
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom fontWeight={600}>
            Recent Messages
          </Typography>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Recipient</TableCell>
                  <TableCell>Channel</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Priority</TableCell>
                  <TableCell>Time</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {!Array.isArray(recentMessages) || recentMessages.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                      <Typography color="text.secondary">No recent messages</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  recentMessages.slice(0, 10).map((msg: Message) => (
                    <TableRow key={msg.id} hover>
                      <TableCell>{typeof msg.recipient === 'string' ? msg.recipient : (msg.recipient as any)?.to || '—'}</TableCell>
                      <TableCell>
                        <StatusBadge status={msg.channel} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={msg.status} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={msg.priority} />
                      </TableCell>
                      <TableCell>{format(new Date(msg.createdAt), 'MMM dd, HH:mm')}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>
    </Box>
  );
}
