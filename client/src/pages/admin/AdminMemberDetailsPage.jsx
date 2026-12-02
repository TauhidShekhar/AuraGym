import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Edit3, KeyRound, Power, Trash2, User } from 'lucide-react';
import AdminDashboardLayout from '../../layouts/AdminDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import PageHeader from '../../components/layout/PageHeader';
import Card from '../../components/common/Card';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Alert from '../../components/common/Alert';
import Skeleton from '../../components/common/Skeleton';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import FormField from '../../components/forms/FormField';
import Input from '../../components/forms/Input';
import Select from '../../components/forms/Select';
import Checkbox from '../../components/forms/Checkbox';
import MembershipStatusBadge from '../../components/membership/MembershipStatusBadge';
import { adminService } from '../../services/adminService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useToast } from '../../context/ToastContext';
import { formatCurrencyINR, formatDateIST } from '../../utils/formatters';

export default function AdminMemberDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const detailQuery = useAsyncData(() => adminService.getUserById(id), null, [id]);

  const member = detailQuery.data?.user || null;
  const memberships = Array.isArray(detailQuery.data?.memberships) ? detailQuery.data.memberships : [];
  const payments = Array.isArray(detailQuery.data?.payments) ? detailQuery.data.payments : [];
  const inquiries = Array.isArray(detailQuery.data?.inquiries) ? detailQuery.data.inquiries : [];

  const [editOpen, setEditOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [mutationError, setMutationError] = useState('');
  const [suspensionReason, setSuspensionReason] = useState('');
  const [resetForm, setResetForm] = useState({ mode: 'temporary_password', temporaryPassword: '' });
  const [formState, setFormState] = useState({ name: '', phone: '', isEmailVerified: false });

  useEffect(() => {
    if (member) {
      setFormState({
        name: member.name || '',
        phone: member.phone || '',
        isEmailVerified: Boolean(member.isEmailVerified),
      });
      setSuspensionReason(member.suspensionReason || '');
    }
  }, [member]);

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMutationError('');
    try {
      await adminService.updateUser(id, formState);
      showToast({ title: 'Member updated', message: 'Member profile details were saved.', variant: 'success' });
      setEditOpen(false);
      await detailQuery.reload();
    } catch (err) {
      setMutationError(err.response?.data?.message || 'Unable to update member details.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!member) return;
    setSaving(true);
    try {
      const nextStatus = member.isActive === false;
      await adminService.updateUserStatus(id, nextStatus, nextStatus ? '' : suspensionReason.trim());
      showToast({
        title: nextStatus ? 'Account Activated' : 'Account Suspended',
        message: `${member.name} has been ${nextStatus ? 'activated' : 'suspended'}.`,
        variant: 'success',
      });
      setConfirmOpen(false);
      await detailQuery.reload();
    } catch (err) {
      showToast({
        title: 'Status Update Failed',
        message: err.response?.data?.message || 'Could not update account status.',
        variant: 'error',
      });
      setConfirmOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMutationError('');
    try {
      const payload =
        resetForm.mode === 'temporary_password'
          ? { mode: 'temporary_password', temporaryPassword: resetForm.temporaryPassword }
          : { mode: 'email_link' };
      const res = await adminService.resetUserPassword(id, payload);
      showToast({ title: 'Password Reset Processed', message: res.message || 'Done.', variant: 'success' });
      setResetOpen(false);
      setResetForm({ mode: 'temporary_password', temporaryPassword: '' });
    } catch (err) {
      setMutationError(err.response?.data?.message || 'Unable to reset password.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUser = async () => {
    setSaving(true);
    try {
      await adminService.deleteUser(id);
      showToast({ title: 'Account Deleted', message: 'Member removed permanently.', variant: 'success' });
      navigate('/admin/members', { replace: true });
    } catch (err) {
      showToast({
        title: 'Delete Blocked',
        message: err.response?.data?.message || 'Cannot delete this account.',
        variant: 'error',
      });
      setDeleteOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminDashboardLayout>
      <SeoHead
        title="Member Details"
        description="Inspect Aura Gym member profile and history"
        path={`/admin/members/${id}`}
        noIndex
      />

      <div className="space-y-6">
        <PageHeader
          eyebrow="Member Dossier"
          title="Member Details"
          subtitle={`Account reference: ${id}`}
          breadcrumbs={[
            { label: 'Admin', to: '/admin' },
            { label: 'Members', to: '/admin/members' },
            { label: 'Member Details' },
          ]}
          actions={
            <Link to="/admin/members">
              <Button variant="secondary" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                Back To Members
              </Button>
            </Link>
          }
        />

        {detailQuery.error && (
          <ErrorState title="Unable to Load Member Dossier" message={detailQuery.error} onRetry={detailQuery.reload} />
        )}

        {detailQuery.loading ? (
          <Skeleton className="h-64 w-full" variant="card" />
        ) : !member ? (
          !detailQuery.error && (
            <EmptyState
              icon={<User className="h-7 w-7 text-text-muted" />}
              title="Member Not Found"
              description="No member record matches this account reference."
            />
          )
        ) : (
          <div className="space-y-6">
            <Card padding="lg" className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <Avatar src={member.profileImage} name={member.name} size="xl" ring />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-headline-md text-text-primary truncate">{member.name}</h2>
                    <Badge variant={member.isActive !== false ? 'success' : 'error'}>
                      {member.isActive !== false ? 'Account Active' : 'Account Inactive'}
                    </Badge>
                    <Badge variant={member.isEmailVerified ? 'success' : 'warning'}>
                      {member.isEmailVerified ? 'Email Verified' : 'Unverified'}
                    </Badge>
                  </div>
                  <p className="text-body-md text-text-secondary break-all mt-1">{member.email}</p>
                  <p className="text-caption text-text-muted tabular-nums mt-1">
                    {member.phone || '—'} • Joined {formatDateIST(member.createdAt)}
                  </p>
                  {member.suspensionReason && member.isActive === false && (
                    <p className="text-caption text-status-error mt-1">
                      Suspension reason: {member.suspensionReason}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<Edit3 className="h-4 w-4" />}
                  onClick={() => {
                    setMutationError('');
                    setEditOpen(true);
                  }}
                >
                  Edit Member
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<KeyRound className="h-4 w-4" />}
                  onClick={() => {
                    setMutationError('');
                    setResetOpen(true);
                  }}
                >
                  Reset Password
                </Button>
                <Button
                  variant={member.isActive !== false ? 'destructive' : 'primary'}
                  size="sm"
                  leftIcon={<Power className="h-4 w-4" />}
                  onClick={() => setConfirmOpen(true)}
                >
                  {member.isActive !== false ? 'Suspend' : 'Activate'}
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  leftIcon={<Trash2 className="h-4 w-4" />}
                  onClick={() => setDeleteOpen(true)}
                >
                  Delete
                </Button>
              </div>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card padding="lg" className="space-y-4">
                <h3 className="font-display text-headline-sm text-text-primary">Membership History</h3>
                {memberships.length === 0 ? (
                  <p className="text-body-md text-text-secondary">No membership records found for this member.</p>
                ) : (
                  <div className="divide-y divide-border-divider">
                    {memberships.map((m) => (
                      <div key={m.membershipId || m._id} className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-text-primary">{m.planSnapshot?.name || 'Plan'}</p>
                          <p className="text-caption text-text-muted tabular-nums">
                            {formatDateIST(m.startDate)} → {formatDateIST(m.endDate)}
                          </p>
                        </div>
                        <MembershipStatusBadge status={m.status} />
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card padding="lg" className="space-y-4">
                <h3 className="font-display text-headline-sm text-text-primary">Payment History</h3>
                {payments.length === 0 ? (
                  <p className="text-body-md text-text-secondary">No payment transactions found for this member.</p>
                ) : (
                  <div className="divide-y divide-border-divider">
                    {payments.map((p) => (
                      <div key={p._id || p.razorpayOrderId} className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-text-primary tabular-nums">{formatCurrencyINR(p.amount)}</p>
                          <p className="text-caption text-text-muted tabular-nums">{p.razorpayOrderId}</p>
                        </div>
                        <MembershipStatusBadge status={p.paymentStatus} type="payment" />
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            {inquiries.length > 0 && (
              <Card padding="lg" className="space-y-4">
                <h3 className="font-display text-headline-sm text-text-primary">Contact & Inquiry History</h3>
                <div className="divide-y divide-border-divider">
                  {inquiries.map((q) => (
                    <div key={q._id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-text-primary">{q.subject}</p>
                        <p className="text-caption text-text-muted">
                          {q.formType || 'contact'} • {formatDateIST(q.createdAt)}
                        </p>
                      </div>
                      <Badge variant="info">{q.status}</Badge>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        )}
      </div>

      <Modal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Member Details"
        subtitle={member?.email || ''}
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          {mutationError && (
            <Alert variant="error" message={mutationError} onDismiss={() => setMutationError('')} />
          )}
          <FormField label="Full Name" htmlFor="adm-edit-name" required>
            <Input
              id="adm-edit-name"
              value={formState.name}
              onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
              required
            />
          </FormField>
          <FormField label="Phone Number" htmlFor="adm-edit-phone" required>
            <Input
              id="adm-edit-phone"
              value={formState.phone}
              onChange={(e) => setFormState((s) => ({ ...s, phone: e.target.value }))}
              required
            />
          </FormField>
          <Checkbox
            id="adm-edit-verified"
            label="Mark Email as Verified"
            checked={formState.isEmailVerified}
            onChange={(e) => setFormState((s) => ({ ...s, isEmailVerified: e.target.checked }))}
          />
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* Suspend / Activate Modal */}
      <Modal
        isOpen={confirmOpen}
        onClose={() => !saving && setConfirmOpen(false)}
        title={member?.isActive !== false ? 'Suspend Member Account?' : 'Activate Member Account?'}
        subtitle={member?.email || ''}
      >
        <div className="space-y-4">
          <p className="text-body-md text-text-secondary">
            {member?.isActive !== false
              ? 'Suspending this account immediately blocks login and member portal API access.'
              : 'Reactivating this account restores login and member portal access.'}
          </p>
          {member?.isActive !== false && (
            <FormField label="Suspension Reason (Optional)" id="susp-reason">
              <Input
                id="susp-reason"
                value={suspensionReason}
                onChange={(e) => setSuspensionReason(e.target.value)}
                placeholder="e.g., Policy violation or requested freeze"
              />
            </FormField>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant={member?.isActive !== false ? 'destructive' : 'primary'}
              loading={saving}
              onClick={handleToggleStatus}
            >
              {member?.isActive !== false ? 'Suspend Account' : 'Activate Account'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        isOpen={resetOpen}
        onClose={() => !saving && setResetOpen(false)}
        title="Reset Member Password"
        subtitle={member?.email || ''}
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          {mutationError && <Alert variant="error" message={mutationError} onDismiss={() => setMutationError('')} />}
          <FormField label="Reset Method" id="reset-mode">
            <Select
              id="reset-mode"
              value={resetForm.mode}
              options={[
                { value: 'temporary_password', label: 'Set Temporary Password Directly' },
                { value: 'email_link', label: 'Send Password Reset Email Link' },
              ]}
              onChange={(e) => setResetForm((p) => ({ ...p, mode: e.target.value }))}
            />
          </FormField>
          {resetForm.mode === 'temporary_password' && (
            <FormField label="New Temporary Password (min 8 chars)" id="reset-temp-pass" required>
              <Input
                id="reset-temp-pass"
                type="password"
                minLength={8}
                value={resetForm.temporaryPassword}
                onChange={(e) => setResetForm((p) => ({ ...p, temporaryPassword: e.target.value }))}
                required
              />
            </FormField>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Apply Password Reset
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteUser}
        loading={saving}
        variant="danger"
        title="Delete Member Account?"
        description="Permanently deletes this member account. Accounts with existing financial transactions cannot be deleted and should be suspended instead."
        confirmLabel="Delete Account"
      />
    </AdminDashboardLayout>
  );
}
