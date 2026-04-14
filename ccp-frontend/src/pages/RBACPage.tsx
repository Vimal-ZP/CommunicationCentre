import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Stack,
  Checkbox,
  FormGroup,
  FormControlLabel,
  Divider,
  Avatar,
  Paper,
} from '@mui/material';
import SecurityIcon from '@mui/icons-material/Security';
import PersonIcon from '@mui/icons-material/Person';
import AddIcon from '@mui/icons-material/Add';
import { Role } from '@/types';
import PageHeader from '@/components/PageHeader';

const PERMISSIONS = [
  'templates:read',
  'templates:write',
  'templates:approve',
  'messages:read',
  'messages:send',
  'applications:read',
  'applications:write',
  'providers:read',
  'providers:write',
  'channels:read',
  'channels:write',
  'analytics:read',
  'tenants:read',
  'tenants:write',
  'events:read',
  'events:write',
  'rbac:read',
  'rbac:write',
];

const MOCK_ROLES: Role[] = [
  {
    id: '1',
    name: 'Super Admin',
    description: 'Full access to all resources',
    permissions: PERMISSIONS,
  },
  {
    id: '2',
    name: 'Template Manager',
    description: 'Manage templates and approve versions',
    permissions: ['templates:read', 'templates:write', 'templates:approve', 'messages:read'],
  },
  {
    id: '3',
    name: 'Viewer',
    description: 'Read-only access to all resources',
    permissions: PERMISSIONS.filter((p) => p.endsWith(':read')),
  },
  {
    id: '4',
    name: 'Message Operator',
    description: 'Send and monitor messages',
    permissions: ['messages:read', 'messages:send', 'templates:read', 'analytics:read'],
  },
];

const MOCK_USERS = [
  { id: '1', name: 'Admin User', email: 'admin@ccp.io', role: 'Super Admin' },
  { id: '2', name: 'Jane Smith', email: 'jane@ccp.io', role: 'Template Manager' },
  { id: '3', name: 'Bob Wilson', email: 'bob@ccp.io', role: 'Viewer' },
  { id: '4', name: 'Alice Johnson', email: 'alice@ccp.io', role: 'Message Operator' },
];

export default function RBACPage() {
  const [selectedRole, setSelectedRole] = useState<Role | null>(MOCK_ROLES[0]);
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [newRolePerms, setNewRolePerms] = useState<string[]>([]);

  const handleTogglePerm = (perm: string) => {
    setNewRolePerms((prev) => prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]);
  };

  return (
    <Box>
      <PageHeader
        title="Role-Based Access Control"
        subtitle="Manage roles and user permissions"
        breadcrumbs={[{ label: 'Dashboard', href: '/' }, { label: 'RBAC' }]}
        actionLabel="Create Role"
        onAction={() => {
          setNewRoleName('');
          setNewRoleDesc('');
          setNewRolePerms([]);
          setRoleDialogOpen(true);
        }}
      />

      <Grid container spacing={3}>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>Roles</Typography>
              <Divider sx={{ mb: 1 }} />
              <List disablePadding>
                {MOCK_ROLES.map((role) => (
                  <ListItem
                    key={role.id}
                    button
                    selected={selectedRole?.id === role.id}
                    onClick={() => setSelectedRole(role)}
                    sx={{ borderRadius: 1, mb: 0.5 }}
                  >
                    <ListItemIcon>
                      <SecurityIcon color={selectedRole?.id === role.id ? 'primary' : 'action'} />
                    </ListItemIcon>
                    <ListItemText
                      primary={role.name}
                      secondary={`${role.permissions.length} permissions`}
                      primaryTypographyProps={{ fontWeight: selectedRole?.id === role.id ? 600 : 400 }}
                    />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={8}>
          {selectedRole && (
            <Stack spacing={3}>
              <Card>
                <CardContent>
                  <Typography variant="h6" fontWeight={600} gutterBottom>{selectedRole.name}</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{selectedRole.description}</Typography>
                  <Divider sx={{ mb: 2 }} />
                  <Typography variant="subtitle2" fontWeight={600} gutterBottom>Permissions</Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                    {selectedRole.permissions.map((perm) => (
                      <Chip
                        key={perm}
                        label={perm}
                        size="small"
                        variant="outlined"
                        color={perm.endsWith(':write') || perm.endsWith(':approve') ? 'primary' : 'default'}
                        sx={{ fontFamily: 'monospace', fontSize: '0.75rem' }}
                      />
                    ))}
                  </Box>
                </CardContent>
              </Card>

              <Card>
                <CardContent>
                  <Typography variant="h6" fontWeight={600} gutterBottom>Users with this Role</Typography>
                  <Divider sx={{ mb: 2 }} />
                  {MOCK_USERS.filter((u) => u.role === selectedRole.name).length === 0 ? (
                    <Typography color="text.secondary">No users assigned to this role.</Typography>
                  ) : (
                    <List disablePadding>
                      {MOCK_USERS.filter((u) => u.role === selectedRole.name).map((user) => (
                        <ListItem key={user.id} sx={{ px: 0 }}>
                          <ListItemIcon>
                            <Avatar sx={{ width: 36, height: 36, bgcolor: 'primary.main', fontSize: '0.875rem' }}>
                              {user.name.charAt(0)}
                            </Avatar>
                          </ListItemIcon>
                          <ListItemText
                            primary={user.name}
                            secondary={user.email}
                            primaryTypographyProps={{ fontWeight: 500 }}
                          />
                        </ListItem>
                      ))}
                    </List>
                  )}
                </CardContent>
              </Card>
            </Stack>
          )}
        </Grid>
      </Grid>

      <Dialog open={roleDialogOpen} onClose={() => setRoleDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create Role</DialogTitle>
        <DialogContent sx={{ pt: '16px !important' }}>
          <Stack spacing={2.5}>
            <TextField
              label="Role Name"
              fullWidth
              value={newRoleName}
              onChange={(e) => setNewRoleName(e.target.value)}
            />
            <TextField
              label="Description"
              fullWidth
              multiline
              rows={2}
              value={newRoleDesc}
              onChange={(e) => setNewRoleDesc(e.target.value)}
            />
            <Divider />
            <Typography variant="subtitle2" fontWeight={600}>Permissions</Typography>
            <Paper variant="outlined" sx={{ p: 2, maxHeight: 300, overflow: 'auto' }}>
              <FormGroup>
                {PERMISSIONS.map((perm) => (
                  <FormControlLabel
                    key={perm}
                    control={
                      <Checkbox
                        checked={newRolePerms.includes(perm)}
                        onChange={() => handleTogglePerm(perm)}
                        size="small"
                      />
                    }
                    label={<Typography variant="body2" fontFamily="monospace">{perm}</Typography>}
                  />
                ))}
              </FormGroup>
            </Paper>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setRoleDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" disabled={!newRoleName}>
            Create
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
