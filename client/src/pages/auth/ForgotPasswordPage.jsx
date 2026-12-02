import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Mail, Send, Shield } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import SeoHead from '../../components/layout/SeoHead';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Alert from '../../components/common/Alert';
import FormField from '../../components/forms/FormField';
import Input from '../../components/forms/Input';
import { forgotPasswordSchema } from '../../validations/authSchema';
import { authService } from '../../services/authService';

export default function ForgotPasswordPage() {
  const [resultNotice, setResultNotice] = useState(null);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values) => {
    setServerError('');
    setResultNotice(null);
    try {
      const res = await authService.forgotPassword(values);
      const emailConfigured = res.data?.emailDeliveryConfigured;
      setResultNotice({
        variant: emailConfigured ? 'success' : 'warning',
        title: emailConfigured ? 'Reset Instructions Dispatched' : 'SMTP Email Not Configured',
        message: res.message,
      });
    } catch (err) {
      setServerError(err.response?.data?.message || 'Unable to process password reset request.');
    }
  };

  return (
    <AuthLayout>
      <SeoHead
        title="Forgot Password"
        description="Request a secure, time-limited password reset link for your Aura Gym account."
        path="/forgot-password"
      />

      <Card variant="highlighted" padding="lg" className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-accent/15 border border-accent/35 text-accent">
          <Shield className="h-6 w-6" />
        </div>

        <span className="text-label-sm uppercase tracking-widest text-accent font-bold">Identity Safeguard</span>
        <h1 className="mt-1 font-display text-headline-md uppercase text-text-primary">Reset Your Password</h1>
        <p className="mt-2 text-body-md text-text-secondary">
          Enter the email associated with your Aura Gym account to request a single-use recovery link.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4 text-left">
          {resultNotice && (
            <Alert
              variant={resultNotice.variant}
              title={resultNotice.title}
              message={resultNotice.message}
              onDismiss={() => setResultNotice(null)}
            />
          )}

          {serverError && (
            <Alert
              variant="error"
              title="Request Failed"
              message={serverError}
              onDismiss={() => setServerError('')}
            />
          )}

          <FormField label="Registered Email" htmlFor="forgot-email" required error={errors.email?.message}>
            <Input
              id="forgot-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              leftIcon={<Mail className="h-4 w-4" />}
              error={Boolean(errors.email)}
              {...register('email')}
            />
          </FormField>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={isSubmitting}
            rightIcon={<Send className="h-4 w-4" />}
          >
            Send Recovery Link
          </Button>
        </form>

        <div className="mt-6 pt-5 border-t border-border-divider">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-label-md uppercase tracking-wider text-text-secondary hover:text-text-primary transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back To Member Login</span>
          </Link>
        </div>
      </Card>
    </AuthLayout>
  );
}
