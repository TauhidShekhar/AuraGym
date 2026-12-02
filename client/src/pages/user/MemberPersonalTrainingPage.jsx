import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Bell,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Dumbbell,
  Plus,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import MemberDashboardLayout from '../../layouts/MemberDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import PageHeader from '../../components/layout/PageHeader';
import StatCard from '../../components/dashboard/StatCard';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Alert from '../../components/common/Alert';
import Skeleton from '../../components/common/Skeleton';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import FormField from '../../components/forms/FormField';
import Input from '../../components/forms/Input';
import Select from '../../components/forms/Select';
import BookingCalendar from '../../components/training/BookingCalendar';
import EnrollmentBookingModal from '../../components/training/EnrollmentBookingModal';
import { trainingService } from '../../services/trainingService';
import { paymentService } from '../../services/paymentService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrencyINR, formatDateIST } from '../../utils/formatters';
import { cn } from '../../utils/cn';

const ENROLLMENT_STATUS_BADGE = {
  Pending: 'warning',
  'Awaiting Payment': 'warning',
  Approved: 'info',
  Assigned: 'info',
  Active: 'success',
  Completed: 'success',
  Cancelled: 'danger',
  Rejected: 'danger',
};

const ATTENDANCE_BADGE = {
  Present: 'success',
  Late: 'warning',
  Absent: 'danger',
  Cancelled: 'neutral',
};

function loadRazorpaySdk() {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function getTomorrowIST() {
  const dt = new Date(Date.now() + 330 * 60 * 1000 + 86400000);
  return dt.toISOString().slice(0, 10);
}

export default function MemberPersonalTrainingPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const overviewQuery = useAsyncData(trainingService.getMemberOverview, null);
  const data = overviewQuery.data || {};
  const enrollments = useMemo(() => data.enrollments || [], [data.enrollments]);
  const bookings = useMemo(() => data.bookings || [], [data.bookings]);
  const workoutPlans = useMemo(() => data.workoutPlans || [], [data.workoutPlans]);
  const attendance = useMemo(() => data.attendance || [], [data.attendance]);
  const progress = useMemo(() => data.progress || [], [data.progress]);
  const payments = useMemo(() => data.payments || [], [data.payments]);
  const notifications = useMemo(() => data.notifications || [], [data.notifications]);
  const policy = data.policy || {};

  const [activeTab, setActiveTab] = useState('overview');
  const [wizardOpen, setWizardOpen] = useState(false);
  const [payingEnrollmentId, setPayingEnrollmentId] = useState('');

  // Book Session against an active enrollment
  const [quickBookEnrollment, setQuickBookEnrollment] = useState(null);
  const [quickDate, setQuickDate] = useState(getTomorrowIST);
  const [quickSlotsData, setQuickSlotsData] = useState(null);
  const [quickSlotsLoading, setQuickSlotsLoading] = useState(false);
  const [quickStartTime, setQuickStartTime] = useState('');
  const [quickNotes, setQuickNotes] = useState('');
  const [quickSubmitting, setQuickSubmitting] = useState(false);

  // Reschedule / Cancel Modal state
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleSlotsData, setRescheduleSlotsData] = useState(null);
  const [rescheduleSlotsLoading, setRescheduleSlotsLoading] = useState(false);
  const [rescheduleStartTime, setRescheduleStartTime] = useState('');
  const [rescheduleSubmitting, setRescheduleSubmitting] = useState(false);

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelSubmitting, setCancelSubmitting] = useState(false);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const totalRemainingCredits = useMemo(
    () =>
      enrollments
        .filter((e) => ['Active', 'Assigned', 'Approved'].includes(e.status))
        .reduce((sum, e) => sum + Number(e.remainingSessions || 0), 0),
    [enrollments]
  );

  const upcomingCount = useMemo(
    () => bookings.filter((b) => ['Pending', 'Confirmed', 'Assigned', 'Rescheduled'].includes(b.status)).length,
    [bookings]
  );

  const fetchSlots = async (trainerId, date, durationMinutes, setData, setLoading, setStart) => {
    if (!trainerId || !date) return;
    setLoading(true);
    try {
      const result = await trainingService.getTrainerSlots(trainerId, date, durationMinutes || 60);
      setData(result);
      const firstOpen = (result?.slots || []).find((s) => s.available);
      setStart(firstOpen?.startTime || '');
    } catch {
      setData(null);
      setStart('');
    } finally {
      setLoading(false);
    }
  };

  const openQuickBook = (enrollment) => {
    const initialDate = getTomorrowIST();
    setQuickBookEnrollment(enrollment);
    setQuickDate(initialDate);
    setQuickNotes('');
    fetchSlots(
      enrollment.trainerId?._id || enrollment.trainerId,
      initialDate,
      enrollment.programId?.sessionDurationMinutes || 60,
      setQuickSlotsData,
      setQuickSlotsLoading,
      setQuickStartTime
    );
  };

  const handleQuickBookSubmit = async (e) => {
    e.preventDefault();
    if (!quickBookEnrollment || !quickStartTime) {
      showToast('Please select an available IST time slot.', 'error');
      return;
    }
    setQuickSubmitting(true);
    try {
      await trainingService.bookMemberSession({
        enrollmentId: quickBookEnrollment._id,
        programId: quickBookEnrollment.programId?._id || quickBookEnrollment.programId,
        trainerId: quickBookEnrollment.trainerId?._id || quickBookEnrollment.trainerId,
        trainingType: quickBookEnrollment.trainingType || 'One-to-One',
        sessionDate: quickDate,
        startTime: quickStartTime,
        memberNotes: quickNotes.trim(),
      });
      showToast('Personal training session confirmed!', 'success');
      setQuickBookEnrollment(null);
      overviewQuery.reload();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Unable to book session.', 'error');
    } finally {
      setQuickSubmitting(false);
    }
  };

  const openReschedule = (booking) => {
    const initDate = booking.sessionDate || getTomorrowIST();
    setRescheduleTarget(booking);
    setRescheduleDate(initDate);
    fetchSlots(
      booking.trainerId?._id || booking.trainerId,
      initDate,
      booking.durationMinutes || 60,
      setRescheduleSlotsData,
      setRescheduleSlotsLoading,
      setRescheduleStartTime
    );
  };

  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    if (!rescheduleTarget || !rescheduleStartTime) {
      showToast('Select an available new time slot.', 'error');
      return;
    }
    setRescheduleSubmitting(true);
    try {
      await trainingService.updateMemberBooking(rescheduleTarget._id, {
        sessionDate: rescheduleDate,
        startTime: rescheduleStartTime,
      });
      showToast('Session rescheduled successfully.', 'success');
      setRescheduleTarget(null);
      overviewQuery.reload();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Could not reschedule session.', 'error');
    } finally {
      setRescheduleSubmitting(false);
    }
  };

  const handleCancelSubmit = async (e) => {
    e.preventDefault();
    if (!cancelTarget) return;
    setCancelSubmitting(true);
    try {
      await trainingService.updateMemberBooking(cancelTarget._id, {
        status: 'Cancelled',
        cancellationReason: cancelReason.trim() || 'Cancelled by member',
      });
      showToast('Booking cancelled and eligible session credit restored.', 'success');
      setCancelTarget(null);
      setCancelReason('');
      overviewQuery.reload();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Cancellation failed.', 'error');
    } finally {
      setCancelSubmitting(false);
    }
  };

  const handlePayEnrollment = async (enrollment) => {
    const pkgId = enrollment.packageId?._id || enrollment.packageId;
    if (!pkgId) {
      showToast('No package attached to this enrollment.', 'error');
      return;
    }
    setPayingEnrollmentId(enrollment._id);
    try {
      const sdkLoaded = await loadRazorpaySdk();
      if (!sdkLoaded) {
        showToast('Razorpay SDK could not load. Check your internet connection.', 'error');
        setPayingEnrollmentId('');
        return;
      }

      const orderRes = await trainingService.createPTPaymentOrder({
        packageId: pkgId,
        enrollmentId: enrollment._id,
        trainerId: enrollment.trainerId?._id || enrollment.trainerId || undefined,
      });

      const orderData = orderRes.data;
      const options = {
        key: orderData.keyId,
        amount: orderData.amountPaise,
        currency: orderData.currency || 'INR',
        name: 'Aura Gym Personal Training',
        description: `${enrollment.packageId?.name || 'PT Package'} (${enrollment.enrollmentCode})`,
        order_id: orderData.orderId,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          contact: user?.phone || '',
        },
        theme: { color: '#ef4444' },
        handler: async (rzpResponse) => {
          try {
            await paymentService.verifyPayment(rzpResponse);
            showToast('PT payment verified and package activated!', 'success');
            overviewQuery.reload();
          } catch (err) {
            showToast(err?.response?.data?.message || 'Payment verification failed.', 'error');
          } finally {
            setPayingEnrollmentId('');
          }
        },
        modal: {
          ondismiss: () => setPayingEnrollmentId(''),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        showToast(resp?.error?.description || 'Payment failed.', 'error');
        setPayingEnrollmentId('');
      });
      rzp.open();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Unable to start Razorpay checkout.', 'error');
      setPayingEnrollmentId('');
    }
  };

  const handleMarkNotificationRead = async (id) => {
    try {
      await trainingService.markMemberNotificationRead(id);
      overviewQuery.reload();
    } catch {
      // keep silent UI update fallback
    }
  };

  const tabs = [
    { id: 'overview', label: 'Enrollments & Packages', icon: ClipboardList },
    { id: 'bookings', label: `Schedule (${upcomingCount})`, icon: CalendarCheck },
    { id: 'workouts', label: `Workout Plans (${workoutPlans.length})`, icon: Dumbbell },
    { id: 'progress', label: 'Attendance & Progress', icon: TrendingUp },
    { id: 'payments', label: `PT Payments & Alerts${unreadCount ? ` (${unreadCount})` : ''}`, icon: CreditCard },
  ];

  return (
    <MemberDashboardLayout>
      <SeoHead
        title="My Personal Training"
        description="Manage personal training programs, schedules, workout plans, and progress."
        path="/dashboard/personal-training"
        noIndex
      />

      <div className="space-y-6">
        <PageHeader
          eyebrow="Personal Coaching Hub"
          title="My Personal Training"
          subtitle="Track your active PT packages, book coach sessions in IST, review custom workout splits, and monitor body progress."
          actions={
            <div className="flex flex-wrap items-center gap-2.5">
              <Link to="/training-programs">
                <Button variant="secondary" size="sm">
                  Explore Programs
                </Button>
              </Link>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={() => setWizardOpen(true)}
              >
                New PT Enrollment
              </Button>
            </div>
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard label="Active / Queued Enrollments" value={enrollments.length} icon={<ClipboardList className="h-4 w-4" />} />
          <StatCard label="Remaining Session Credits" value={totalRemainingCredits} icon={<CheckCircle2 className="h-4 w-4" />} />
          <StatCard label="Upcoming PT Sessions" value={upcomingCount} icon={<CalendarCheck className="h-4 w-4" />} />
          <StatCard label="Workout Plans & Logs" value={`${workoutPlans.length} / ${progress.length}`} icon={<Activity className="h-4 w-4" />} />
        </div>

        {/* Section Pills */}
        <div className="flex flex-wrap gap-2 border-b border-border-divider pb-3">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-body-md font-medium transition-colors',
                  active
                    ? 'bg-accent text-white shadow-sm'
                    : 'bg-surface-secondary text-text-secondary hover:bg-surface-elevated hover:text-text-primary'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {overviewQuery.loading && !overviewQuery.data ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((i) => (
              <Card key={i} padding="lg">
                <Skeleton className="h-40 w-full" variant="card" />
              </Card>
            ))}
          </div>
        ) : overviewQuery.error ? (
          <ErrorState
            title="Unable to Load Personal Training Data"
            message={overviewQuery.error}
            onRetry={overviewQuery.reload}
          />
        ) : (
          <>
            {/* TAB 1: OVERVIEW & ENROLLMENTS */}
            {activeTab === 'overview' && (
              <div className="space-y-4">
                {enrollments.length === 0 ? (
                  <EmptyState
                    icon={<Dumbbell className="h-7 w-7 text-text-muted" />}
                    title="No Personal Training Enrollments Yet"
                    description="Browse our certified Aura Gym coaches and strength/conditioning programs to enroll or book your first session."
                    actionLabel="Book Personal Training"
                    onAction={() => setWizardOpen(true)}
                  />
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {enrollments.map((enr) => {
                      const canBook =
                        ['Active', 'Assigned', 'Approved'].includes(enr.status) &&
                        enr.trainerId &&
                        (enr.totalSessions === 0 || enr.remainingSessions > 0);

                      return (
                        <Card key={enr._id} padding="md" className="space-y-4">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <span className="text-caption text-accent uppercase tracking-widest font-semibold">
                                {enr.enrollmentCode}
                              </span>
                              <h3 className="mt-0.5 font-display text-headline-sm text-text-primary">
                                {enr.programId?.name || 'Personal Training'}
                              </h3>
                              <p className="text-caption text-text-secondary">
                                {enr.packageId?.name
                                  ? `${enr.packageId.name} • ${enr.trainingType}`
                                  : `Inquiry • ${enr.trainingType}`}
                              </p>
                            </div>
                            <Badge variant={ENROLLMENT_STATUS_BADGE[enr.status] || 'neutral'}>
                              {enr.status}
                            </Badge>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-lg border border-border-divider bg-surface-secondary/60 p-3 text-caption">
                            <div>
                              <span className="text-text-muted block">Assigned Coach</span>
                              <span className="text-text-primary font-medium">
                                {enr.trainerId?.name || 'Pending Assignment'}
                              </span>
                            </div>
                            <div>
                              <span className="text-text-muted block">Session Credits</span>
                              <span className="text-text-primary font-semibold tabular-nums">
                                {enr.totalSessions > 0
                                  ? `${enr.remainingSessions} / ${enr.totalSessions} left`
                                  : 'Inquiry / Flex'}
                              </span>
                            </div>
                            <div>
                              <span className="text-text-muted block">Valid Until</span>
                              <span className="text-text-primary tabular-nums">
                                {enr.endDate ? formatDateIST(enr.endDate) : 'On Activation'}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            {enr.status === 'Awaiting Payment' && enr.packageId && (
                              <Button
                                variant="primary"
                                size="sm"
                                leftIcon={<CreditCard className="h-4 w-4" />}
                                loading={payingEnrollmentId === enr._id}
                                onClick={() => handlePayEnrollment(enr)}
                              >
                                Pay {formatCurrencyINR(enr.priceQuoted || enr.packageId.discountPrice || enr.packageId.price)}
                              </Button>
                            )}

                            {canBook && (
                              <Button
                                variant="primary"
                                size="sm"
                                leftIcon={<CalendarCheck className="h-4 w-4" />}
                                onClick={() => openQuickBook(enr)}
                              >
                                Book Next Session
                              </Button>
                            )}

                            {enr.trainerId?.slug && (
                              <Link
                                to={`/trainers/${enr.trainerId.slug}`}
                                className="text-caption text-accent hover:underline ml-auto"
                              >
                                View Coach Profile →
                              </Link>
                            )}
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: SCHEDULE & BOOKINGS */}
            {activeTab === 'bookings' && (
              <div className="space-y-4">
                {policy?.cancellationNoticeHours > 0 && (
                  <Alert
                    variant="info"
                    title="Booking & Cancellation Policy"
                    description={`Rescheduling or cancelling bookings requires at least ${policy.cancellationNoticeHours} hour(s) notice before session start time (Asia/Kolkata).`}
                  />
                )}
                <BookingCalendar
                  bookings={bookings}
                  showClient={false}
                  showTrainer
                  renderActions={(booking) => {
                    const modifiable = !['Completed', 'Cancelled', 'Rejected'].includes(booking.status);
                    if (!modifiable) return null;
                    return (
                      <div className="flex flex-wrap gap-2">
                        {policy?.allowMemberReschedule !== false && (
                          <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                            onClick={() => openReschedule(booking)}
                          >
                            Reschedule
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-status-danger hover:text-status-danger"
                          onClick={() => {
                            setCancelTarget(booking);
                            setCancelReason('');
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    );
                  }}
                />
              </div>
            )}

            {/* TAB 3: WORKOUT PLANS */}
            {activeTab === 'workouts' && (
              <div className="space-y-4">
                {workoutPlans.length === 0 ? (
                  <EmptyState
                    icon={<Dumbbell className="h-7 w-7 text-text-muted" />}
                    title="No Workout Plans Assigned Yet"
                    description="Once your assigned Aura Gym trainer publishes your custom training split, exercises, sets, and rest intervals will appear here."
                  />
                ) : (
                  <div className="space-y-4">
                    {workoutPlans.map((plan) => (
                      <Card key={plan._id} padding="lg" className="space-y-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-display text-headline-sm text-text-primary">{plan.title}</h3>
                              <Badge variant={plan.status === 'Active' ? 'success' : 'neutral'}>
                                {plan.status}
                              </Badge>
                            </div>
                            <p className="mt-1 text-caption text-text-secondary">
                              Coach: {plan.trainerId?.name || 'Aura Coach'}
                              {plan.programId?.name ? ` • Program: ${plan.programId.name}` : ''}
                              {plan.goal ? ` • Goal: ${plan.goal}` : ''}
                            </p>
                          </div>
                          {plan.startDate && (
                            <Badge variant="accent">Since {formatDateIST(plan.startDate)}</Badge>
                          )}
                        </div>

                        {plan.notes && (
                          <p className="text-body-md text-text-secondary rounded-lg border border-border-divider bg-surface-secondary/50 p-3">
                            {plan.notes}
                          </p>
                        )}

                        {Array.isArray(plan.weeklyDays) && plan.weeklyDays.length > 0 && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {plan.weeklyDays.map((day, dIdx) => (
                              <div
                                key={`${plan._id}-day-${dIdx}`}
                                className="rounded-lg border border-border-divider bg-surface-secondary/70 p-4 space-y-2.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-semibold text-body-md text-text-primary">
                                    {day.dayLabel || `Day ${dIdx + 1}`}
                                  </span>
                                  {day.focus && <span className="text-caption text-accent">{day.focus}</span>}
                                </div>
                                <div className="space-y-2">
                                  {(day.exercises || []).map((ex, eIdx) => (
                                    <div
                                      key={`${plan._id}-d${dIdx}-e${eIdx}`}
                                      className="flex items-start justify-between gap-2 border-t border-border-divider pt-2 text-caption"
                                    >
                                      <div>
                                        <p className="font-medium text-text-primary">{ex.name}</p>
                                        {(ex.instructions || ex.description) && (
                                          <p className="text-text-muted">{ex.instructions || ex.description}</p>
                                        )}
                                      </div>
                                      <span className="shrink-0 tabular-nums text-text-secondary font-medium">
                                        {ex.sets} × {ex.reps}
                                        {ex.restSeconds ? ` • ${ex.restSeconds}s` : ''}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: ATTENDANCE & PROGRESS */}
            {activeTab === 'progress' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <Card padding="lg" className="lg:col-span-6 space-y-4">
                  <h3 className="font-display text-headline-sm text-text-primary">Session Attendance Log</h3>
                  {attendance.length === 0 ? (
                    <EmptyState
                      icon={<CheckCircle2 className="h-6 w-6 text-text-muted" />}
                      title="No Attendance Records Yet"
                      description="Trainer-marked session check-ins will be logged here."
                    />
                  ) : (
                    <div className="space-y-2.5">
                      {attendance.map((rec) => (
                        <div
                          key={rec._id}
                          className="flex items-center justify-between gap-3 rounded-lg border border-border-divider bg-surface-secondary/60 px-3.5 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="text-body-md font-medium text-text-primary truncate">
                              {rec.bookingId?.bookingCode || 'PT Session'} • {rec.trainerId?.name || 'Coach'}
                            </p>
                            <p className="text-caption text-text-muted tabular-nums">
                              {rec.sessionDate} {rec.bookingId?.startTime ? `@ ${rec.bookingId.startTime} IST` : ''}
                            </p>
                            {(rec.notes || rec.sessionSummary) && (
                              <p className="mt-1 text-caption text-text-secondary">{rec.notes || rec.sessionSummary}</p>
                            )}
                          </div>
                          <Badge variant={ATTENDANCE_BADGE[rec.status] || 'neutral'}>{rec.status}</Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>

                <Card padding="lg" className="lg:col-span-6 space-y-4">
                  <h3 className="font-display text-headline-sm text-text-primary">Client Progress & Milestones</h3>
                  {progress.length === 0 ? (
                    <EmptyState
                      icon={<TrendingUp className="h-6 w-6 text-text-muted" />}
                      title="No Progress Entries Logged Yet"
                      description="Your coach will record weight, body composition, and strength PR updates here."
                    />
                  ) : (
                    <div className="space-y-3">
                      {progress.map((entry) => (
                        <div
                          key={entry._id}
                          className="rounded-lg border border-border-divider bg-surface-secondary/60 p-3.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-body-md font-semibold text-text-primary">
                              {entry.strengthMilestones?.[0] || entry.trainerId?.name || 'Progress Check-In'}
                            </span>
                            <span className="text-caption text-text-muted tabular-nums">
                              {formatDateIST(entry.progressDate)}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-3 text-caption text-text-secondary tabular-nums">
                            {entry.consistencyScore != null && (
                              <span>Consistency: <strong className="text-text-primary">{entry.consistencyScore}%</strong></span>
                            )}
                            {entry.goalProgressPercent != null && (
                              <span>Goal Progress: <strong className="text-text-primary">{entry.goalProgressPercent}%</strong></span>
                            )}
                            {entry.optionalMetrics?.consented && entry.optionalMetrics?.weightKg != null && (
                              <span>Weight: <strong className="text-text-primary">{entry.optionalMetrics.weightKg} kg</strong></span>
                            )}
                            {entry.optionalMetrics?.consented && entry.optionalMetrics?.bodyFatPercent != null && (
                              <span>Body Fat: <strong className="text-text-primary">{entry.optionalMetrics.bodyFatPercent}%</strong></span>
                            )}
                          </div>
                          {Array.isArray(entry.exercisePerformance) && entry.exercisePerformance.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                              {entry.exercisePerformance.map((p, idx) => (
                                <Badge key={idx} variant="neutral">
                                  {p.exercise}: {p.value}
                                </Badge>
                              ))}
                            </div>
                          )}
                          {entry.observations && (
                            <p className="text-caption text-accent">{entry.observations}</p>
                          )}
                          {entry.notes && (
                            <p className="text-caption text-text-secondary">{entry.notes}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            )}

            {/* TAB 5: PT PAYMENTS & NOTIFICATIONS */}
            {activeTab === 'payments' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <Card padding="lg" className="lg:col-span-6 space-y-4">
                  <h3 className="font-display text-headline-sm text-text-primary">Personal Training Payments</h3>
                  {payments.length === 0 ? (
                    <EmptyState
                      icon={<CreditCard className="h-6 w-6 text-text-muted" />}
                      title="No PT Payments Recorded"
                      description="Razorpay transactions for PT packages appear here with order receipts."
                    />
                  ) : (
                    <div className="space-y-2.5">
                      {payments.map((pay) => (
                        <div
                          key={pay._id}
                          className="rounded-lg border border-border-divider bg-surface-secondary/60 p-3.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-headline-sm text-text-primary tabular-nums">
                              {formatCurrencyINR(pay.amount)}
                            </span>
                            <Badge variant={pay.paymentStatus === 'Paid' ? 'success' : pay.paymentStatus === 'Refunded' ? 'info' : 'warning'}>
                              {pay.paymentStatus}
                            </Badge>
                          </div>
                          <p className="text-caption text-text-secondary">
                            {pay.ptPackageId?.name || pay.ptSnapshot?.packageName || 'PT Package'}
                            {pay.ptEnrollmentId?.enrollmentCode ? ` • ${pay.ptEnrollmentId.enrollmentCode}` : ''}
                          </p>
                          <p className="text-caption text-text-muted break-all tabular-nums">
                            Order: {pay.razorpayOrderId} • {formatDateIST(pay.createdAt)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>

                <Card padding="lg" className="lg:col-span-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-headline-sm text-text-primary">Training Alerts & Updates</h3>
                    {unreadCount > 0 && <Badge variant="accent">{unreadCount} unread</Badge>}
                  </div>
                  {notifications.length === 0 ? (
                    <EmptyState
                      icon={<Bell className="h-6 w-6 text-text-muted" />}
                      title="No Notifications Yet"
                      description="Schedule confirmations, trainer assignments, and workout updates appear here."
                    />
                  ) : (
                    <div className="space-y-2.5">
                      {notifications.map((n) => (
                        <div
                          key={n._id}
                          className={cn(
                            'rounded-lg border p-3.5 space-y-1.5',
                            n.isRead
                              ? 'border-border-divider bg-surface-secondary/40'
                              : 'border-accent/40 bg-accent/5'
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-body-md font-semibold text-text-primary">{n.title}</p>
                            {!n.isRead && (
                              <button
                                type="button"
                                onClick={() => handleMarkNotificationRead(n._id)}
                                className="text-caption text-accent hover:underline shrink-0"
                              >
                                Mark read
                              </button>
                            )}
                          </div>
                          <p className="text-caption text-text-secondary">{n.message}</p>
                          <p className="text-caption text-text-muted tabular-nums">{formatDateIST(n.createdAt)}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            )}
          </>
        )}
      </div>

      {/* Quick Session Booking Modal against Existing Enrollment */}
      <Modal
        isOpen={Boolean(quickBookEnrollment)}
        onClose={() => setQuickBookEnrollment(null)}
        title="Book Personal Training Session"
        subtitle={
          quickBookEnrollment
            ? `${quickBookEnrollment.programId?.name || 'Training'} with ${quickBookEnrollment.trainerId?.name || 'Coach'}`
            : ''
        }
        size="md"
      >
        <form onSubmit={handleQuickBookSubmit} className="space-y-4">
          <FormField label="Session Date (IST)" required>
            <Input
              type="date"
              min={new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10)}
              value={quickDate}
              onChange={(e) => {
                const nextDate = e.target.value;
                setQuickDate(nextDate);
                fetchSlots(
                  quickBookEnrollment?.trainerId?._id || quickBookEnrollment?.trainerId,
                  nextDate,
                  quickBookEnrollment?.programId?.sessionDurationMinutes || 60,
                  setQuickSlotsData,
                  setQuickSlotsLoading,
                  setQuickStartTime
                );
              }}
            />
          </FormField>

          <FormField label="Available IST Time Slots" required>
            {quickSlotsLoading ? (
              <Skeleton className="h-20 w-full" />
            ) : !quickSlotsData?.slots?.length ? (
              <p className="text-caption text-text-muted">
                {quickSlotsData?.reason || 'No slots available on this date.'}
              </p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-1">
                {quickSlotsData.slots.map((slot) => (
                  <button
                    key={slot.startTime}
                    type="button"
                    disabled={!slot.available}
                    onClick={() => setQuickStartTime(slot.startTime)}
                    className={cn(
                      'rounded-md border px-2.5 py-2 text-caption font-medium tabular-nums transition-colors',
                      !slot.available
                        ? 'border-border-divider bg-surface-secondary/40 text-text-muted line-through cursor-not-allowed'
                        : quickStartTime === slot.startTime
                          ? 'border-accent bg-accent text-white'
                          : 'border-border-subtle bg-surface-secondary text-text-primary hover:border-accent/60'
                    )}
                  >
                    {slot.startTime}
                  </button>
                ))}
              </div>
            )}
          </FormField>

          <FormField label="Focus Notes (Optional)">
            <Input
              value={quickNotes}
              onChange={(e) => setQuickNotes(e.target.value)}
              placeholder="e.g., Lower body squat mechanics check"
            />
          </FormField>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="secondary" onClick={() => setQuickBookEnrollment(null)}>
              Close
            </Button>
            <Button type="submit" variant="primary" loading={quickSubmitting} disabled={!quickStartTime}>
              Confirm Booking
            </Button>
          </div>
        </form>
      </Modal>

      {/* Reschedule Booking Modal */}
      <Modal
        isOpen={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule Training Session"
        subtitle={rescheduleTarget ? `${rescheduleTarget.bookingCode} • Current: ${rescheduleTarget.sessionDate} ${rescheduleTarget.startTime}` : ''}
        size="md"
      >
        <form onSubmit={handleRescheduleSubmit} className="space-y-4">
          <FormField label="New Session Date (IST)" required>
            <Input
              type="date"
              min={new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10)}
              value={rescheduleDate}
              onChange={(e) => {
                const nextDate = e.target.value;
                setRescheduleDate(nextDate);
                fetchSlots(
                  rescheduleTarget?.trainerId?._id || rescheduleTarget?.trainerId,
                  nextDate,
                  rescheduleTarget?.durationMinutes || 60,
                  setRescheduleSlotsData,
                  setRescheduleSlotsLoading,
                  setRescheduleStartTime
                );
              }}
            />
          </FormField>

          <FormField label="Available New Slots" required>
            {rescheduleSlotsLoading ? (
              <Skeleton className="h-20 w-full" />
            ) : !rescheduleSlotsData?.slots?.length ? (
              <p className="text-caption text-text-muted">
                {rescheduleSlotsData?.reason || 'No open slots available on this date.'}
              </p>
            ) : (
              <Select
                value={rescheduleStartTime}
                onChange={(e) => setRescheduleStartTime(e.target.value)}
              >
                <option value="">Select time slot</option>
                {rescheduleSlotsData.slots
                  .filter((s) => s.available)
                  .map((s) => (
                    <option key={s.startTime} value={s.startTime}>
                      {s.startTime} – {s.endTime} IST
                    </option>
                  ))}
              </Select>
            )}
          </FormField>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="secondary" onClick={() => setRescheduleTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={rescheduleSubmitting} disabled={!rescheduleStartTime}>
              Save New Slot
            </Button>
          </div>
        </form>
      </Modal>

      {/* Cancel Booking Modal */}
      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel Training Booking"
        subtitle={cancelTarget ? `Booking ${cancelTarget.bookingCode} on ${cancelTarget.sessionDate} at ${cancelTarget.startTime}` : ''}
        size="sm"
      >
        <form onSubmit={handleCancelSubmit} className="space-y-4">
          <FormField label="Reason for Cancellation (Optional)">
            <Input
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Schedule conflict / travel / rest day"
            />
          </FormField>
          <div className="flex justify-end gap-2.5">
            <Button type="button" variant="secondary" onClick={() => setCancelTarget(null)}>
              Keep Booking
            </Button>
            <Button type="submit" variant="destructive" loading={cancelSubmitting}>
              Confirm Cancel
            </Button>
          </div>
        </form>
      </Modal>

      <EnrollmentBookingModal
        isOpen={wizardOpen}
        onClose={() => setWizardOpen(false)}
        onSuccess={() => overviewQuery.reload()}
      />
    </MemberDashboardLayout>
  );
}
