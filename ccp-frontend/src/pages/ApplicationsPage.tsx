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
  Checkbox,
  ListItemText,
  OutlinedInput,
  Alert,
  Typography,
  IconButton,
  Tooltip,
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import RefreshIcon from '@mui/icons-material/Refresh';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useApiQuery, useApiMutation } from '@/hooks/useApi';
import { applicationsApi, CreateApplicationPayload } from '@/api/applications';
import { Application, PaginatedResponse, ChannelType } from '@/types';
import DataTable, { Column } from '@/components/DataTable';
import StatusBadge from '@/components/StatusBadge';
import PageHeader from '@/components/PageHeader';
import LoadingScreen from '@/components/LoadingScreen';
import EmptyState from '@/components/EmptyState';
import ConfirmDialog from '@/components/ConfirmDialog';
import { useSnackbar } from 'notistack';

const CHANNELS: ChannelType[] = ['email', 'sms', 'push', 'whatsapp', 'in_app', 'webhook'];

const appSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  description: z.string().min(1, 'Description is required'),
  allowedChannels: z.array(z.string()).min(1, 'Select at least one channel'),
});

type AppFormData = z.infer<typeof appSchema>;

export default function ApplicationsPage() {
  const { enqueueSnackbar } = useSnackbar();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [secretDialog, setSecretDialog] = useState<{ apiKey: string; apiSecret: string } | null>(null);
  const [regenerateId, setRegenerateId] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');

  const { data, isLoading, error } = useApiQuery<PaginatedResponse<Application>>(
    ['applications', String(page), String(pageSize), search],
    () => applicationsApi.list({ page: page + 1, pageSize, search: search || undefined }),
  );

  const createMutation = useApiMutation<Application & { apiSecret: string }, CreateApplicationPayload>(
    (payload) => applicationsApi.create(payload),
    { successMessage: 'Application created', invalidateKeys: [['applications']] },
  );

  const regenerateMutation = useApiMutation(
    (id: string) => applicationsApi.regenerateKey(id),
    { successMessage: 'API key regenerated', invalidateKeys: [['applications']] },
  );

  const { control, handleSubmit, reset, formState: { errors } } = useForm<AppFormData>({
    resolver: zodResolver(appSchema),
    defaultValues: { name: '', description: '', allowedChannels: [] },
  });

  const onSubmit = async (formData: AppFormData) => {
    const result = await createMutation.mutateAsync(formData);
    setDialogOpen(false);
    reset();
    setSecretDialog({ apiKey: result.apiKey, apiSecret: result.apiSecret || '' });
  };

  const handleRegenerate = async () => {
    if (!regenerateId) return;
    const result = await regenerateMutation.mutateAsync(regenerateId);
    setRegenerateId(null);
    setSecretDialog(result);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    enqueueSnackbar('Copied to clipboard', { variant: 'info' });
  };

  const maskKey = (key: string) => key ? `${key.substring(0, 8)}...${key.substring(key.length - 4)}` : '••••••••';

  const columns: Column<Application>[] = [
    { id: 'name', label: 'Name', minWidth: 180 },
    { id: 'description', label: 'Description', minWidth: 200 },
    {
      id: 'apiKey',
      label: 'API Key',
      render: (row) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, fontFamily: 'monospace', fontSize: '0.8125rem' }}>
          {maskKey(row.apiKey)}
          <Tooltip title="Copy full key">
            <IconButton size="small" onClick={(e) => { e.stopPropagation(); copyToClipboard(row.apiKey); }}>
              <ContentCopyIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
    {
      id: 'allowedChannels',
      label: 'Channels',
      render: (row) => (
        <Stack direction="row" spacing={0.5} flexWrap="wrap">
          {row.allowedChannels.map((ch) => (
            <StatusBadge key={ch} status={ch} />
          ))}
        </Stack>
      ),
    },
    { id: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      id: 'actions',
      label: '',
      sortable: false,
      render: (row) => (
        <Tooltip title="Regenerate API Key">
          <IconButton size="small" onClick={(e) => { e.stopPropagation(); setRegenerateId(row.id); }}>
            <RefreshIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      ),
    },
  ];

  if (isLoading) return <LoadingScreen />;
  if (error) return <EmptyState title="Failed to load" description={error.message} />;

  return (
    <Box>
      <PageHeader
        title="Applications"
        subtitle="Manage API applications and keys"
        breadcrumbs={[{ label: 'Dashboard', href: '/' }, { label: 'Applications' }]}
        actionLabel="Create Application"
        onAction={() => setDialogOpen(true)}
      />

      {(data?.data?.length || 0) === 0 && !search ? (
        <EmptyState
          title="No applications yet"
          description="Create an application to get API access."
          actionLabel="Create Application"
          onAction={() => setDialogOpen(true)}
        />
      ) : (
        <DataTable<Application>
          columns={columns}
          data={data?.data || []}
          total={data?.total || 0}
          page={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(s) => { setPageSize(s); setPage(0); }}
          onSearch={setSearch}
          searchPlaceholder="Search applications..."
        />
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogTitle>Create Application</DialogTitle>
          <DialogContent sx={{ pt: '16px !important' }}>
            <Stack spacing={2.5}>
              <Controller name="name" control={control} render={({ field }) => (
                <TextField {...field} label="Application Name" fullWidth error={!!errors.name} helperText={errors.name?.message} />
              )} />
              <Controller name="description" control={control} render={({ field }) => (
                <TextField {...field} label="Description" fullWidth multiline rows={3} error={!!errors.description} helperText={errors.description?.message} />
              )} />
              <Controller name="allowedChannels" control={control} render={({ field }) => (
                <FormControl fullWidth error={!!errors.allowedChannels}>
                  <InputLabel>Allowed Channels</InputLabel>
                  <Select
                    {...field}
                    multiple
                    input={<OutlinedInput label="Allowed Channels" />}
                    renderValue={(selected) => (selected as string[]).map((s) => s.toUpperCase()).join(', ')}
                  >
                    {CHANNELS.map((ch) => (
                      <MenuItem key={ch} value={ch}>
                        <Checkbox checked={(field.value as string[]).includes(ch)} />
                        <ListItemText primary={ch.toUpperCase()} />
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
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

      <Dialog open={!!secretDialog} onClose={() => setSecretDialog(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Application Credentials</DialogTitle>
        <DialogContent>
          <Alert severity="warning" sx={{ mb: 2 }}>
            Save these credentials now. The API secret will not be shown again.
          </Alert>
          <Stack spacing={2}>
            <Box>
              <Typography variant="body2" color="text.secondary" gutterBottom>API Key</Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1.5, bgcolor: 'background.default', borderRadius: 1, fontFamily: 'monospace', fontSize: '0.8125rem' }}>
                {secretDialog?.apiKey}
                <IconButton size="small" onClick={() => copyToClipboard(secretDialog?.apiKey || '')}>
                  <ContentCopyIcon fontSize="small" />
                </IconButton>
              </Box>
            </Box>
            <Box>
              <Typography variant="body2" color="text.secondary" gutterBottom>API Secret</Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1.5, bgcolor: 'background.default', borderRadius: 1, fontFamily: 'monospace', fontSize: '0.8125rem' }}>
                {secretDialog?.apiSecret}
                <IconButton size="small" onClick={() => copyToClipboard(secretDialog?.apiSecret || '')}>
                  <ContentCopyIcon fontSize="small" />
                </IconButton>
              </Box>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button variant="contained" onClick={() => setSecretDialog(null)}>Done</Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={!!regenerateId}
        title="Regenerate API Key"
        message="This will invalidate the current API key. Any applications using the old key will stop working. Are you sure?"
        confirmLabel="Regenerate"
        confirmColor="warning"
        onConfirm={handleRegenerate}
        onCancel={() => setRegenerateId(null)}
        isLoading={regenerateMutation.isPending}
      />
    </Box>
  );
}
