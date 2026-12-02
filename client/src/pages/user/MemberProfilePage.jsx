import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Image as ImageIcon, Lock, Mail, Phone, Save, User } from 'lucide-react';
import MemberDashboardLayout from '../../layouts/MemberDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import PageHeader from '../../components/layout/PageHeader';
import Card from '../../components/common/Card';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Alert from '../../components/common/Alert';
import FormField from '../../components/forms/FormField';
import Input from '../../components/forms/Input';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authService } from '../../services/authService';
import { profileUpdateSchema } from '../../validations/memberSchema';
import { formatDateIST } from '../../utils/formatters';

export default function MemberProfilePage() {
  const { user, syncUser, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [notice, setNotice] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      profileImage: user?.profileImage || '',
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        profileImage: user.profileImage || '',
      });
    }
  }, [user, reset]);

  const previewAvatar = watch('profileImage');
  const previewName = watch('name');

  const onSubmit = async (values) => {
    setNotice(null);
    try {
      const res = await authService.updateProfile(values);
      const updatedUser = res.data?.user;
      if (updatedUser) {
        syncUser(updatedUser);
      } else {
        await refreshUser();
      }
      setNotice({
        variant: res.data?.emailChanged ? 'warning' : 'success',
        title: 'Profile Updated',
        message: res.message || 'Your personal profile details have been saved.',
      });
      showToast({
        title: 'Profile saved',
        message: res.data?.emailChanged ? 'Please verify your new email address.' : 'Account details updated.',
        variant: 'success',
      });
    } catch (err) {
      const serverErrors = err.response?.data?.errors;
      if (serverErrors && typeof serverErrors === 'object') {
        Object.entries(serverErrors).forEach(([field, msg]) => {
          if (typeof msg === 'string') {
            setError(field, { type: 'server', message: msg });
          }
        });
      }
      setNotice({
        variant: 'error',
        title: 'Update Failed',
        message: err.response?.data?.message || 'Unable to update your profile. Please check your entries.',
      });
    }
  };

  return (
    <MemberDashboardLayout>
      <SeoHead title="My Profile" description="Manage your Aura Gym member profile" path="/dashboard/profile" noIndex />

      <div className="space-y-6">
        <PageHeader
          eyebrow="Personal Details"
          title="My Profile"
          subtitle="Review your account details and update editable personal contact fields."
          breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'My Profile' }]}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Account Summary Card */}
          <Card padding="lg" className="lg:col-span-4 space-y-5">
            <div className="flex flex-col items-center text-center">
              <Avatar src={previewAvatar || user?.profileImage} name={previewName || user?.name} size="xl" ring />
              <h2 className="mt-4 font-display text-headline-sm text-text-primary">{user?.name || 'Member'}</h2>
              <p className="mt-0.5 text-body-md text-text-secondary break-all">{user?.email}</p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <Badge variant="accent">{user?.role || 'member'}</Badge>
                <Badge variant={user?.isEmailVerified ? 'success' : 'warning'}>
                  {user?.isEmailVerified ? 'Email Verified' : 'Unverified'}
                </Badge>
              </div>
            </div>

            <div className="pt-4 border-t border-border-divider space-y-2.5 text-body-md">
              <div className="flex justify-between gap-2">
                <span className="text-text-muted">Account Status</span>
                <span className="text-status-success font-medium">
                  {user?.isActive === false ? 'Inactive' : 'Active'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-text-muted">Member Since</span>
                <span className="text-text-primary tabular-nums">{formatDateIST(user?.createdAt)}</span>
              </div>
            </div>
          </Card>

          {/* Editable Profile Fields + Protected Read-Only Fields */}
          <div className="lg:col-span-8 space-y-6">
            <Card padding="lg">
              <h2 className="font-display text-headline-sm text-text-primary">Editable Personal Information</h2>
              <p className="mt-1 mb-5 text-body-md text-text-secondary">
                Update your name, phone number, email (requires re-verification on change), or profile image URL.
              </p>

              {notice && (
                <Alert
                  variant={notice.variant}
                  title={notice.title}
                  message={notice.message}
                  onDismiss={() => setNotice(null)}
                  className="mb-5"
                />
              )}

              <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Full Name" htmlFor="prof-name" required error={errors.name?.message}>
                    <Input
                      id="prof-name"
                      leftIcon={<User className="h-4 w-4" />}
                      error={Boolean(errors.name)}
                      {...register('name')}
                    />
                  </FormField>

                  <FormField label="Phone Number" htmlFor="prof-phone" required error={errors.phone?.message}>
                    <Input
                      id="prof-phone"
                      type="tel"
                      leftIcon={<Phone className="h-4 w-4" />}
                      error={Boolean(errors.phone)}
                      {...register('phone')}
                    />
                  </FormField>
                </div>

                <FormField
                  label="Email Address"
                  htmlFor="prof-email"
                  required
                  hint="Changing your email address will reset verification status and require email re-verification."
                  error={errors.email?.message}
                >
                  <Input
                    id="prof-email"
                    type="email"
                    leftIcon={<Mail className="h-4 w-4" />}
                    error={Boolean(errors.email)}
                    {...register('email')}
                  />
                </FormField>

                <FormField
                  label="Profile Image URL"
                  htmlFor="prof-img"
                  hint="Optional image URL"
                  error={errors.profileImage?.message}
                >
                  <Input
                    id="prof-img"
                    placeholder="https://..."
                    leftIcon={<ImageIcon className="h-4 w-4" />}
                    error={Boolean(errors.profileImage)}
                    {...register('profileImage')}
                  />
                </FormField>

                <div className="pt-2">
                  <Button type="submit" variant="primary" loading={isSubmitting} leftIcon={<Save className="h-4 w-4" />}>
                    Save Profile Changes
                  </Button>
                </div>
              </form>
            </Card>

            {/* Non-editable System Fields (PRD Section 8) */}
            <Card padding="lg" className="space-y-4 bg-surface-secondary/50">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-accent" />
                <h2 className="font-display text-headline-sm text-text-primary">Protected Account Fields (Read-Only)</h2>
              </div>
              <p className="text-caption text-text-secondary">
                Per security policy, members cannot modify their account role, membership status, expiry date, or payment status.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FormField label="Account Role" htmlFor="ro-role">
                  <Input id="ro-role" value={user?.role || 'member'} disabled readOnly />
                </FormField>
                <FormField label="Membership Status" htmlFor="ro-membership">
                  <Input id="ro-membership" value="System Managed" disabled readOnly />
                </FormField>
                <FormField label="Payment Status" htmlFor="ro-payment">
                  <Input id="ro-payment" value="Razorpay Verified Only" disabled readOnly />
                </FormField>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </MemberDashboardLayout>
  );
}
