import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound, LogOut, MailCheck, ShieldCheck } from 'lucide-react';
import MemberDashboardLayout from '../../layouts/MemberDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import PageHeader from '../../components/layout/PageHeader';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Alert from '../../components/common/Alert';
import FormField from '../../components/forms/FormField';
import PasswordInput from '../../components/forms/PasswordInput';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authService } from '../../services/authService';
import { changePasswordSchema } from '../../validations/memberSchema';
import { formatDateIST } from '../../utils/formatters';

export default function AccountSettingsPage() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [verifyNotice, setVerifyNotice] = useState(null);
  const [resending, setResending] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmNewPassword: '',
    },
  });

  const handleResendVerification = async () => {
    setResending(true);
    setVerifyNotice(null);
    try {
      const res = await authService.resendVerification({});
      setVerifyNotice({
        variant: res.data?.emailDeliveryConfigured ? 'success' : 'warning',
        message: res.message,
      });
    } catch (err) {
      setVerifyNotice({
        variant: 'error',
        message: err.response?.data?.message || 'Unable to trigger verification email.',
      });
    } finally {
      setResending(false);
    }
  };

  const handlePasswordSubmit = async (values) => {
    setPasswordNotice(null);
    try {
      const res = await authService.changePassword(values);
      setPasswordNotice({
        variant: 'success',
        title: 'Password Updated',
        message: res.message || 'Your password has been updated successfully.',
      });
      showToast({
        title: 'Password changed',
        message: 'Your account password is updated.',
        variant: 'success',
      });
      reset();
    } catch (err) {
      const serverErrors = err.response?.data?.errors;
      if (serverErrors && typeof serverErrors === 'object') {
        Object.entries(serverErrors).forEach(([field, msg]) => {
          if (typeof msg === 'string') {
            setError(field, { type: 'server', message: msg });
          }
        });
      }
      setPasswordNotice({
        variant: 'error',
        title: 'Password Change Failed',
        message: err.response?.data?.message || 'Unable to change password. Please verify your current password.',
      });
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <MemberDashboardLayout>
      <SeoHead
        title="Account Settings & Security"
        description="Manage your Aura Gym password, email verification, and session security"
        path="/dashboard/security"
        noIndex
      />

      <div className="space-y-6">
        <PageHeader
          eyebrow="Security & Session"
          title="Account Settings"
          subtitle="Manage your email verification status, password, and active login session."
          breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Account Settings' }]}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Change Password */}
          <Card padding="lg" className="lg:col-span-7 space-y-5">
            <div className="flex items-center gap-2.5">
              <KeyRound className="h-5 w-5 text-accent" />
              <h2 className="font-display text-headline-sm text-text-primary">Change Password</h2>
            </div>

            {passwordNotice && (
              <Alert
                variant={passwordNotice.variant}
                title={passwordNotice.title}
                message={passwordNotice.message}
                onDismiss={() => setPasswordNotice(null)}
              />
            )}

            <form onSubmit={handleSubmit(handlePasswordSubmit)} noValidate className="space-y-4">
              <FormField
                label="Current Password"
                htmlFor="sec-current"
                required
                error={errors.currentPassword?.message}
              >
                <PasswordInput
                  id="sec-current"
                  autoComplete="current-password"
                  placeholder="Enter current password"
                  error={Boolean(errors.currentPassword)}
                  {...register('currentPassword')}
                />
              </FormField>

              <FormField label="New Password" htmlFor="sec-new" required error={errors.newPassword?.message}>
                <PasswordInput
                  id="sec-new"
                  autoComplete="new-password"
                  placeholder="Min 8 chars, upper, lower & number"
                  error={Boolean(errors.newPassword)}
                  {...register('newPassword')}
                />
              </FormField>

              <FormField
                label="Confirm New Password"
                htmlFor="sec-confirm"
                required
                error={errors.confirmNewPassword?.message}
              >
                <PasswordInput
                  id="sec-confirm"
                  autoComplete="new-password"
                  placeholder="Repeat new password"
                  error={Boolean(errors.confirmNewPassword)}
                  {...register('confirmNewPassword')}
                />
              </FormField>

              <Button type="submit" variant="primary" loading={isSubmitting}>
                Update Password
              </Button>
            </form>
          </Card>

          {/* Email Verification & Session Controls */}
          <div className="lg:col-span-5 space-y-6">
            <Card padding="lg" className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MailCheck className="h-5 w-5 text-accent" />
                  <h2 className="font-display text-headline-sm text-text-primary">Email Verification</h2>
                </div>
                <Badge variant={user?.isEmailVerified ? 'success' : 'warning'}>
                  {user?.isEmailVerified ? 'Verified' : 'Unverified'}
                </Badge>
              </div>

              <p className="text-body-md text-text-secondary">
                Registered email: <span className="text-text-primary break-all">{user?.email}</span>
              </p>

              {verifyNotice && (
                <Alert
                  variant={verifyNotice.variant}
                  message={verifyNotice.message}
                  onDismiss={() => setVerifyNotice(null)}
                />
              )}

              {!user?.isEmailVerified && (
                <Button
                  variant="secondary"
                  size="sm"
                  loading={resending}
                  leftIcon={<MailCheck className="h-4 w-4" />}
                  onClick={handleResendVerification}
                >
                  Resend Verification Email
                </Button>
              )}
            </Card>

            <Card padding="lg" className="space-y-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-accent" />
                <h2 className="font-display text-headline-sm text-text-primary">Account Session</h2>
              </div>

              <div className="space-y-2 text-body-md">
                <div className="flex justify-between gap-2">
                  <span className="text-text-muted">Account Created</span>
                  <span className="text-text-primary tabular-nums">{formatDateIST(user?.createdAt)}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-text-muted">Authentication</span>
                  <span className="text-text-primary">HTTP-Only JWT Cookie</span>
                </div>
              </div>

              <div className="pt-2 border-t border-border-divider">
                <Button
                  variant="destructive"
                  fullWidth
                  leftIcon={<LogOut className="h-4 w-4" />}
                  onClick={handleLogout}
                >
                  Logout From Aura Gym
                </Button>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </MemberDashboardLayout>
  );
}
