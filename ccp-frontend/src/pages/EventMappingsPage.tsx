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
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Typography,
  Divider,
  Chip,
  Tooltip,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import RemoveCircleIcon from '@mui/icons-material/RemoveCircle';
import { useForm, Controller, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useApiQuery, useApiMutation } from '@/hooks/useApi';
import { eventsApi, CreateEventMappingPayload } from '@/api/events';
import { EventMapping, PaginatedResponse, ChannelType } from '@/types';
import DataTable, { Column } from '@/components/DataTable';
import StatusBadge from '@/components/StatusBadge';
import PageHeader from '@/components/PageHeader';
import LoadingScreen from '@/components/LoadingScreen';
import EmptyState from '@/components/EmptyState';
import ConfirmDialog from '@/components/ConfirmDialog';

const CHANNELS: ChannelType[] = ['email', 'sms', 'push', 'whatsapp', 'in_app', 'webhook'];

const mappingSchema = z.object({
  eventName: z.string().min(1, 'Event name is required'),
  description: z.string().min(1, 'Description is required'),
  channelMappings: z.array(
    z.object({
      channel: z.enum(['email', 'sms', 'push', 'whatsapp', 'in_app', 'webhook']),
      templateId: z.string().min(1, 'Template ID is required'),
    }),
  ).min(1, 'At least one channel mapping is required'),
});

type MappingFormData = z.infer<typeof mappingSchema>;

export default function EventMappingsPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');

  const { data, isLoading, error } = useApiQuery<PaginatedResponse<EventMapping>>(
    ['event-mappings', String(page), String(pageSize), search],
    () => eventsApi.listMappings({ page: page + 1, pageSize, search: search || undefined }),
  );

  const createMutation = useApiMutation<EventMapping, CreateEventMappingPayload>(
    (payload) => eventsApi.createMapping(payload),
    { successMessage: 'Event mapping created', invalidateKeys: [['event-mappings']] },
  );

  const deleteMutation = useApiMutation(
    (id: string) => eventsApi.deleteMapping(id),
    { successMessage: 'Event mapping deleted', invalidateKeys: [['event-mappings']] },
  );

  const { control, handleSubmit, reset, formState: { errors } } = useForm<MappingFormData>({
    resolver: zodResolver(mappingSchema),
    defaultValues: {
      eventName: '',
      description: '',
      channelMappings: [{ channel: 'email', templateId: '' }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'channelMappings' });

  const onSubmit = async (formData: MappingFormData) => {
    await createMutation.mutateAsync(formData);
    setDialogOpen(false);
    reset();
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await deleteMutation.mutateAsync(deleteId);
    setDeleteId(null);
  };

  const columns: Column<EventMapping>[] = [
    { id: 'eventName', label: 'Event Name', minWidth: 180, render: (row) => <Typography fontWeight={600} variant="body2">{row.eventName}</Typography> },
    { id: 'description', label: 'Description', minWidth: 200 },
    {
      id: 'channelMappings',
      label: 'Channels',
      render: (row) => (
        <Stack direction="row" spacing={0.5} flexWrap="wrap">
          {row.channelMappings.map((cm, i) => (
            <Chip key={i} label={cm.channel.toUpperCase()} size="small" variant="outlined" />
          ))}
        </Stack>
      ),
    },
    {
      id: 'isActive',
      label: 'Status',
      render: (row) => <StatusBadge status={row.isActive ? 'active' : 'inactive'} />,
    },
    {
      id: 'actions',
      label: '',
      sortable: false,
      align: 'right',
      render: (row) => (
        <Tooltip title="Delete">
          <IconButton size="small" color="error" onClick={(e) => { e.stopPropagation(); setDeleteId(row.id); }}>
            <DeleteIcon fontSize="small" />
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
        title="Event Mappings"
        subtitle="Map business events to notification channels and templates"
        breadcrumbs={[{ label: 'Dashboard', href: '/' }, { label: 'Event Mappings' }]}
        actionLabel="Create Mapping"
        onAction={() => { reset(); setDialogOpen(true); }}
      />

      {(data?.data?.length || 0) === 0 && !search ? (
        <EmptyState
          title="No event mappings"
          description="Create an event mapping to route events to notification channels."
          actionLabel="Create Mapping"
          onAction={() => setDialogOpen(true)}
        />
      ) : (
        <DataTable<EventMapping>
          columns={columns}
          data={data?.data || []}
          total={data?.total || 0}
          page={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(s) => { setPageSize(s); setPage(0); }}
          onSearch={setSearch}
          searchPlaceholder="Search events..."
        />
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogTitle>Create Event Mapping</DialogTitle>
          <DialogContent sx={{ pt: '16px !important' }}>
            <Stack spacing={2.5}>
              <Controller name="eventName" control={control} render={({ field }) => (
                <TextField {...field} label="Event Name" fullWidth error={!!errors.eventName} helperText={errors.eventName?.message} placeholder="e.g., user.registered" />
              )} />
              <Controller name="description" control={control} render={({ field }) => (
                <TextField {...field} label="Description" fullWidth multiline rows={2} error={!!errors.description} helperText={errors.description?.message} />
              )} />

              <Divider />
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="subtitle2" fontWeight={600}>Channel Mappings</Typography>
                <Button size="small" startIcon={<AddIcon />} onClick={() => append({ channel: 'email', templateId: '' })}>
                  Add Channel
                </Button>
              </Box>

              {fields.map((field, idx) => (
                <Stack key={field.id} direction="row" spacing={1.5} alignItems="flex-start">
                  <Controller
                    name={`channelMappings.${idx}.channel`}
                    control={control}
                    render={({ field: f }) => (
                      <FormControl size="small" sx={{ minWidth: 140 }}>
                        <InputLabel>Channel</InputLabel>
                        <Select {...f} label="Channel">
                          {CHANNELS.map((ch) => <MenuItem key={ch} value={ch}>{ch.toUpperCase()}</MenuItem>)}
                        </Select>
                      </FormControl>
                    )}
                  />
                  <Controller
                    name={`channelMappings.${idx}.templateId`}
                    control={control}
                    render={({ field: f }) => (
                      <TextField
                        {...f}
                        size="small"
                        label="Template ID"
                        fullWidth
                        error={!!errors.channelMappings?.[idx]?.templateId}
                        helperText={errors.channelMappings?.[idx]?.templateId?.message}
                      />
                    )}
                  />
                  {fields.length > 1 && (
                    <IconButton size="small" color="error" onClick={() => remove(idx)} sx={{ mt: 0.5 }}>
                      <RemoveCircleIcon />
                    </IconButton>
                  )}
                </Stack>
              ))}
              {errors.channelMappings?.root && (
                <Typography color="error" variant="caption">{errors.channelMappings.root.message}</Typography>
              )}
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
        open={!!deleteId}
        title="Delete Event Mapping"
        message="Are you sure? Events will no longer trigger notifications for this mapping."
        confirmLabel="Delete"
        confirmColor="error"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
        isLoading={deleteMutation.isPending}
      />
    </Box>
  );
}
