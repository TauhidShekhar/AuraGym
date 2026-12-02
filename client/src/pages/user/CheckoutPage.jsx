import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Lock,
  QrCode,
  ShieldCheck,
  User,
  Wallet,
} from 'lucide-react';
import MemberDashboardLayout from '../../layouts/MemberDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Alert from '../../components/common/Alert';
import Skeleton from '../../components/common/Skeleton';
import ErrorState from '../../components/common/ErrorState';
import Spinner from '../../components/common/Spinner';
import Checkbox from '../../components/forms/Checkbox';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { publicService } from '../../services/publicService';
import { memberService } from '../../services/memberService';
import { paymentService } from '../../services/paymentService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { formatCurrencyINR, formatDateIST } from '../../utils/formatters';
import { loadRazorpayScript } from '../../utils/razorpayLoader';
import { cn } from '../../utils/cn';

const PAYMENT_METHODS = [
  { id: 'upi', label: 'UPI / QR', sub: 'GPay, PhonePe, Paytm, BHIM', icon: QrCode },
  { id: 'card', label: 'Credit & Debit Cards', sub: 'Visa, Mastercard, RuPay', icon: CreditCard },
  { id: 'netbanking', label: 'NetBanking', sub: 'HDFC, ICICI, SBI, Axis & more', icon: Building2 },
  { id: 'wallet', label: 'Wallets', sub: 'Amazon Pay, PhonePe Wallet', icon: Wallet },
];

export default function CheckoutPage() {
  const { planSlug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const planQuery = useAsyncData(() => publicService.getPlanById(planSlug), null, [planSlug]);
  const currentMemQuery = useAsyncData(() => memberService.getMyMembership(), null);

  const [selectedMethod, setSelectedMethod] = useState('upi');
  const [termsAccepted, setTermsAccepted] = useState(true);
  const [phase, setPhase] = useState('idle'); // idle | creating | checkout | verifying | polling
  const [errorMsg, setErrorMsg] = useState('');

  const plan = planQuery.data;
  const activeMembership =
    currentMemQuery.data?.status === 'Active' ? currentMemQuery.data : null;

  const isBusy = phase !== 'idle';

  const navigateSuccess = (payment, membership, isQueued = false) => {
    const orderId = payment?.razorpayOrderId || '';
    navigate(`/payment/success?orderId=${encodeURIComponent(orderId)}`, {
      replace: true,
      state: { payment, membership, isQueued },
    });
  };

  const navigateFailed = (orderId, reason) => {
    navigate(`/payment/failed?orderId=${encodeURIComponent(orderId || '')}`, {
      replace: true,
      state: {
        orderId,
        planSlug: plan?.slug || planSlug,
        planName: plan?.name || 'Membership Plan',
        amount: plan?.price,
        reason,
      },
    });
  };

  const pollOrderSettlement = async (orderId) => {
    setPhase('polling');
    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        const res = await paymentService.getOrderStatus(orderId);
        const p = res.data?.payment;
        const m = res.data?.membership;
        if (p?.paymentStatus === 'Paid' && m) {
          navigateSuccess(p, m);
          return true;
        }
        if (p?.paymentStatus === 'Failed') {
          navigateFailed(orderId, p.failureReason || 'Payment was declined.');
          return true;
        }
      } catch {
        // Ignore transient poll errors cleanly
      }
      await new Promise((r) => setTimeout(r, 1500));
    }
    return false;
  };

  const handleProceedToPayment = async () => {
    if (!plan || !termsAccepted || isBusy) return;
    setErrorMsg('');
    setPhase('creating');

    let orderData;
    try {
      const res = await paymentService.createOrder(plan.slug || plan._id);
      orderData = res.data;
    } catch (err) {
      setPhase('idle');
      setErrorMsg(err.response?.data?.message || 'Unable to initialize payment order. Please retry.');
      return;
    }

    let RazorpayConstructor;
    try {
      RazorpayConstructor = await loadRazorpayScript();
    } catch (err) {
      setPhase('idle');
      setErrorMsg(err.message || 'Unable to load Razorpay Checkout.');
      return;
    }

    setPhase('checkout');

    const rzp = new RazorpayConstructor({
      key: orderData.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
      amount: orderData.amountPaise,
      currency: orderData.currency || 'INR',
      name: 'Aura Gym',
      description: `${orderData.plan?.name || plan.name} (${orderData.plan?.durationMonths || plan.durationMonths} Month${(orderData.plan?.durationMonths || plan.durationMonths) > 1 ? 's' : ''})`,
      order_id: orderData.orderId,
      prefill: {
        name: user?.name || '',
        email: user?.email || '',
        contact: user?.phone || '',
      },
      notes: {
        preferredMethod: selectedMethod,
        planSlug: plan.slug,
      },
      theme: {
        color: '#E53935',
      },
      handler: async (rzpResponse) => {
        setPhase('verifying');
        try {
          const verifyRes = await paymentService.verifyPayment({
            razorpay_order_id: rzpResponse.razorpay_order_id || orderData.orderId,
            razorpay_payment_id: rzpResponse.razorpay_payment_id,
            razorpay_signature: rzpResponse.razorpay_signature,
          });

          const result = verifyRes.data;
          if (result?.pendingConfirmation) {
            const resolved = await pollOrderSettlement(orderData.orderId);
            if (!resolved) {
              setPhase('idle');
              setErrorMsg(
                'Your payment is awaiting final bank/webhook confirmation. Check Payment History shortly before retrying.'
              );
            }
            return;
          }

          showToast({
            title: 'Payment Verified',
            message: 'Your Aura Gym membership is now active.',
            variant: 'success',
          });
          navigateSuccess(result.payment, result.membership, result.isQueued);
        } catch (err) {
          const errMessage = err.response?.data?.message || 'Payment verification failed.';
          const status = err.response?.status;
          if (!status || status >= 500) {
            const resolved = await pollOrderSettlement(orderData.orderId);
            if (resolved) return;
          }
          setPhase('idle');
          navigateFailed(orderData.orderId, errMessage);
        }
      },
      modal: {
        ondismiss: async () => {
          // Check once if webhook already settled before marking idle
          try {
            const statusRes = await paymentService.getOrderStatus(orderData.orderId);
            if (statusRes.data?.payment?.paymentStatus === 'Paid' && statusRes.data?.membership) {
              navigateSuccess(statusRes.data.payment, statusRes.data.membership);
              return;
            }
          } catch {
            // Safe ignore
          }
          setPhase('idle');
          showToast({
            title: 'Checkout Closed',
            message: 'You dismissed Razorpay Checkout. No membership was activated.',
            variant: 'warning',
          });
        },
      },
    });

    if (typeof rzp.on === 'function') {
      rzp.on('payment.failed', async (failure) => {
        const reason =
          failure?.error?.description ||
          failure?.error?.reason ||
          'Payment authorization failed or was declined.';
        try {
          await paymentService.markPaymentFailed({
            razorpay_order_id: failure?.error?.metadata?.order_id || orderData.orderId,
            razorpay_payment_id: failure?.error?.metadata?.payment_id || undefined,
            reason,
          });
        } catch {
          // Safe ignore — order stays unactivated
        }
        setPhase('idle');
        navigateFailed(orderData.orderId, reason);
      });
    }

    rzp.open();
  };

  return (
    <MemberDashboardLayout>
      <SeoHead
        title="Membership Checkout"
        description="Complete your Aura Gym membership purchase securely with Razorpay."
        path={`/checkout/${planSlug}`}
        noIndex
      />

      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-label-sm uppercase tracking-widest text-accent font-bold">
              01. Membership / 02. Checkout / 03. Activation
            </p>
            <h1 className="mt-1 font-display text-headline-lg text-text-primary">Complete Your Membership</h1>
          </div>
          <Link to="/plans">
            <Button variant="secondary" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Change Plan
            </Button>
          </Link>
        </div>

        {planQuery.loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Skeleton className="lg:col-span-8 h-96" variant="card" />
            <Skeleton className="lg:col-span-4 h-72" variant="card" />
          </div>
        ) : planQuery.error || !plan ? (
          <ErrorState
            title="Membership Plan Unavailable"
            message={planQuery.error || 'Selected plan could not be loaded or is disabled.'}
            onRetry={planQuery.reload}
          />
        ) : (
          <>
            {errorMsg && (
              <Alert variant="error" title="Checkout Error" message={errorMsg} onDismiss={() => setErrorMsg('')} />
            )}

            {(phase === 'verifying' || phase === 'polling') && (
              <Card variant="highlighted" padding="lg" className="flex items-center gap-4">
                <Spinner size="md" label="Verifying payment..." />
                <div>
                  <h2 className="font-display text-headline-sm text-text-primary">
                    {phase === 'polling'
                      ? 'Confirming Payment Status...'
                      : 'Verifying Razorpay Signature...'}
                  </h2>
                  <p className="text-body-md text-text-secondary">
                    Please keep this tab open while Aura Gym verifies your transaction and activates your membership.
                  </p>
                </div>
              </Card>
            )}

            {activeMembership && (
              <Alert
                variant="info"
                title="Active Membership Detected — Fair Renewal Queuing"
                message={`You currently have an active ${activeMembership.planSnapshot?.name || 'membership'} valid until ${formatDateIST(activeMembership.endDate)}. Completing this purchase queues your new term to begin automatically after expiry.`}
              />
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column */}
              <div className="lg:col-span-7 xl:col-span-8 space-y-6">
                {/* 1) Selected Plan Summary */}
                <Card variant="highlighted" padding="lg" className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {plan.isPopular && <Badge variant="solidAccent">Popular</Badge>}
                        <Badge variant="neutral">
                          {plan.durationMonths} Calendar Month{plan.durationMonths > 1 ? 's' : ''}
                        </Badge>
                      </div>
                      <h2 className="font-display text-headline-md text-text-primary">{plan.name}</h2>
                      {plan.description && <p className="text-body-md text-text-secondary">{plan.description}</p>}
                    </div>
                    <div className="sm:text-right shrink-0">
                      <p className="text-label-sm uppercase tracking-wider text-text-muted">Total Plan Fee</p>
                      <p className="mt-1 font-display text-display-sm text-text-primary tabular-nums">
                        {formatCurrencyINR(plan.price)}
                      </p>
                      <p className="text-caption text-accent">
                        Calculated in server timezone (Asia/Kolkata)
                      </p>
                    </div>
                  </div>

                  {Array.isArray(plan.benefits) && plan.benefits.length > 0 && (
                    <div className="rounded-lg border border-border-subtle bg-surface-secondary p-4 space-y-3">
                      <p className="text-label-sm uppercase tracking-wider text-text-muted font-bold">
                        Included Membership Benefits
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {plan.benefits.map((b) => (
                          <div key={b} className="flex items-start gap-2 text-body-md text-text-primary">
                            <CheckCircle2 className="h-4 w-4 text-accent shrink-0 mt-1" />
                            <span>{b}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </Card>

                {/* 2) Member Details */}
                <Card padding="lg" className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <User className="h-5 w-5 text-accent" />
                      <h3 className="font-display text-headline-sm text-text-primary">Member Details</h3>
                    </div>
                    <Link to="/dashboard/profile" className="text-label-md uppercase text-accent hover:text-accent-hover">
                      Edit
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="rounded-lg border border-border-subtle bg-surface-secondary p-3.5 min-w-0">
                      <p className="text-label-sm uppercase text-text-muted">Full Name</p>
                      <p className="mt-1 font-semibold text-text-primary truncate">{user?.name || '—'}</p>
                    </div>
                    <div className="rounded-lg border border-border-subtle bg-surface-secondary p-3.5 min-w-0">
                      <p className="text-label-sm uppercase text-text-muted">Email</p>
                      <p className="mt-1 font-semibold text-text-primary truncate">{user?.email || '—'}</p>
                    </div>
                    <div className="rounded-lg border border-border-subtle bg-surface-secondary p-3.5 min-w-0">
                      <p className="text-label-sm uppercase text-text-muted">Phone</p>
                      <p className="mt-1 font-semibold text-text-primary tabular-nums truncate">{user?.phone || '—'}</p>
                    </div>
                  </div>
                </Card>

                {/* 3) Preferred Payment Method Selector */}
                <Card padding="lg" className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CreditCard className="h-5 w-5 text-accent" />
                      <h3 className="font-display text-headline-sm text-text-primary">Payment Method</h3>
                    </div>
                    <Badge variant="neutral">Razorpay Secure Gateway</Badge>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {PAYMENT_METHODS.map((m) => {
                      const Icon = m.icon;
                      const active = selectedMethod === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSelectedMethod(m.id)}
                          disabled={isBusy}
                          className={cn(
                            'text-left rounded-lg border p-4 transition-colors flex items-start gap-3',
                            active
                              ? 'border-accent bg-accent/10'
                              : 'border-border-subtle bg-surface-secondary hover:bg-surface-elevated'
                          )}
                        >
                          <div
                            className={cn(
                              'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
                              active ? 'bg-accent text-white' : 'bg-surface-elevated text-text-secondary'
                            )}
                          >
                            <Icon className="h-5 w-5" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-text-primary">{m.label}</p>
                            <p className="text-caption text-text-muted truncate">{m.sub}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </Card>
              </div>

              {/* Right Column: Sticky Order Summary */}
              <aside className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24">
                <Card padding="lg" className="space-y-5 border-t-4 border-t-accent">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-headline-sm text-text-primary">Order Summary</h3>
                    <span className="text-label-sm uppercase text-accent font-bold">INR ₹</span>
                  </div>

                  <div className="rounded-lg border border-border-subtle bg-surface-secondary p-4 space-y-3">
                    <div className="flex items-center justify-between text-body-md">
                      <span className="text-text-secondary">{plan.name}</span>
                      <span className="font-semibold text-text-primary tabular-nums">{formatCurrencyINR(plan.price)}</span>
                    </div>
                    <div className="flex items-center justify-between text-body-md">
                      <span className="text-text-secondary">Validity Term</span>
                      <span className="text-text-primary tabular-nums">
                        {plan.durationMonths} Month{plan.durationMonths > 1 ? 's' : ''}
                      </span>
                    </div>
                    <div className="h-px bg-border-divider" />
                    <div className="flex items-baseline justify-between">
                      <span className="font-semibold text-text-primary">Total Payable</span>
                      <span className="font-display text-headline-lg text-text-primary tabular-nums">
                        {formatCurrencyINR(plan.price)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-caption text-text-muted">
                    <CalendarClock className="h-4 w-4 text-accent shrink-0" />
                    <span>Trusted price fetched strictly from MongoDB on payment order creation.</span>
                  </div>

                  <Checkbox
                    id="checkout-terms"
                    label="I agree to Aura Gym Membership Terms & Conditions and server-verified activation policy."
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    disabled={isBusy}
                  />

                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    fullWidth
                    loading={isBusy}
                    disabled={!termsAccepted || isBusy}
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                    onClick={handleProceedToPayment}
                  >
                    {phase === 'creating'
                      ? 'Initializing Order...'
                      : phase === 'checkout'
                        ? 'Completing in Razorpay...'
                        : phase === 'verifying' || phase === 'polling'
                          ? 'Verifying Payment...'
                          : 'Proceed to Secure Payment'}
                  </Button>

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <div className="rounded bg-surface-secondary border border-border-subtle py-2 px-3 flex items-center justify-center gap-1.5 text-label-sm uppercase text-text-muted">
                      <Lock className="h-3.5 w-3.5 text-accent" />
                      <span>256-Bit SSL</span>
                    </div>
                    <div className="rounded bg-surface-secondary border border-border-subtle py-2 px-3 flex items-center justify-center gap-1.5 text-label-sm uppercase text-text-muted">
                      <ShieldCheck className="h-3.5 w-3.5 text-accent" />
                      <span>Razorpay Verified</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-1.5 text-caption text-text-muted">
                    <BadgeCheck className="h-4 w-4 text-status-success" />
                    <span>Instant Member Dashboard activation</span>
                  </div>
                </Card>
              </aside>
            </div>
          </>
        )}
      </div>
    </MemberDashboardLayout>
  );
}
