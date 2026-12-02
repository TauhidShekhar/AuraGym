import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Mail, ShieldCheck } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import SeoHead from '../../components/layout/SeoHead';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Alert from '../../components/common/Alert';
import Divider from '../../components/common/Divider';
import FormField from '../../components/forms/FormField';
import Input from '../../components/forms/Input';
import PasswordInput from '../../components/forms/PasswordInput';
import { loginSchema } from '../../validations/authSchema';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { heroGymImg } from '../../assets/images';

export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, sessionExpired, clearSessionExpired } = useAuth();
  const { showToast } = useToast();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values) => {
    setServerError('');
    clearSessionExpired();
    try {
      const res = await login(values);
      const loggedUser = res.data?.user;
      showToast({ title: 'Welcome back', message: `Signed in as ${loggedUser?.name || 'Member'}.`, variant: 'success' });

      const redirectParam = searchParams.get('redirect');
      if (redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//')) {
        navigate(redirectParam, { replace: true });
      } else {
        const target = ['super_admin', 'admin', 'staff'].includes(loggedUser?.role)
          ? '/admin'
          : loggedUser?.role === 'trainer'
          ? '/trainer/dashboard'
          : '/dashboard';
        navigate(target, { replace: true });
      }
    } catch (err) {
      setServerError(err.response?.data?.message || 'Unable to sign in. Please try again.');
    }
  };

  const aside = (
    <div className="relative overflow-hidden rounded-xl border border-white/10 bg-surface-lowest p-8 xl:p-10 min-h-[520px] flex flex-col justify-between shadow-card-3d">
      <img
        src={heroGymImg}
        alt="Aura Gym training floor"
        className="absolute inset-0 h-full w-full object-cover opacity-30"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-canvas via-canvas/85 to-canvas/60" />
      <div className="relative z-10 flex items-center justify-between gap-2">
        <Badge variant="accent" dot>
          Aura Member Portal
        </Badge>
        <Badge variant="neutral">JWT + HTTP-Only</Badge>
      </div>

      <div className="relative z-10 space-y-4 my-10">
        <p className="text-label-sm uppercase tracking-widest text-accent font-bold">01 // Authentication Protocol</p>
        <h1 className="font-display text-4xl xl:text-5xl font-extrabold uppercase tracking-tight text-text-primary leading-tight">
          Precision Metrics. <span className="text-accent">Uncompromising</span> Focus.
        </h1>
        <p className="text-body-lg text-text-secondary leading-relaxed">
          Sign in to access your active membership status, expiry dates, online renewals, and Razorpay payment receipts.
        </p>
      </div>

      <div className="relative z-10 grid grid-cols-3 gap-4 pt-6 border-t border-border-divider">
        <div>
          <p className="text-label-sm uppercase tracking-wider text-text-muted">Plans</p>
          <p className="mt-1 font-display text-title-lg text-text-primary">1 / 6 / 12 Mo</p>
        </div>
        <div>
          <p className="text-label-sm uppercase tracking-wider text-text-muted">Timezone</p>
          <p className="mt-1 font-display text-title-lg text-text-primary">IST Server</p>
        </div>
        <div>
          <p className="text-label-sm uppercase tracking-wider text-text-muted">Security</p>
          <p className="mt-1 font-display text-title-lg text-text-primary">CSRF + Rate Limit</p>
        </div>
      </div>
    </div>
  );

  return (
    <AuthLayout aside={aside}>
      <SeoHead
        title="Member Login"
        description="Sign in to your Aura Gym account to view your membership status, renew online, and manage your profile."
        path="/login"
      />

      <Card variant="highlighted" padding="lg">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-label-sm uppercase tracking-widest text-accent font-bold">System Access</span>
          <span className="inline-flex items-center gap-1 text-caption text-text-muted">
            <ShieldCheck className="h-3.5 w-3.5 text-accent" />
            Secure Login
          </span>
        </div>
        <h2 className="font-display text-headline-md uppercase text-text-primary">Member Login</h2>
        <p className="mt-1 text-body-md text-text-secondary">
          Sign in with your registered email and password.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
          {sessionExpired && (
            <Alert
              variant="warning"
              title="Session Expired"
              message="Your session has expired. Please sign in again to continue."
              onDismiss={clearSessionExpired}
            />
          )}

          {serverError && (
            <Alert
              variant="error"
              title="Authentication Failed"
              message={serverError}
              onDismiss={() => setServerError('')}
            />
          )}

          <FormField label="Email Address" htmlFor="login-email" required error={errors.email?.message}>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="name@auragym.com"
              leftIcon={<Mail className="h-4 w-4" />}
              error={Boolean(errors.email)}
              {...register('email')}
            />
          </FormField>

          <FormField
            label="Password"
            htmlFor="login-password"
            required
            error={errors.password?.message}
            topRight={
              <Link to="/forgot-password" className="text-caption text-accent hover:text-accent-hover transition-colors">
                Forgot password?
              </Link>
            }
          >
            <PasswordInput
              id="login-password"
              autoComplete="current-password"
              placeholder="Enter your password"
              error={Boolean(errors.password)}
              {...register('password')}
            />
          </FormField>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={isSubmitting}
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            Sign In To Aura
          </Button>
        </form>

        <Divider label="New To Aura Gym?" className="my-6" />

        <div className="rounded-lg border border-border-divider bg-surface-secondary/70 p-4 text-center">
          <p className="text-body-md text-text-secondary">Don&apos;t have an Aura account yet?</p>
          <Link
            to="/register"
            className="mt-1 inline-flex items-center gap-1 text-label-md uppercase tracking-wider text-accent hover:text-accent-hover"
          >
            Join Now / Register →
          </Link>
        </div>
      </Card>
    </AuthLayout>
  );
}
