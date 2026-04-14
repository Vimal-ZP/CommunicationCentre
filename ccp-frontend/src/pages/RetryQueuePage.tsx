import React, { useState } from 'react';
import {
  Box,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Tooltip,
  IconButton,
  LinearProgress,
  Typography,
} from '@mui/material';
import ReplayIcon from '@mui/icons-material/Replay';
import { useApiQuery, useApiMutation } from '@/hooks/useApi';
import { retryApi, RetryFilters } from '@/api/retry';
import { RetryItem, PaginatedResponse } from '@/types';
import DataTable, { Column } from '@/components/DataTable';
import StatusBadge from '@/components/StatusBadge';
import PageHeader from '@/components/PageHeader';
import LoadingScreen from '@/components/LoadingScreen';
import EmptyState from '@/components/EmptyState';
import { format } from 'date-fns';

export default function RetryQueuePage() {
  const [filters, setFilters] = useState<RetryFilters>({ page: 1, pageSize: 10 });

  const { data, isLoading, error } = useApiQuery<PaginatedResponse<RetryItem>>(
    ['retry-queue', JSON.stringify(filters)],
    () => retryApi.list(filters),
  );

  const retryMutation = useApiMutation(
    (id: string) => retryApi.manualRetry(id),
    { successMessage: 'Retry initiated', invalidateKeys: [['retry-queue']] },
  );

  const columns: Column<RetryItem>[] = [
    {
      id: 'messageId',
      label: 'Message ID',
      minWidth: 140,
      render: (row) => (
        <Typography variant="body2" fontFamily="monospace" fontSize="0.8125rem">
          {String(row.messageId).substring(0, 12)}...
        </Typography>
      ),
    },
    { id: 'recipient', label: 'Recipient', minWidth: 160 },
    { id: 'channel', label: 'Channel', render: (row) => <StatusBadge status={row.channel} /> },
    {
      id: 'retryCount',
      label: 'Retries',
      render: (row) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 120 }}>
          <LinearProgress
            variant="determinate"
            value={(row.retryCount / row.maxRetries) * 100}
            sx={{ flex: 1, height: 6, borderRadius: 3 }}
            color={row.retryCount >= row.maxRetries ? 'error' : 'primary'}
          />
          <Typography variant="caption" fontWeight={600}>
            {row.retryCount}/{row.maxRetries}
          </Typography>
        </Box>
      ),
    },
    {
      id: 'nextRetryAt',
      label: 'Next Retry',
      render: (row) => row.status === 'exhausted' ? '—' : format(new Date(row.nextRetryAt), 'MMM dd, HH:mm:ss'),
    },
    { id: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      id: 'lastError',
      label: 'Last Error',
      minWidth: 200,
      render: (row) => (
        <Typography variant="body2" color="error" sx={{ fontSize: '0.8125rem', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {row.lastError}
        </Typography>
      ),
    },
    {
      id: 'actions',
      label: '',
      sortable: false,
      render: (row) => (
        <Tooltip title="Manual Retry">
          <span>
            <IconButton
              size="small"
              color="primary"
              disabled={row.status === 'exhausted' || retryMutation.isPending}
              onClick={(e) => { e.stopPropagation(); retryMutation.mutate(row.id); }}
            >
              <ReplayIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      ),
    },
  ];

  if (isLoading) return <LoadingScreen />;
  if (error) return <EmptyState title="Failed to load" description={error.message} />;

  return (
    <Box>
      <PageHeader
        title="Retry Queue"
        subtitle="Monitor and manage failed message deliveries"
        breadcrumbs={[{ label: 'Dashboard', href: '/' }, { label: 'Retry Queue' }]}
        extra={
          <FormControl size="small" sx={{ minWidth: 130 }}>
            <InputLabel>Status</InputLabel>
            <Select
              value={filters.status || ''}
              label="Status"
              onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined, page: 1 })}
            >
              <MenuItem value="">All</MenuItem>
              <MenuItem value="pending">Pending</MenuItem>
              <MenuItem value="retrying">Retrying</MenuItem>
              <MenuItem value="exhausted">Exhausted</MenuItem>
            </Select>
          </FormControl>
        }
      />

      {(data?.data?.length || 0) === 0 ? (
        <EmptyState title="Retry queue is empty" description="No messages are currently in the retry queue." />
      ) : (
        <DataTable<RetryItem>
          columns={columns}
          data={data?.data || []}
          total={data?.total || 0}
          page={(filters.page || 1) - 1}
          pageSize={filters.pageSize || 10}
          onPageChange={(p) => setFilters({ ...filters, page: p + 1 })}
          onPageSizeChange={(s) => setFilters({ ...filters, pageSize: s, page: 1 })}
          showSearch={false}
        />
      )}
    </Box>
  );
}
