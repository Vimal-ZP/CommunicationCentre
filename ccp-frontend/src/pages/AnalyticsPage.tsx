import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  ToggleButtonGroup,
  ToggleButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import { Bar, Line, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { useApiQuery } from '@/hooks/useApi';
import { analyticsApi, TimeRange } from '@/api/analytics';
import { ChannelAnalytics, ProviderAnalytics } from '@/types';
import PageHeader from '@/components/PageHeader';
import LoadingScreen from '@/components/LoadingScreen';
import EmptyState from '@/components/EmptyState';

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, ArcElement, Title, Tooltip, Legend, Filler);

export default function AnalyticsPage() {
  const [timeRange, setTimeRange] = useState<TimeRange>('7d');

  const { data: channelStats, isLoading: channelLoading } = useApiQuery<ChannelAnalytics[]>(
    ['analytics', 'channels', timeRange],
    () => analyticsApi.getChannelStats(timeRange),
  );

  const { data: providerStats, isLoading: providerLoading } = useApiQuery<ProviderAnalytics[]>(
    ['analytics', 'providers', timeRange],
    () => analyticsApi.getProviderStats(timeRange),
  );

  const { data: volumeData, isLoading: volumeLoading } = useApiQuery<{ date: string; count: number }[]>(
    ['analytics', 'volume', timeRange],
    () => analyticsApi.getMessageVolume(timeRange),
  );

  const isLoading = channelLoading || providerLoading || volumeLoading;

  if (isLoading) return <LoadingScreen />;

  const channels = channelStats || [];
  const providers = providerStats || [];
  const volume = volumeData || [];

  const totalSent = channels.reduce((sum, c) => sum + c.sent, 0);
  const totalDelivered = channels.reduce((sum, c) => sum + c.delivered, 0);
  const totalFailed = channels.reduce((sum, c) => sum + c.failed, 0);
  const totalPending = channels.reduce((sum, c) => sum + c.pending, 0);

  const barChartData = {
    labels: channels.map((c) => c.channel.toUpperCase()),
    datasets: [
      { label: 'Sent', data: channels.map((c) => c.sent), backgroundColor: '#1976d2' },
      { label: 'Delivered', data: channels.map((c) => c.delivered), backgroundColor: '#2e7d32' },
      { label: 'Failed', data: channels.map((c) => c.failed), backgroundColor: '#d32f2f' },
    ],
  };

  const lineChartData = {
    labels: volume.map((v) => v.date),
    datasets: [
      {
        label: 'Messages',
        data: volume.map((v) => v.count),
        borderColor: '#1976d2',
        backgroundColor: 'rgba(25, 118, 210, 0.08)',
        fill: true,
        tension: 0.4,
      },
    ],
  };

  const doughnutData = {
    labels: ['Delivered', 'Failed', 'Pending'],
    datasets: [
      {
        data: [totalDelivered, totalFailed, totalPending],
        backgroundColor: ['#2e7d32', '#d32f2f', '#ed6c02'],
        borderWidth: 3,
        borderColor: '#fff',
      },
    ],
  };

  return (
    <Box>
      <PageHeader
        title="Analytics"
        subtitle="Message delivery performance and insights"
        breadcrumbs={[{ label: 'Dashboard', href: '/' }, { label: 'Analytics' }]}
        extra={
          <ToggleButtonGroup value={timeRange} exclusive onChange={(_, v) => v && setTimeRange(v)} size="small">
            <ToggleButton value="24h">24h</ToggleButton>
            <ToggleButton value="7d">7 Days</ToggleButton>
            <ToggleButton value="30d">30 Days</ToggleButton>
          </ToggleButtonGroup>
        }
      />

      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>Messages by Channel</Typography>
              <Box sx={{ height: 320 }}>
                {channels.length === 0 ? (
                  <EmptyState title="No data" description="No analytics data for the selected period." />
                ) : (
                  <Bar
                    data={barChartData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { position: 'bottom' } },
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
              <Typography variant="h6" fontWeight={600} gutterBottom>Status Distribution</Typography>
              <Box sx={{ height: 320, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {totalSent === 0 ? (
                  <EmptyState title="No data" description="No messages in this period." />
                ) : (
                  <Doughnut
                    data={doughnutData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      cutout: '60%',
                      plugins: { legend: { position: 'bottom' } },
                    }}
                  />
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>Daily Message Volume</Typography>
              <Box sx={{ height: 300 }}>
                {volume.length === 0 ? (
                  <EmptyState title="No data" description="No volume data available." />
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

        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>Provider Performance</Typography>
              {providers.length === 0 ? (
                <EmptyState title="No providers" description="No provider analytics available." />
              ) : (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Provider</TableCell>
                        <TableCell>Channel</TableCell>
                        <TableCell align="right">Total Sent</TableCell>
                        <TableCell align="right">Success Rate</TableCell>
                        <TableCell align="right">Avg Latency</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {providers.map((p) => (
                        <TableRow key={p.providerId} hover>
                          <TableCell fontWeight={500}>{p.providerName}</TableCell>
                          <TableCell>{p.channel.toUpperCase()}</TableCell>
                          <TableCell align="right">{p.totalSent.toLocaleString()}</TableCell>
                          <TableCell
                            align="right"
                            sx={{
                              fontWeight: 600,
                              color: p.successRate >= 95 ? 'success.main' : p.successRate >= 80 ? 'warning.main' : 'error.main',
                            }}
                          >
                            {p.successRate.toFixed(1)}%
                          </TableCell>
                          <TableCell align="right">{p.avgLatency.toFixed(0)}ms</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
