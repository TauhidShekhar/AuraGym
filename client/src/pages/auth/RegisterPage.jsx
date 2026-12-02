import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, CalendarCheck, CreditCard, Mail, Phone, ShieldCheck, User } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import SeoHead from '../../components/layout/SeoHead';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Alert from '../../components/common/Alert';
import FormField from '../../components/forms/FormField';
import Input from '../../components/forms/Input';
import PasswordInput from '../../components/forms/PasswordInput';
import Checkbox from '../../components/forms/Checkbox';
import { registerSchema } from '../../validations/authSchema';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { cn } from '../../utils/cn';

function getPasswordStrength(pw = '') {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw)) score += 1;
  if (/[a-z]/.test(pw)) score += 1;
  if (/[0-9]/.test(pw)) score += 1;
  return score;
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { register: registerMember } = useAuth();
  const { showToast } = useToast();
  const [serverError, setServerError] = useState('');
  const [verificationNotice, setVerificationNotice] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
    },
  });

  const passwordVal = watch('password');
  const strength = getPasswordStrength(passwordVal);
  const selectedPlanSlug = searchParams.get('plan');

  const onSubmit = async (values) => {
    setServerError('');
    setVerificationNotice('');
    try {
      const res = await registerMember(values);
      if (res.data?.requiresEmailVerification) {
        setVerificationNotice(
          res.data?.emailVerificationSent
            ? 'Account created. Please check your email inbox to verify your account before logging in.'
            : 'Account created. Email verification is enabled, but SMTP delivery is not configured on this server yet.'
        );
        return;
      }

      showToast({
        title: 'Account Created',
        message: 'Welcome to Aura Gym! Your member account is ready.',
        variant: 'success',
      });
      navigate(selectedPlanSlug ? `/checkout/${encodeURIComponent(selectedPlanSlug)}` : '/dashboard', { replace: true });
    } catch (err) {
      const fieldErrs = err.response?.data?.errors;
      const firstFieldErr = fieldErrs ? Object.values(fieldErrs)[0] : '';
      setServerError(firstFieldErr || err.response?.data?.message || 'Unable to create account.');
    }
  };

  const aside = (
    <div className="rounded-xl border border-border-subtle bg-surface-lowest p-8 xl:p-10 space-y-7">
      <div className="flex items-center justify-between gap-2">
        <Badge variant="accent" dot>
          Member Admissions Open
        </Badge>
        <Badge variant="neutral">Role: Member</Badge>
      </div>

      <div>
        <p className="text-label-sm uppercase tracking-widest text-accent font-bold">Uncompromising Performance</p>
        <h1 className="mt-2 font-display text-4xl xl:text-5xl font-extrabold uppercase tracking-tight text-text-primary leading-tight">
          Step Onto The <span className="text-accent">Platform.</span>
        </h1>
        <p className="mt-3 text-body-md text-text-secondary leading-relaxed">
          Create your Aura Gym member account to purchase plans online, track expiry dates, and download payment receipts.
        </p>
      </div>

      <div className="space-y-3">
        {[
          {
            icon: CreditCard,
            title: 'Razorpay Online Checkout',
            desc: 'Server-verified membership purchases for 1, 6, and 12 month plans.',
          },
          {
            icon: CalendarCheck,
            title: 'IST Calendar Validity',
            desc: 'Transparent start dates, expiry dates, and remaining-day tracking.',
          },
          {
            icon: ShieldCheck,
            title: 'Protected Member Portal',
            desc: 'Private access to your personal membership history and billing receipts.',
          },
        ].map((item) => (
          <div
            key={item.title}
            className="flex items-start gap-3.5 rounded-lg border border-border-divider bg-surface-card p-4"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-accent/15 text-accent">
              <item.icon className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-title-md text-text-primary">{item.title}</h3>
              <p className="mt-0.5 text-caption text-text-secondary">{item.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <AuthLayout aside={aside}>
      <SeoHead
        title="Create Member Account"
        description="Register a new Aura Gym member account to purchase memberships online and access your dashboard."
        path="/register"
      />

      <Card variant="highlighted" padding="lg">
        <span className="text-label-sm uppercase tracking-widest text-accent font-bold">New Member Onboarding</span>
        <h2 className="mt-1 font-display text-headline-md uppercase text-text-primary">Create Your Account</h2>
        <p className="mt-1 text-body-md text-text-secondary">
          Public registration creates a standard member account.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
          {verificationNotice && <Alert variant="info" title="Account Created" message={verificationNotice} />}

          {serverError && (
            <Alert
              variant="error"
              title="Registration Error"
              message={serverError}
              onDismiss={() => setServerError('')}
            />
          )}

          <FormField label="Full Name" htmlFor="reg-name" required error={errors.name?.message}>
            <Input
              id="reg-name"
              autoComplete="name"
              placeholder="Enter your full name"
              leftIcon={<User className="h-4 w-4" />}
              error={Boolean(errors.name)}
              {...register('name')}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Email Address" htmlFor="reg-email" required error={errors.email?.message}>
              <Input
                id="reg-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                leftIcon={<Mail className="h-4 w-4" />}
                error={Boolean(errors.email)}
                {...register('email')}
              />
            </FormField>

            <FormField label="Phone Number" htmlFor="reg-phone" required error={errors.phone?.message}>
              <Input
                id="reg-phone"
                type="tel"
                autoComplete="tel"
                placeholder="+91 98000 00000"
                leftIcon={<Phone className="h-4 w-4" />}
                error={Boolean(errors.phone)}
                {...register('phone')}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Password" htmlFor="reg-password" required error={errors.password?.message}>
              <PasswordInput
                id="reg-password"
                autoComplete="new-password"
                placeholder="Min 8 chars"
                error={Boolean(errors.password)}
                {...register('password')}
              />
            </FormField>

            <FormField label="Confirm Password" htmlFor="reg-confirm" required error={errors.confirmPassword?.message}>
              <PasswordInput
                id="reg-confirm"
                autoComplete="new-password"
                placeholder="Repeat password"
                error={Boolean(errors.confirmPassword)}
                {...register('confirmPassword')}
              />
            </FormField>
          </div>

          <div className="rounded border border-border-divider bg-canvas px-3.5 py-2.5">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-wider mb-1.5">
              <span className="text-text-muted">Password Strength</span>
              <span className="text-text-secondary">Upper, Lower, Number, 8+ Chars</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[1, 2, 3, 4].map((seg) => (
                <div
                  key={seg}
                  className={cn(
                    'h-1.5 rounded-full transition-colors',
                    strength >= seg ? (strength === 4 ? 'bg-status-success' : 'bg-accent') : 'bg-surface-elevated'
                  )}
                />
              ))}
            </div>
          </div>

          <FormField error={errors.acceptTerms?.message}>
            <Checkbox
              id="reg-terms"
              label={
                <span>
                  I accept the Aura Gym{' '}
                  <Link to="/faq" className="underline text-text-primary hover:text-accent">
                    Terms of Membership
                  </Link>{' '}
                  and{' '}
                  <Link to="/contact" className="underline text-text-primary hover:text-accent">
                    Privacy Policy
                  </Link>
                  .
                </span>
              }
              {...register('acceptTerms')}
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
            Create Member Account
          </Button>
        </form>

        <p className="mt-5 text-center text-body-md text-text-secondary">
          Already an Aura member?{' '}
          <Link to="/login" className="font-semibold text-accent hover:text-accent-hover">
            Sign In →
          </Link>
        </p>
      </Card>
    </AuthLayout>
  );
}
