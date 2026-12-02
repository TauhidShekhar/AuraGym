import { useState } from 'react';
import { Edit2, Plus, Shield, UserCheck } from 'lucide-react';
import AdminDashboardLayout from '../../layouts/AdminDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import PageHeader from '../../components/layout/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Skeleton from '../../components/common/Skeleton';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import FormField from '../../components/forms/FormField';
import Input from '../../components/forms/Input';
import Select from '../../components/forms/Select';
import Checkbox from '../../components/forms/Checkbox';
import { adminService } from '../../services/adminService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDateTimeIST } from '../../utils/formatters';

const STAFF_ROLES = [
  { value: 'super_admin', label: 'Super Admin (Full Control)' },
  { value: 'admin', label: 'Admin (Operations & CMS)' },
  { value: 'staff', label: 'Gym Staff (Desk, CRM & Members)' },
  { value: 'trainer', label: 'Trainer (Trainers, Gallery & Leads)' },
];

const PERMISSION_OPTIONS = [
  { key: 'dashboard:view', label: 'Dashboard Telemetry' },
  { key: 'reports:view', label: 'Reports & CSV Exports' },
  { key: 'members:manage', label: 'Members CRM' },
  { key: 'memberships:manage', label: 'Membership Lifecycle' },
  { key: 'plans:manage', label: 'Membership Plans' },
  { key: 'payments:manage', label: 'Payments & Refunds' },
  { key: 'messages:manage', label: 'Form Inquiries CRM' },
  { key: 'cms:manage', label: 'Website CMS Editor' },
  { key: 'trainers:manage', label: 'Trainers Management' },
  { key: 'gallery:manage', label: 'Gallery Management' },
  { key: 'email:manage', label: 'Email, SMTP & Templates' },
  { key: 'notifications:manage', label: 'Notification Center' },
  { key: 'audit:view', label: 'Activity Audit Logs' },
  { key: 'settings:manage', label: 'Website Settings' },
  { key: 'staff:manage', label: 'Staff & Role Management' },
];

export default function AdminStaffPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const staffQuery = useAsyncData(adminService.getStaffList, null);
  const trainersQuery = useAsyncData(adminService.getTrainers, null);

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'staff',
    permissions: [],
    trainerProfileId: '',
  });

  const [editForm, setEditForm] = useState({
    role: 'staff',
    permissions: [],
    isActive: true,
    trainerProfileId: '',
  });

  const togglePerm = (list, setList, permKey) => {
    const exists = list.includes(permKey);
    const updated = exists ? list.filter((k) => k !== permKey) : [...list, permKey];
    setList(updated);
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await adminService.createStaff({
        name: createForm.name.trim(),
        email: createForm.email.trim(),
        phone: createForm.phone.trim(),
        password: createForm.password,
        role: createForm.role,
        permissions: createForm.permissions,
        trainerProfileId: createForm.trainerProfileId || null,
      });
      showToast('Staff account created.', 'success');
      setCreateOpen(false);
      setCreateForm({
        name: '',
        email: '',
        phone: '',
        password: '',
        role: 'staff',
        permissions: [],
        trainerProfileId: '',
      });
      staffQuery.reload();
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to create staff account.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (account) => {
    setEditTarget(account);
    setEditForm({
      role: account.role || 'staff',
      permissions: Array.isArray(account.permissions) ? account.permissions : [],
      isActive: account.isActive !== false,
      trainerProfileId: account.trainerProfileId || '',
    });
  };

  const handleUpdateStaff = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    setSubmitting(true);
    try {
      await adminService.updateStaff(editTarget._id, {
        role: editForm.role,
        permissions: editForm.permissions,
        isActive: Boolean(editForm.isActive),
        trainerProfileId: editForm.trainerProfileId || null,
      });
      showToast('Staff role and permissions updated.', 'success');
      setEditTarget(null);
      staffQuery.reload();
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to update staff role.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const staffList = Array.isArray(staffQuery.data) ? staffQuery.data : [];
  const trainers = Array.isArray(trainersQuery.data) ? trainersQuery.data : [];

  return (
    <AdminDashboardLayout>
      <SeoHead title="Staff & RBAC Permissions" description="Manage role-based access control for Aura Gym" path="/admin/staff" noIndex />

      <div className="space-y-6">
        <PageHeader
          eyebrow="Access Control"
          title="Staff & Role Permissions"
          subtitle="Assign Super Admin, Admin, Desk Staff, or Trainer roles alongside granular module permission overrides."
          breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Staff & Roles' }]}
          actions={
            <Button variant="primary" size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
              Add Staff / Admin
            </Button>
          }
        />

        {staffQuery.error ? (
          <ErrorState title="Unable to Load Staff Directory" message={staffQuery.error} onRetry={staffQuery.reload} />
        ) : staffQuery.loading ? (
          <Skeleton className="h-72 w-full" variant="card" />
        ) : staffList.length === 0 ? (
          <EmptyState
            icon={<Shield className="h-7 w-7 text-text-muted" />}
            title="No Staff Accounts Found"
            description="Create a staff, trainer, or admin account to delegate gym operations."
          />
        ) : (
          <Card padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border-subtle bg-surface-secondary text-label-sm uppercase tracking-wider text-text-muted">
                    <th className="py-3.5 px-4">Account</th>
                    <th className="py-3.5 px-4">Role</th>
                    <th className="py-3.5 px-4">Custom Permissions</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Last Login</th>
                    <th className="py-3.5 px-4 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-divider text-body-md">
                  {staffList.map((acc) => {
                    const isSelf = String(acc._id) === String(currentUser?._id || currentUser?.id);
                    return (
                      <tr key={acc._id} className="hover:bg-surface-elevated/40">
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-text-primary">
                            {acc.name} {isSelf && <Badge variant="accent">You</Badge>}
                          </p>
                          <p className="text-caption text-text-muted">{acc.email} · {acc.phone || '—'}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge variant={acc.role === 'super_admin' ? 'accent' : 'info'}>
                            {acc.role}
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4 text-caption text-text-secondary">
                          {acc.role === 'super_admin'
                            ? 'All Permissions (*)'
                            : Array.isArray(acc.permissions) && acc.permissions.length > 0
                            ? `${acc.permissions.length} explicit grant(s)`
                            : 'Role Defaults'}
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge variant={acc.isActive ? 'success' : 'danger'}>
                            {acc.isActive ? 'Active' : 'Suspended'}
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4 text-caption text-text-muted">
                          {acc.lastLoginAt ? formatDateTimeIST(acc.lastLoginAt) : 'Never'}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Button
                            size="sm"
                            variant="secondary"
                            leftIcon={<Edit2 className="h-3.5 w-3.5" />}
                            onClick={() => openEditModal(acc)}
                          >
                            Edit Role
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      {/* Create Staff Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => !submitting && setCreateOpen(false)}
        title="Create Staff or Admin Account"
        subtitle="Creates an active administrative account with role-based access."
        size="lg"
      >
        <form onSubmit={handleCreateStaff} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Full Name" id="staff-name" required>
              <Input
                id="staff-name"
                value={createForm.name}
                onChange={(e) => setCreateForm((p) => ({ ...p, name: e.target.value }))}
                required
              />
            </FormField>
            <FormField label="Email Address" id="staff-email" required>
              <Input
                id="staff-email"
                type="email"
                value={createForm.email}
                onChange={(e) => setCreateForm((p) => ({ ...p, email: e.target.value }))}
                required
              />
            </FormField>
            <FormField label="Phone Number" id="staff-phone" required>
              <Input
                id="staff-phone"
                placeholder="+91 9876543210"
                value={createForm.phone}
                onChange={(e) => setCreateForm((p) => ({ ...p, phone: e.target.value }))}
                required
              />
            </FormField>
            <FormField label="Temporary Password" id="staff-password" required>
              <Input
                id="staff-password"
                type="password"
                minLength={8}
                value={createForm.password}
                onChange={(e) => setCreateForm((p) => ({ ...p, password: e.target.value }))}
                required
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Assigned Role" id="staff-role">
              <Select
                id="staff-role"
                value={createForm.role}
                options={STAFF_ROLES}
                onChange={(e) => setCreateForm((p) => ({ ...p, role: e.target.value }))}
              />
            </FormField>
            {createForm.role === 'trainer' && (
              <FormField label="Linked Trainer Profile (Optional)" id="staff-trainer-link">
                <Select
                  id="staff-trainer-link"
                  value={createForm.trainerProfileId}
                  options={[
                    { value: '', label: 'None' },
                    ...trainers.map((t) => ({ value: t._id, label: t.name })),
                  ]}
                  onChange={(e) => setCreateForm((p) => ({ ...p, trainerProfileId: e.target.value }))}
                />
              </FormField>
            )}
          </div>

          <div className="space-y-2 pt-2">
            <p className="text-label-md text-text-primary">Extra Explicit Permission Grants</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {PERMISSION_OPTIONS.map((perm) => (
                <Checkbox
                  key={perm.key}
                  label={perm.label}
                  checked={createForm.permissions.includes(perm.key)}
                  onChange={() =>
                    togglePerm(createForm.permissions, (next) => setCreateForm((p) => ({ ...p, permissions: next })), perm.key)
                  }
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border-divider">
            <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={submitting} leftIcon={<UserCheck className="h-4 w-4" />}>
              Create Account
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Staff Role Modal */}
      <Modal
        isOpen={Boolean(editTarget)}
        onClose={() => !submitting && setEditTarget(null)}
        title={`Edit Access — ${editTarget?.name || ''}`}
        subtitle={editTarget?.email || ''}
        size="lg"
      >
        <form onSubmit={handleUpdateStaff} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Role" id="edit-staff-role">
              <Select
                id="edit-staff-role"
                value={editForm.role}
                options={[...STAFF_ROLES, { value: 'member', label: 'Demote to Member' }]}
                onChange={(e) => setEditForm((p) => ({ ...p, role: e.target.value }))}
              />
            </FormField>
            {editForm.role === 'trainer' && (
              <FormField label="Linked Trainer Profile" id="edit-staff-trainer">
                <Select
                  id="edit-staff-trainer"
                  value={editForm.trainerProfileId}
                  options={[
                    { value: '', label: 'None' },
                    ...trainers.map((t) => ({ value: t._id, label: t.name })),
                  ]}
                  onChange={(e) => setEditForm((p) => ({ ...p, trainerProfileId: e.target.value }))}
                />
              </FormField>
            )}
          </div>

          <Checkbox
            label="Account Active"
            description="Uncheck to revoke login access immediately."
            checked={editForm.isActive}
            disabled={editTarget && String(editTarget._id) === String(currentUser?._id || currentUser?.id)}
            onChange={(e) => setEditForm((p) => ({ ...p, isActive: e.target.checked }))}
          />

          <div className="space-y-2 pt-2">
            <p className="text-label-md text-text-primary">Extra Explicit Permission Grants</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {PERMISSION_OPTIONS.map((perm) => (
                <Checkbox
                  key={perm.key}
                  label={perm.label}
                  checked={editForm.permissions.includes(perm.key)}
                  onChange={() =>
                    togglePerm(editForm.permissions, (next) => setEditForm((p) => ({ ...p, permissions: next })), perm.key)
                  }
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border-divider">
            <Button type="button" variant="ghost" onClick={() => setEditTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              Save Role Changes
            </Button>
          </div>
        </form>
      </Modal>
    </AdminDashboardLayout>
  );
}
