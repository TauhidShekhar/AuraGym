import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, CheckCircle2, KeyRound } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import SeoHead from '../../components/layout/SeoHead';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Alert from '../../components/common/Alert';
import FormField from '../../components/forms/FormField';
import PasswordInput from '../../components/forms/PasswordInput';
import { resetPasswordSchema } from '../../validations/authSchema';
import { authService } from '../../services/authService';
import { useToast } from '../../context/ToastContext';

export default function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [serverError, setServerError] = useState('');
  const [completed, setCompleted] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await authService.resetPassword({
        token,
        password: values.password,
        confirmPassword: values.confirmPassword,
      });
      setCompleted(true);
      showToast({
        title: 'Password Updated',
        message: 'You can now sign in with your new password.',
        variant: 'success',
      });
    } catch (err) {
      setServerError(err.response?.data?.message || 'Unable to reset password. The link may have expired.');
    }
  };

  return (
    <AuthLayout>
      <SeoHead
        title="Set New Password"
        description="Create a new password for your Aura Gym account using your recovery link."
        path={`/reset-password/${token || ''}`}
        noIndex
      />

      <Card variant="highlighted" padding="lg">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-accent/15 border border-accent/35 text-accent">
          {completed ? <CheckCircle2 className="h-6 w-6 text-status-success" /> : <KeyRound className="h-6 w-6" />}
        </div>

        <div className="text-center">
          <span className="text-label-sm uppercase tracking-widest text-accent font-bold">Password Recovery</span>
          <h1 className="mt-1 font-display text-headline-md uppercase text-text-primary">
            {completed ? 'Password Reset Complete' : 'Create New Password'}
          </h1>
        </div>

        {completed ? (
          <div className="mt-6 space-y-5 text-center">
            <Alert
              variant="success"
              title="Password Updated"
              message="Your single-use reset token has been consumed and your password has been securely updated."
            />
            <Button
              variant="primary"
              fullWidth
              size="lg"
              rightIcon={<ArrowRight className="h-4 w-4" />}
              onClick={() => navigate('/login', { replace: true })}
            >
              Proceed To Login
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
            {serverError && (
              <Alert
                variant="error"
                title="Reset Failed"
                message={serverError}
                onDismiss={() => setServerError('')}
              />
            )}

            <FormField label="New Password" htmlFor="reset-password" required error={errors.password?.message}>
              <PasswordInput
                id="reset-password"
                autoComplete="new-password"
                placeholder="Min 8 chars, upper, lower & number"
                error={Boolean(errors.password)}
                {...register('password')}
              />
            </FormField>

            <FormField
              label="Confirm New Password"
              htmlFor="reset-confirm"
              required
              error={errors.confirmPassword?.message}
            >
              <PasswordInput
                id="reset-confirm"
                autoComplete="new-password"
                placeholder="Repeat new password"
                error={Boolean(errors.confirmPassword)}
                {...register('confirmPassword')}
              />
            </FormField>

            <Button type="submit" variant="primary" size="lg" fullWidth loading={isSubmitting}>
              Update Password
            </Button>

            <p className="pt-2 text-center text-caption text-text-muted">
              Need a new link?{' '}
              <Link to="/forgot-password" className="text-accent hover:text-accent-hover">
                Request another reset
              </Link>
            </p>
          </form>
        )}
      </Card>
    </AuthLayout>
  );
}
