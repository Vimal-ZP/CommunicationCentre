import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Stack, FormControl, InputLabel, Select, MenuItem, TextField } from '@mui/material';
import { useApiQuery } from '@/hooks/useApi';
import { messagesApi, MessageFilters } from '@/api/messages';
import { Message, PaginatedResponse, ChannelType, MessageStatus, Priority } from '@/types';
import DataTable, { Column } from '@/components/DataTable';
import StatusBadge from '@/components/StatusBadge';
import PageHeader from '@/components/PageHeader';
import LoadingScreen from '@/components/LoadingScreen';
import EmptyState from '@/components/EmptyState';
import { format } from 'date-fns';

const STATUSES: MessageStatus[] = ['queued', 'processing', 'sent', 'delivered', 'failed', 'bounced'];
const CHANNELS: ChannelType[] = ['email', 'sms', 'push', 'whatsapp', 'in_app', 'webhook'];
const PRIORITIES: Priority[] = ['low', 'normal', 'high', 'critical'];

export default function MessagesPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<MessageFilters>({ page: 1, pageSize: 10 });

  const { data, isLoading, error } = useApiQuery<PaginatedResponse<Message>>(
    ['messages', JSON.stringify(filters)],
    () => messagesApi.list(filters),
  );

  const columns: Column<Message>[] = [
    {
      id: 'recipient',
      label: 'Recipient',
      minWidth: 180,
      render: (row) => {
        const r = row.recipient as any;
        return typeof r === 'string' ? r : r?.to || '—';
      },
    },
    {
      id: 'channel',
      label: 'Channel',
      render: (row) => <StatusBadge status={row.channel} />,
    },
    {
      id: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      id: 'priority',
      label: 'Priority',
      render: (row) => <StatusBadge status={row.priority} />,
    },
    {
      id: 'createdAt',
      label: 'Created',
      render: (row) => format(new Date(row.createdAt), 'MMM dd, yyyy HH:mm'),
    },
  ];

  if (isLoading) return <LoadingScreen />;
  if (error) return <EmptyState title="Failed to load" description={error.message} />;

  return (
    <Box>
      <PageHeader
        title="Messages"
        subtitle="View message delivery logs"
        breadcrumbs={[{ label: 'Dashboard', href: '/' }, { label: 'Messages' }]}
        extra={
          <Stack direction="row" spacing={1} flexWrap="wrap">
            <FormControl size="small" sx={{ minWidth: 110 }}>
              <InputLabel>Status</InputLabel>
              <Select value={filters.status || ''} label="Status" onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined, page: 1 })}>
                <MenuItem value="">All</MenuItem>
                {STATUSES.map((s) => <MenuItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 110 }}>
              <InputLabel>Channel</InputLabel>
              <Select value={filters.channel || ''} label="Channel" onChange={(e) => setFilters({ ...filters, channel: e.target.value || undefined, page: 1 })}>
                <MenuItem value="">All</MenuItem>
                {CHANNELS.map((ch) => <MenuItem key={ch} value={ch}>{ch.toUpperCase()}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 110 }}>
              <InputLabel>Priority</InputLabel>
              <Select value={filters.priority || ''} label="Priority" onChange={(e) => setFilters({ ...filters, priority: e.target.value || undefined, page: 1 })}>
                <MenuItem value="">All</MenuItem>
                {PRIORITIES.map((p) => <MenuItem key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</MenuItem>)}
              </Select>
            </FormControl>
            <TextField
              size="small"
              type="date"
              label="From"
              InputLabelProps={{ shrink: true }}
              value={filters.startDate || ''}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value || undefined, page: 1 })}
            />
            <TextField
              size="small"
              type="date"
              label="To"
              InputLabelProps={{ shrink: true }}
              value={filters.endDate || ''}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value || undefined, page: 1 })}
            />
          </Stack>
        }
      />

      {(data?.data?.length || 0) === 0 ? (
        <EmptyState title="No messages found" description="Messages will appear here once they are sent." />
      ) : (
        <DataTable<Message>
          columns={columns}
          data={data?.data || []}
          total={data?.total || 0}
          page={(filters.page || 1) - 1}
          pageSize={filters.pageSize || 10}
          onPageChange={(p) => setFilters({ ...filters, page: p + 1 })}
          onPageSizeChange={(s) => setFilters({ ...filters, pageSize: s, page: 1 })}
          onSearch={(q) => setFilters({ ...filters, search: q, page: 1 })}
          onRowClick={(row) => navigate(`/messages/${row.id}`)}
          searchPlaceholder="Search by recipient..."
        />
      )}
    </Box>
  );
}
