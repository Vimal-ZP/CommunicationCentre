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
  Tooltip,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useApiQuery, useApiMutation } from '@/hooks/useApi';
import { tenantsApi, CreateTenantPayload, UpdateTenantPayload } from '@/api/tenants';
import { Tenant, PaginatedResponse } from '@/types';
import DataTable, { Column } from '@/components/DataTable';
import StatusBadge from '@/components/StatusBadge';
import PageHeader from '@/components/PageHeader';
import LoadingScreen from '@/components/LoadingScreen';
import EmptyState from '@/components/EmptyState';
import ConfirmDialog from '@/components/ConfirmDialog';
import { format } from 'date-fns';

const tenantSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  slug: z.string().min(1, 'Slug is required').max(50).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
});

type TenantFormData = z.infer<typeof tenantSchema>;

export default function TenantsPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');

  const { data, isLoading, error } = useApiQuery<PaginatedResponse<Tenant>>(
    ['tenants', String(page), String(pageSize), search],
    () => tenantsApi.list({ page: page + 1, pageSize, search: search || undefined }),
  );

  const createMutation = useApiMutation<Tenant, CreateTenantPayload>(
    (payload) => tenantsApi.create(payload),
    { successMessage: 'Tenant created', invalidateKeys: [['tenants']] },
  );

  const updateMutation = useApiMutation(
    ({ id, payload }: { id: string; payload: UpdateTenantPayload }) => tenantsApi.update(id, payload),
    { successMessage: 'Tenant updated', invalidateKeys: [['tenants']] },
  );

  const deleteMutation = useApiMutation(
    (id: string) => tenantsApi.delete(id),
    { successMessage: 'Tenant deleted', invalidateKeys: [['tenants']] },
  );

  const { control, handleSubmit, reset, setValue, formState: { errors } } = useForm<TenantFormData>({
    resolver: zodResolver(tenantSchema),
    defaultValues: { name: '', slug: '' },
  });

  const openCreate = () => {
    setEditingTenant(null);
    reset({ name: '', slug: '' });
    setDialogOpen(true);
  };

  const openEdit = (tenant: Tenant) => {
    setEditingTenant(tenant);
    setValue('name', tenant.name);
    setValue('slug', tenant.slug);
    setDialogOpen(true);
  };

  const onSubmit = async (formData: TenantFormData) => {
    if (editingTenant) {
      await updateMutation.mutateAsync({ id: editingTenant.id, payload: formData });
    } else {
      await createMutation.mutateAsync(formData);
    }
    setDialogOpen(false);
    setEditingTenant(null);
    reset();
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await deleteMutation.mutateAsync(deleteId);
    setDeleteId(null);
  };

  const columns: Column<Tenant>[] = [
    { id: 'name', label: 'Name', minWidth: 180 },
    { id: 'slug', label: 'Slug', minWidth: 140, render: (row) => <Box component="span" sx={{ fontFamily: 'monospace' }}>{row.slug}</Box> },
    { id: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    { id: 'createdAt', label: 'Created', render: (row) => format(new Date(row.createdAt), 'MMM dd, yyyy') },
    {
      id: 'actions',
      label: '',
      sortable: false,
      align: 'right',
      render: (row) => (
        <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'flex-end' }}>
          <Tooltip title="Edit">
            <IconButton size="small" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete">
            <IconButton size="small" color="error" onClick={(e) => { e.stopPropagation(); setDeleteId(row.id); }}>
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];

  if (isLoading) return <LoadingScreen />;
  if (error) return <EmptyState title="Failed to load" description={error.message} />;

  return (
    <Box>
      <PageHeader
        title="Tenants"
        subtitle="Manage multi-tenant organizations"
        breadcrumbs={[{ label: 'Dashboard', href: '/' }, { label: 'Tenants' }]}
        actionLabel="Create Tenant"
        onAction={openCreate}
      />

      {(data?.data?.length || 0) === 0 && !search ? (
        <EmptyState title="No tenants yet" description="Create your first tenant to get started." actionLabel="Create Tenant" onAction={openCreate} />
      ) : (
        <DataTable<Tenant>
          columns={columns}
          data={data?.data || []}
          total={data?.total || 0}
          page={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(s) => { setPageSize(s); setPage(0); }}
          onSearch={setSearch}
          searchPlaceholder="Search tenants..."
        />
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogTitle>{editingTenant ? 'Edit Tenant' : 'Create Tenant'}</DialogTitle>
          <DialogContent sx={{ pt: '16px !important' }}>
            <Stack spacing={2.5}>
              <Controller name="name" control={control} render={({ field }) => (
                <TextField {...field} label="Tenant Name" fullWidth error={!!errors.name} helperText={errors.name?.message} />
              )} />
              <Controller name="slug" control={control} render={({ field }) => (
                <TextField
                  {...field}
                  label="Slug"
                  fullWidth
                  error={!!errors.slug}
                  helperText={errors.slug?.message || 'Lowercase letters, numbers, and hyphens only'}
                  disabled={!!editingTenant}
                />
              )} />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => { setDialogOpen(false); reset(); }}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={createMutation.isPending || updateMutation.isPending}>
              {(createMutation.isPending || updateMutation.isPending) ? 'Saving...' : editingTenant ? 'Update' : 'Create'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <ConfirmDialog
        open={!!deleteId}
        title="Delete Tenant"
        message="Are you sure you want to delete this tenant? This action cannot be undone and will remove all associated data."
        confirmLabel="Delete"
        confirmColor="error"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
        isLoading={deleteMutation.isPending}
      />
    </Box>
  );
}
