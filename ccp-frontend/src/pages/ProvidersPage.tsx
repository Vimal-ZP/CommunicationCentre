import React, { useState } from 'react';
import {
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Stack,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  FormControlLabel,
} from '@mui/material';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useApiQuery, useApiMutation } from '@/hooks/useApi';
import { providersApi, CreateProviderPayload } from '@/api/providers';
import { Provider, PaginatedResponse, ChannelType } from '@/types';
import DataTable, { Column } from '@/components/DataTable';
import StatusBadge from '@/components/StatusBadge';
import PageHeader from '@/components/PageHeader';
import LoadingScreen from '@/components/LoadingScreen';
import EmptyState from '@/components/EmptyState';
import ConfirmDialog from '@/components/ConfirmDialog';

const CHANNELS: ChannelType[] = ['email', 'sms', 'push', 'whatsapp', 'in_app', 'webhook'];

const providerSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  channel: z.enum(['email', 'sms', 'push', 'whatsapp', 'in_app', 'webhook']),
  type: z.string().min(1, 'Type is required'),
  priority: z.coerce.number().min(1).max(100),
});

type ProviderFormData = z.infer<typeof providerSchema>;

export default function ProvidersPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [toggleId, setToggleId] = useState<{ id: string; active: boolean } | null>(null);
  const [channelFilter, setChannelFilter] = useState<string>('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const { data, isLoading, error } = useApiQuery<PaginatedResponse<Provider>>(
    ['providers', channelFilter, String(page), String(pageSize)],
    () => providersApi.list({ page: page + 1, pageSize, channel: channelFilter || undefined }),
  );

  const createMutation = useApiMutation<Provider, CreateProviderPayload>(
    (payload) => providersApi.create(payload),
    { successMessage: 'Provider created', invalidateKeys: [['providers']] },
  );

  const updateMutation = useApiMutation(
    ({ id, status }: { id: string; status: 'active' | 'inactive' }) => providersApi.update(id, { status }),
    { successMessage: 'Provider updated', invalidateKeys: [['providers']] },
  );

  const { control, handleSubmit, reset, formState: { errors } } = useForm<ProviderFormData>({
    resolver: zodResolver(providerSchema),
    defaultValues: { name: '', channel: 'email', type: '', priority: 1 },
  });

  const onSubmit = async (formData: ProviderFormData) => {
    await createMutation.mutateAsync({ ...formData, config: {} });
    setDialogOpen(false);
    reset();
  };

  const handleToggle = async () => {
    if (!toggleId) return;
    await updateMutation.mutateAsync({ id: toggleId.id, status: toggleId.active ? 'inactive' : 'active' });
    setToggleId(null);
  };

  const columns: Column<Provider>[] = [
    { id: 'name', label: 'Name', minWidth: 160 },
    { id: 'channel', label: 'Channel', render: (row) => <StatusBadge status={row.channel} /> },
    { id: 'type', label: 'Type', minWidth: 120 },
    { id: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      id: 'successRate',
      label: 'Success Rate',
      render: (row) => (
        <Box sx={{ fontWeight: 600, color: row.successRate >= 95 ? 'success.main' : row.successRate >= 80 ? 'warning.main' : 'error.main' }}>
          {row.successRate.toFixed(1)}%
        </Box>
      ),
    },
    { id: 'priority', label: 'Priority', align: 'center' },
    {
      id: 'actions',
      label: '',
      sortable: false,
      render: (row) => (
        <FormControlLabel
          control={
            <Switch
              checked={row.status === 'active'}
              size="small"
              onClick={(e) => { e.stopPropagation(); setToggleId({ id: row.id, active: row.status === 'active' }); }}
            />
          }
          label=""
        />
      ),
    },
  ];

  if (isLoading) return <LoadingScreen />;
  if (error) return <EmptyState title="Failed to load" description={error.message} />;

  return (
    <Box>
      <PageHeader
        title="Providers"
        subtitle="Manage notification service providers"
        breadcrumbs={[{ label: 'Dashboard', href: '/' }, { label: 'Providers' }]}
        actionLabel="Add Provider"
        onAction={() => setDialogOpen(true)}
        extra={
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>Channel</InputLabel>
            <Select value={channelFilter} label="Channel" onChange={(e) => { setChannelFilter(e.target.value); setPage(0); }}>
              <MenuItem value="">All</MenuItem>
              {CHANNELS.map((ch) => <MenuItem key={ch} value={ch}>{ch.toUpperCase()}</MenuItem>)}
            </Select>
          </FormControl>
        }
      />

      {(data?.data?.length || 0) === 0 ? (
        <EmptyState title="No providers configured" description="Add a provider to start sending notifications." actionLabel="Add Provider" onAction={() => setDialogOpen(true)} />
      ) : (
        <DataTable<Provider>
          columns={columns}
          data={data?.data || []}
          total={data?.total || 0}
          page={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(s) => { setPageSize(s); setPage(0); }}
          showSearch={false}
        />
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogTitle>Add Provider</DialogTitle>
          <DialogContent sx={{ pt: '16px !important' }}>
            <Stack spacing={2.5}>
              <Controller name="name" control={control} render={({ field }) => (
                <TextField {...field} label="Provider Name" fullWidth error={!!errors.name} helperText={errors.name?.message} />
              )} />
              <Controller name="channel" control={control} render={({ field }) => (
                <FormControl fullWidth>
                  <InputLabel>Channel</InputLabel>
                  <Select {...field} label="Channel">
                    {CHANNELS.map((ch) => <MenuItem key={ch} value={ch}>{ch.toUpperCase()}</MenuItem>)}
                  </Select>
                </FormControl>
              )} />
              <Controller name="type" control={control} render={({ field }) => (
                <TextField {...field} label="Provider Type" fullWidth placeholder="e.g., SendGrid, Twilio, Firebase" error={!!errors.type} helperText={errors.type?.message} />
              )} />
              <Controller name="priority" control={control} render={({ field }) => (
                <TextField {...field} label="Priority (1-100)" fullWidth type="number" error={!!errors.priority} helperText={errors.priority?.message} />
              )} />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => { setDialogOpen(false); reset(); }}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Creating...' : 'Create'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <ConfirmDialog
        open={!!toggleId}
        title={toggleId?.active ? 'Deactivate Provider' : 'Activate Provider'}
        message={toggleId?.active ? 'This will stop routing messages through this provider.' : 'This will enable message routing through this provider.'}
        confirmLabel={toggleId?.active ? 'Deactivate' : 'Activate'}
        confirmColor={toggleId?.active ? 'error' : 'primary'}
        onConfirm={handleToggle}
        onCancel={() => setToggleId(null)}
        isLoading={updateMutation.isPending}
      />
    </Box>
  );
}
