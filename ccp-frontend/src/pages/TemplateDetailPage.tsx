import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Chip,
  Button,
  Divider,
  List,
  ListItem,
  ListItemText,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Stack,
  Paper,
  Alert,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddIcon from '@mui/icons-material/Add';
import CheckIcon from '@mui/icons-material/Check';
import { useApiQuery, useApiMutation } from '@/hooks/useApi';
import { templatesApi } from '@/api/templates';
import { Template, TemplateVersion } from '@/types';
import StatusBadge from '@/components/StatusBadge';
import PageHeader from '@/components/PageHeader';
import LoadingScreen from '@/components/LoadingScreen';
import ConfirmDialog from '@/components/ConfirmDialog';
import { format } from 'date-fns';

export default function TemplateDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [versionDialogOpen, setVersionDialogOpen] = useState(false);
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [selectedVersionId, setSelectedVersionId] = useState<string>('');
  const [newContent, setNewContent] = useState('');
  const [newVariables, setNewVariables] = useState('');

  const { data: template, isLoading: templateLoading, error: templateError } = useApiQuery<Template>(
    ['template', id!],
    () => templatesApi.get(id!),
    { enabled: !!id },
  );

  const { data: versions, isLoading: versionsLoading } = useApiQuery<TemplateVersion[]>(
    ['template-versions', id!],
    () => templatesApi.getVersions(id!),
    { enabled: !!id },
  );

  const createVersionMutation = useApiMutation(
    (payload: { content: string; variables: string[] }) => templatesApi.createVersion(id!, payload),
    { successMessage: 'New version created', invalidateKeys: [['template-versions', id!]] },
  );

  const approveMutation = useApiMutation(
    (versionId: string) => templatesApi.approveVersion(id!, versionId),
    { successMessage: 'Version approved', invalidateKeys: [['template-versions', id!], ['template', id!]] },
  );

  const handleCreateVersion = async () => {
    const variables = newVariables.split(',').map((v) => v.trim()).filter(Boolean);
    await createVersionMutation.mutateAsync({ content: newContent, variables });
    setVersionDialogOpen(false);
    setNewContent('');
    setNewVariables('');
  };

  const handleApprove = async () => {
    await approveMutation.mutateAsync(selectedVersionId);
    setApproveDialogOpen(false);
    setSelectedVersionId('');
  };

  if (templateLoading || versionsLoading) return <LoadingScreen />;
  if (templateError) return <Alert severity="error">Failed to load template: {templateError.message}</Alert>;
  if (!template) return <Alert severity="warning">Template not found</Alert>;

  const renderPreview = (content: string) => {
    let preview = content;
    (template.variables || []).forEach((v) => {
      preview = preview.replace(new RegExp(`\\{\\{${v}\\}\\}`, 'g'), `[${v}]`);
    });
    return preview;
  };

  return (
    <Box>
      <PageHeader
        title={template.name}
        subtitle={`Channel: ${template.channel.toUpperCase()} | Version: ${template.currentVersion}`}
        breadcrumbs={[
          { label: 'Dashboard', href: '/' },
          { label: 'Templates', href: '/templates' },
          { label: template.name },
        ]}
        actionLabel="New Version"
        actionIcon={<AddIcon />}
        onAction={() => {
          setNewContent(template.content);
          setNewVariables((template.variables || []).join(', '));
          setVersionDialogOpen(true);
        }}
        extra={
          <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate('/templates')}>
            Back
          </Button>
        }
      />

      <Grid container spacing={3}>
        <Grid item xs={12} md={7}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6" fontWeight={600}>Template Details</Typography>
                <StatusBadge status={template.status} />
              </Box>
              <Divider sx={{ mb: 2 }} />
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Category</Typography>
                  <Typography variant="body1" fontWeight={500}>{template.category}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Channel</Typography>
                  <Chip label={template.channel.toUpperCase()} size="small" variant="outlined" />
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Created</Typography>
                  <Typography variant="body1">{format(new Date(template.createdAt), 'MMM dd, yyyy HH:mm')}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Updated</Typography>
                  <Typography variant="body1">{format(new Date(template.updatedAt), 'MMM dd, yyyy HH:mm')}</Typography>
                </Grid>
                <Grid item xs={12}>
                  <Typography variant="body2" color="text.secondary" gutterBottom>Variables</Typography>
                  <Stack direction="row" spacing={1} flexWrap="wrap">
                    {(template.variables || []).map((v) => (
                      <Chip key={v} label={`{{${v}}}`} size="small" sx={{ fontFamily: 'monospace' }} />
                    ))}
                    {(!template.variables || template.variables.length === 0) && (
                      <Typography variant="body2" color="text.secondary">No variables</Typography>
                    )}
                  </Stack>
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          <Card sx={{ mt: 3 }}>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>Template Preview</Typography>
              <Paper variant="outlined" sx={{ p: 2, backgroundColor: 'background.default', fontFamily: 'monospace', fontSize: '0.875rem', whiteSpace: 'pre-wrap' }}>
                {renderPreview(template.content)}
              </Paper>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={5}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>Version History</Typography>
              <Divider sx={{ mb: 1 }} />
              {(!versions || versions.length === 0) ? (
                <Typography color="text.secondary" sx={{ py: 2 }}>No versions recorded</Typography>
              ) : (
                <List disablePadding>
                  {versions.map((ver) => (
                    <ListItem
                      key={ver.id}
                      divider
                      secondaryAction={
                        ver.status === 'in_review' ? (
                          <Button
                            size="small"
                            variant="outlined"
                            color="success"
                            startIcon={<CheckIcon />}
                            onClick={() => {
                              setSelectedVersionId(ver.id);
                              setApproveDialogOpen(true);
                            }}
                          >
                            Approve
                          </Button>
                        ) : null
                      }
                    >
                      <ListItemText
                        primary={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography variant="body2" fontWeight={600}>v{ver.version}</Typography>
                            <StatusBadge status={ver.status} />
                          </Box>
                        }
                        secondary={
                          <Typography variant="caption" color="text.secondary">
                            {format(new Date(ver.createdAt), 'MMM dd, yyyy HH:mm')}
                            {ver.approvedBy && ` — Approved by ${ver.approvedBy}`}
                          </Typography>
                        }
                      />
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Dialog open={versionDialogOpen} onClose={() => setVersionDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create New Version</DialogTitle>
        <DialogContent sx={{ pt: '16px !important' }}>
          <Stack spacing={2.5}>
            <TextField
              label="Content"
              fullWidth
              multiline
              rows={8}
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="Use {{variable}} for dynamic content"
            />
            <TextField
              label="Variables (comma-separated)"
              fullWidth
              value={newVariables}
              onChange={(e) => setNewVariables(e.target.value)}
              placeholder="name, email, code"
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setVersionDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCreateVersion} disabled={createVersionMutation.isPending || !newContent}>
            {createVersionMutation.isPending ? 'Creating...' : 'Create Version'}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={approveDialogOpen}
        title="Approve Version"
        message="Are you sure you want to approve this version? It will become the active template version."
        confirmLabel="Approve"
        onConfirm={handleApprove}
        onCancel={() => setApproveDialogOpen(false)}
        isLoading={approveMutation.isPending}
      />
    </Box>
  );
}
