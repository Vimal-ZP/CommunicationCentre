import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Stack,
} from '@mui/material';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useApiQuery, useApiMutation } from '@/hooks/useApi';
import { templatesApi, CreateTemplatePayload, TemplateFilters } from '@/api/templates';
import { Template, PaginatedResponse, ChannelType, TemplateStatus } from '@/types';
import DataTable, { Column } from '@/components/DataTable';
import StatusBadge from '@/components/StatusBadge';
import PageHeader from '@/components/PageHeader';
import LoadingScreen from '@/components/LoadingScreen';
import EmptyState from '@/components/EmptyState';
import { format } from 'date-fns';

const templateSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  channel: z.enum(['email', 'sms', 'push', 'whatsapp', 'in_app', 'webhook']),
  category: z.string().min(1, 'Category is required'),
  content: z.string().min(1, 'Content is required'),
  variables: z.string().optional(),
});

type TemplateFormData = z.infer<typeof templateSchema>;

export default function TemplatesPage() {
  const navigate = useNavigate();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [filters, setFilters] = useState<TemplateFilters>({ page: 1, pageSize: 10 });

  const { data, isLoading, error } = useApiQuery<PaginatedResponse<Template>>(
    ['templates', JSON.stringify(filters)],
    () => templatesApi.list(filters),
  );

  const createMutation = useApiMutation<Template, CreateTemplatePayload>(
    (payload) => templatesApi.create(payload),
    { successMessage: 'Template created successfully', invalidateKeys: [['templates']] },
  );

  const { control, handleSubmit, reset, formState: { errors } } = useForm<TemplateFormData>({
    resolver: zodResolver(templateSchema),
    defaultValues: { name: '', channel: 'email', category: '', content: '', variables: '' },
  });

  const onSubmit = async (formData: TemplateFormData) => {
    const variables = formData.variables?.split(',').map((v) => v.trim()).filter(Boolean) || [];
    await createMutation.mutateAsync({ ...formData, variables });
    setDialogOpen(false);
    reset();
  };

  const columns: Column<Template>[] = [
    { id: 'name', label: 'Name', minWidth: 200 },
    {
      id: 'channel',
      label: 'Channel',
      render: (row) => <Chip label={row.channel.toUpperCase()} size="small" variant="outlined" />,
    },
    { id: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    { id: 'category', label: 'Category', minWidth: 120 },
    {
      id: 'updatedAt',
      label: 'Updated',
      render: (row) => format(new Date(row.updatedAt), 'MMM dd, yyyy'),
    },
  ];

  if (isLoading) return <LoadingScreen />;

  if (error) {
    return (
      <Box>
        <PageHeader title="Templates" subtitle="Manage message templates" />
        <EmptyState title="Failed to load templates" description={error.message} />
      </Box>
    );
  }

  const templates = data?.data || [];
  const total = data?.total || 0;

  return (
    <Box>
      <PageHeader
        title="Templates"
        subtitle="Manage message templates across all channels"
        breadcrumbs={[{ label: 'Dashboard', href: '/' }, { label: 'Templates' }]}
        actionLabel="Create Template"
        onAction={() => setDialogOpen(true)}
        extra={
          <Stack direction="row" spacing={1}>
            <FormControl size="small" sx={{ minWidth: 120 }}>
              <InputLabel>Channel</InputLabel>
              <Select
                value={filters.channel || ''}
                label="Channel"
                onChange={(e) => setFilters({ ...filters, channel: e.target.value || undefined, page: 1 })}
              >
                <MenuItem value="">All</MenuItem>
                {(['email', 'sms', 'push', 'whatsapp', 'in_app', 'webhook'] as ChannelType[]).map((ch) => (
                  <MenuItem key={ch} value={ch}>{ch.toUpperCase()}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 120 }}>
              <InputLabel>Status</InputLabel>
              <Select
                value={filters.status || ''}
                label="Status"
                onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined, page: 1 })}
              >
                <MenuItem value="">All</MenuItem>
                {(['draft', 'in_review', 'approved', 'rejected', 'archived'] as TemplateStatus[]).map((s) => (
                  <MenuItem key={s} value={s}>{s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Stack>
        }
      />

      {templates.length === 0 && !filters.search ? (
        <EmptyState
          title="No templates yet"
          description="Create your first message template to get started."
          actionLabel="Create Template"
          onAction={() => setDialogOpen(true)}
        />
      ) : (
        <DataTable<Template>
          columns={columns}
          data={templates}
          total={total}
          page={(filters.page || 1) - 1}
          pageSize={filters.pageSize || 10}
          onPageChange={(p) => setFilters({ ...filters, page: p + 1 })}
          onPageSizeChange={(s) => setFilters({ ...filters, pageSize: s, page: 1 })}
          onSearch={(q) => setFilters({ ...filters, search: q, page: 1 })}
          onRowClick={(row) => navigate(`/templates/${row.id}`)}
          searchPlaceholder="Search templates..."
        />
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogTitle>Create Template</DialogTitle>
          <DialogContent sx={{ pt: '16px !important' }}>
            <Stack spacing={2.5}>
              <Controller
                name="name"
                control={control}
                render={({ field }) => (
                  <TextField {...field} label="Template Name" fullWidth error={!!errors.name} helperText={errors.name?.message} />
                )}
              />
              <Controller
                name="channel"
                control={control}
                render={({ field }) => (
                  <FormControl fullWidth>
                    <InputLabel>Channel</InputLabel>
                    <Select {...field} label="Channel">
                      <MenuItem value="email">Email</MenuItem>
                      <MenuItem value="sms">SMS</MenuItem>
                      <MenuItem value="push">Push</MenuItem>
                      <MenuItem value="whatsapp">WhatsApp</MenuItem>
                      <MenuItem value="in_app">In-App</MenuItem>
                      <MenuItem value="webhook">Webhook</MenuItem>
                    </Select>
                  </FormControl>
                )}
              />
              <Controller
                name="category"
                control={control}
                render={({ field }) => (
                  <TextField {...field} label="Category" fullWidth error={!!errors.category} helperText={errors.category?.message} />
                )}
              />
              <Controller
                name="content"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Content"
                    fullWidth
                    multiline
                    rows={6}
                    error={!!errors.content}
                    helperText={errors.content?.message}
                    placeholder="Use {{variable}} for dynamic content"
                  />
                )}
              />
              <Controller
                name="variables"
                control={control}
                render={({ field }) => (
                  <TextField {...field} label="Variables (comma-separated)" fullWidth placeholder="name, email, code" />
                )}
              />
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
    </Box>
  );
}
