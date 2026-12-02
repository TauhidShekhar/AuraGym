import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import Badge from '../common/Badge';
import Alert from '../common/Alert';
import FormField from '../forms/FormField';
import Input from '../forms/Input';
import Select from '../forms/Select';
import Textarea from '../forms/Textarea';
import Checkbox from '../forms/Checkbox';
import { publicService } from '../../services/publicService';
import { trainingService } from '../../services/trainingService';
import { paymentService } from '../../services/paymentService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrencyINR } from '../../utils/formatters';
import { cn } from '../../utils/cn';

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

function getTomorrowDateIST() {
  const nowIST = new Date(Date.now() + 330 * 60 * 1000 + 24 * 60 * 60 * 1000);
  return nowIST.toISOString().slice(0, 10);
}

export default function EnrollmentBookingModal({
  isOpen,
  onClose,
  initialTrainerId = '',
  initialProgramId = '',
  initialPackageId = '',
  onSuccess = null,
}) {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [step, setStep] = useState(1);
  const [programs, setPrograms] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [packages, setPackages] = useState([]);
  const [slotsData, setSlotsData] = useState(null);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  const [form, setForm] = useState({
    programId: '',
    packageId: '',
    trainerId: '',
    autoAssignTrainer: false,
    trainingType: 'One-to-One',
    sessionDate: getTomorrowDateIST(),
    startTime: '',
    preferredTime: 'Morning (06:00–10:00)',
    preferredDays: ['Mon', 'Wed', 'Fri'],
    name: '',
    email: '',
    phone: '',
    fitnessGoal: '',
    previousExperience: 'Intermediate',
    notes: '',
    healthConsentAccepted: false,
    optionalHealthNote: '',
  });

  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setConfirmation(null);
    setErrorMsg('');

    Promise.all([
      trainingService.getPrograms().catch(() => []),
      publicService.getTrainers().catch(() => []),
      trainingService.getPackages().catch(() => []),
    ]).then(([progs, trs, pkgs]) => {
      const progList = Array.isArray(progs) ? progs : Array.isArray(progs?.data) ? progs.data : [];
      const trList = Array.isArray(trs) ? trs : Array.isArray(trs?.data) ? trs.data : [];
      const pkgList = Array.isArray(pkgs) ? pkgs : Array.isArray(pkgs?.data) ? pkgs.data : [];

      setPrograms(progList);
      setTrainers(trList);
      setPackages(pkgList);

      const defaultProg = progList.find((p) => p._id === initialProgramId) || progList[0];
      const defaultTr = trList.find((t) => t._id === initialTrainerId) || defaultProg?.assignedTrainers?.[0] || '';
      const defaultPkg = pkgList.find((k) => k._id === initialPackageId) || null;

      setForm((prev) => ({
        ...prev,
        programId: initialProgramId || defaultProg?._id || '',
        trainerId: initialTrainerId || defaultTr?._id || defaultTr || '',
        packageId: defaultPkg?._id || '',
        trainingType: defaultProg?.availableModes?.[0] || 'One-to-One',
        name: user?.name || prev.name || '',
        email: user?.email || prev.email || '',
        phone: user?.phone || prev.phone || '',
      }));
    });
  }, [isOpen, initialTrainerId, initialProgramId, initialPackageId, user]);

  useEffect(() => {
    if (!isOpen || !form.trainerId || form.autoAssignTrainer || !form.sessionDate) {
      setSlotsData(null);
      return;
    }
    setLoadingSlots(true);
    const activeProgram = programs.find((p) => p._id === form.programId);
    trainingService
      .getTrainerSlots(form.trainerId, form.sessionDate, activeProgram?.sessionDurationMinutes || 60)
      .then((res) => setSlotsData(res))
      .catch(() => setSlotsData(null))
      .finally(() => setLoadingSlots(false));
  }, [isOpen, form.trainerId, form.autoAssignTrainer, form.sessionDate, form.programId, programs]);

  const selectedProgram = programs.find((p) => p._id === form.programId);
  const selectedTrainer = trainers.find((t) => t._id === form.trainerId);
  const selectedPackage = packages.find((k) => k._id === form.packageId);

  const toggleDay = (day) => {
    setForm((p) => ({
      ...p,
      preferredDays: p.preferredDays.includes(day)
        ? p.preferredDays.filter((d) => d !== day)
        : [...p.preferredDays, day],
    }));
  };

  const handlePayPackage = async (enrollmentId, packageId) => {
    const sdkOk = await loadRazorpaySdk();
    if (!sdkOk) {
      throw new Error('Razorpay checkout SDK failed to load. Please refresh and pay from your dashboard.');
    }
    const orderRes = await trainingService.createPTPaymentOrder({
      packageId,
      enrollmentId,
      trainerId: form.trainerId || null,
    });
    const orderData = orderRes.data;

    return new Promise((resolve, reject) => {
      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amountPaise,
        currency: orderData.currency || 'INR',
        name: 'Aura Gym Personal Training',
        description: orderData.package?.name || 'Training Package',
        order_id: orderData.orderId,
        prefill: {
          name: form.name || user?.name || '',
          email: form.email || user?.email || '',
          contact: form.phone || user?.phone || '',
        },
        theme: { color: '#E53935' },
        handler: async (response) => {
          try {
            const ver = await paymentService.verifyPayment(response);
            resolve({ paid: true, verifyResult: ver.data });
          } catch (err) {
            reject(err);
          }
        },
        modal: {
          ondismiss: () => resolve({ paid: false, dismissed: true }),
        },
      });
      rzp.on('payment.failed', async (resp) => {
        await paymentService
          .markPaymentFailed({
            razorpay_order_id: orderData.orderId,
            razorpay_payment_id: resp.error?.metadata?.payment_id || '',
            reason: resp.error?.description || 'Payment declined',
          })
          .catch(() => {});
        reject(new Error(resp.error?.description || 'Razorpay payment failed.'));
      });
      rzp.open();
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.programId) {
      setErrorMsg('Please select a training program.');
      setStep(1);
      return;
    }
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) {
      setErrorMsg('Please enter your name, email, and phone number.');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');

    try {
      const payload = {
        programId: form.programId,
        packageId: form.packageId || null,
        trainerId: form.autoAssignTrainer ? null : form.trainerId || null,
        autoAssignTrainer: Boolean(form.autoAssignTrainer),
        trainingType: form.trainingType,
        preferredDays: form.preferredDays,
        preferredTime: form.startTime || form.preferredTime,
        preferredStartDate: form.sessionDate,
        sessionDate: !form.autoAssignTrainer && form.startTime ? form.sessionDate : undefined,
        startTime: !form.autoAssignTrainer && form.startTime ? form.startTime : undefined,
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        fitnessGoal: form.fitnessGoal.trim(),
        previousExperience: form.previousExperience,
        notes: form.notes.trim(),
        healthConsentAccepted: Boolean(form.healthConsentAccepted),
        optionalHealthNote: form.healthConsentAccepted ? form.optionalHealthNote.trim() : '',
      };

      const res = await trainingService.submitEnrollment(payload);
      const enr = res.data?.enrollment;

      if (enr?.requiresPayment && isAuthenticated && form.packageId) {
        const payOutcome = await handlePayPackage(enr._id, form.packageId);
        if (payOutcome.paid) {
          setConfirmation({
            ...enr,
            status: 'Confirmed & Paid',
            paid: true,
          });
          showToast({ title: 'Package Activated!', message: 'Personal training payment verified.', variant: 'success' });
          onSuccess?.();
          return;
        }
      }

      setConfirmation(enr);
      showToast({ title: 'Enrollment Submitted', message: `Reference ${enr?.enrollmentCode || ''} saved.`, variant: 'success' });
      onSuccess?.();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || 'Unable to submit training enrollment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !submitting && onClose()}
      title="Personal Training Enrollment & Booking"
      subtitle="Select your training program, preferred coach, and live IST session slot."
      size="lg"
      closeOnBackdrop={false}
    >
      {confirmation ? (
        <div className="space-y-5 py-2">
          <div className="rounded-xl border border-status-success/40 bg-status-success/10 p-5 text-center space-y-2">
            <CheckCircle2 className="h-10 w-10 text-status-success mx-auto" />
            <h3 className="font-display text-headline-sm text-text-primary">
              {confirmation.paid ? 'Personal Training Activated!' : 'Enrollment Request Submitted'}
            </h3>
            <p className="text-body-md text-text-secondary">
              Reference Code: <strong className="text-text-primary font-mono">{confirmation.enrollmentCode}</strong>
            </p>
            <div className="flex justify-center gap-2 pt-1">
              <Badge variant="success">{confirmation.status}</Badge>
              {confirmation.trainerName && <Badge variant="info">{confirmation.trainerName}</Badge>}
            </div>
          </div>

          {confirmation.requiresPayment && !confirmation.paid && !isAuthenticated && (
            <Alert
              variant="info"
              title="Complete Package Payment"
              message="Sign in or register with your submitted email to unlock Razorpay package checkout and live session calendar access in your Member Dashboard."
            />
          )}

          <div className="flex flex-wrap justify-end gap-2">
            {isAuthenticated ? (
              <Link to="/dashboard/personal-training" onClick={onClose}>
                <Button variant="primary">Open My Personal Training</Button>
              </Link>
            ) : (
              <Link to="/login" onClick={onClose}>
                <Button variant="secondary">Member Sign In</Button>
              </Link>
            )}
            <Button variant="ghost" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {/* Step Progress Strip */}
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { id: 1, label: '1. Program & Coach' },
              { id: 2, label: '2. IST Schedule' },
              { id: 3, label: '3. Profile & Confirm' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={cn(
                  'rounded-lg px-2 py-2 text-caption font-semibold border transition-colors',
                  step === s.id
                    ? 'bg-accent/15 border-accent text-text-primary'
                    : 'bg-surface-secondary border-border-subtle text-text-muted'
                )}
              >
                {s.label}
              </button>
            ))}
          </div>

          {errorMsg && <Alert variant="error" message={errorMsg} onDismiss={() => setErrorMsg('')} />}

          {/* STEP 1: PROGRAM, PACKAGE, MODE & TRAINER */}
          {step === 1 && (
            <div className="space-y-4">
              <FormField label="Select Training Program" id="pt-program" required>
                <Select
                  id="pt-program"
                  value={form.programId}
                  options={programs.map((p) => ({
                    value: p._id,
                    label: `${p.name} (${p.durationWeeks}w · ${p.sessionDurationMinutes}m)`,
                  }))}
                  onChange={(e) => {
                    const nextProg = programs.find((x) => x._id === e.target.value);
                    setForm((p) => ({
                      ...p,
                      programId: e.target.value,
                      trainingType: nextProg?.availableModes?.[0] || 'One-to-One',
                    }));
                  }}
                  required
                />
              </FormField>

              <FormField label="Select Package (Optional — for Session Credits)" id="pt-package">
                <Select
                  id="pt-package"
                  value={form.packageId}
                  options={[
                    { value: '', label: 'Consultation / Enrollment Request Only' },
                    ...packages.map((k) => ({
                      value: k._id,
                      label: `${k.name} — ${formatCurrencyINR(k.discountPrice || k.price)} (${k.sessionCount} sessions · ${k.validityDays}d)`,
                    })),
                  ]}
                  onChange={(e) => setForm((p) => ({ ...p, packageId: e.target.value }))}
                />
              </FormField>

              <div>
                <p className="text-label-md text-text-primary mb-2">Training Mode</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(selectedProgram?.availableModes || ['One-to-One', 'Small Group', 'Group Session']).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, trainingType: mode }))}
                      className={cn(
                        'rounded-lg border px-3 py-2.5 text-caption font-semibold transition-all',
                        form.trainingType === mode
                          ? 'border-accent bg-accent/15 text-text-primary'
                          : 'border-border-subtle bg-surface-secondary text-text-secondary'
                      )}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <Checkbox
                  id="pt-auto-assign"
                  label="Auto-assign best available trainer for this program"
                  checked={form.autoAssignTrainer}
                  onChange={(e) => setForm((p) => ({ ...p, autoAssignTrainer: e.target.checked }))}
                />

                {!form.autoAssignTrainer && (
                  <FormField label="Preferred Coach" id="pt-trainer">
                    <Select
                      id="pt-trainer"
                      value={form.trainerId}
                      options={trainers.map((t) => ({
                        value: t._id,
                        label: `${t.name} — ${t.specialization}`,
                      }))}
                      onChange={(e) => setForm((p) => ({ ...p, trainerId: e.target.value, startTime: '' }))}
                    />
                  </FormField>
                )}
              </div>

              <div className="flex justify-end pt-2">
                <Button type="button" variant="primary" onClick={() => setStep(2)}>
                  Next: Choose Schedule →
                </Button>
              </div>
            </div>
          )}

          {/* STEP 2: IST SCHEDULE & LIVE SLOT PICKER */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Preferred Start Date (IST)" id="pt-date">
                  <Input
                    id="pt-date"
                    type="date"
                    value={form.sessionDate}
                    min={new Date().toISOString().slice(0, 10)}
                    onChange={(e) => setForm((p) => ({ ...p, sessionDate: e.target.value, startTime: '' }))}
                  />
                </FormField>
                <FormField label="General Time Preference" id="pt-pref-time">
                  <Input
                    id="pt-pref-time"
                    value={form.preferredTime}
                    onChange={(e) => setForm((p) => ({ ...p, preferredTime: e.target.value }))}
                  />
                </FormField>
              </div>

              {!form.autoAssignTrainer && form.trainerId && (
                <div className="rounded-xl border border-border-subtle bg-surface-secondary p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-label-md text-text-primary">
                      <Clock className="h-4 w-4 text-accent" />
                      <span>Available IST Slots ({selectedTrainer?.name || 'Trainer'})</span>
                    </div>
                    {slotsData?.workingHours && (
                      <span className="text-caption text-text-muted">{slotsData.workingHours}</span>
                    )}
                  </div>

                  {loadingSlots ? (
                    <p className="text-caption text-text-muted">Checking trainer calendar...</p>
                  ) : !slotsData || !slotsData.isWorking ? (
                    <Alert
                      variant="warning"
                      message={slotsData?.reason || 'Trainer does not accept bookings on this day.'}
                    />
                  ) : slotsData.slots.length === 0 ? (
                    <p className="text-caption text-text-muted">No slots available on this date.</p>
                  ) : (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-1">
                      {slotsData.slots.map((slot) => (
                        <button
                          key={slot.startTime}
                          type="button"
                          disabled={!slot.available}
                          onClick={() => setForm((p) => ({ ...p, startTime: slot.startTime }))}
                          className={cn(
                            'rounded-lg border px-2 py-2 text-caption font-semibold tabular-nums transition-colors',
                            !slot.available
                              ? 'border-border-divider bg-canvas/40 text-text-muted line-through cursor-not-allowed opacity-50'
                              : form.startTime === slot.startTime
                              ? 'border-accent bg-accent text-white'
                              : 'border-border-subtle bg-surface-card text-text-primary hover:border-accent'
                          )}
                        >
                          {slot.startTime}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div>
                <p className="text-label-md text-text-primary mb-2">Preferred Weekly Training Days</p>
                <div className="flex flex-wrap gap-2">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleDay(d)}
                      className={cn(
                        'px-3 py-1.5 rounded-lg border text-caption font-semibold',
                        form.preferredDays.includes(d)
                          ? 'bg-accent/15 border-accent text-text-primary'
                          : 'bg-surface-secondary border-border-subtle text-text-secondary'
                      )}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-between pt-2">
                <Button type="button" variant="secondary" onClick={() => setStep(1)}>
                  ← Back
                </Button>
                <Button type="button" variant="primary" onClick={() => setStep(3)}>
                  Next: Details & Confirm →
                </Button>
              </div>
            </div>
          )}

          {/* STEP 3: PERSONAL DETAILS, CONSENT & SUBMIT */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <FormField label="Full Name" id="pt-name" required>
                  <Input
                    id="pt-name"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    required
                  />
                </FormField>
                <FormField label="Email" id="pt-email" required>
                  <Input
                    id="pt-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    required
                  />
                </FormField>
                <FormField label="Phone" id="pt-phone" required>
                  <Input
                    id="pt-phone"
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    required
                  />
                </FormField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormField label="Primary Fitness Goal" id="pt-goal">
                  <Input
                    id="pt-goal"
                    placeholder="Strength gain, fat loss, mobility..."
                    value={form.fitnessGoal}
                    onChange={(e) => setForm((p) => ({ ...p, fitnessGoal: e.target.value }))}
                  />
                </FormField>
                <FormField label="Experience Level" id="pt-exp">
                  <Select
                    id="pt-exp"
                    value={form.previousExperience}
                    options={[
                      { value: 'Beginner', label: 'Beginner (0–6 months)' },
                      { value: 'Intermediate', label: 'Intermediate (6–24 months)' },
                      { value: 'Advanced', label: 'Advanced (2+ years)' },
                    ]}
                    onChange={(e) => setForm((p) => ({ ...p, previousExperience: e.target.value }))}
                  />
                </FormField>
              </div>

              <FormField label="Additional Notes for Coach" id="pt-notes">
                <Textarea
                  id="pt-notes"
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="Schedule flexibility, target competition date, etc."
                />
              </FormField>

              <div className="rounded-lg border border-border-subtle bg-surface-secondary p-3.5 space-y-2.5">
                <Checkbox
                  id="pt-health-consent"
                  label="Share optional injury or joint modification note with authorized coaching staff only"
                  checked={form.healthConsentAccepted}
                  onChange={(e) => setForm((p) => ({ ...p, healthConsentAccepted: e.target.checked }))}
                />
                {form.healthConsentAccepted && (
                  <Input
                    placeholder="e.g., Avoid overhead press due to prior shoulder strain"
                    value={form.optionalHealthNote}
                    onChange={(e) => setForm((p) => ({ ...p, optionalHealthNote: e.target.value }))}
                  />
                )}
              </div>

              {/* Summary Strip */}
              <div className="rounded-xl border border-accent/30 bg-accent/10 p-4 space-y-1.5 text-caption">
                <div className="flex flex-wrap justify-between gap-2 font-semibold text-text-primary">
                  <span>{selectedProgram?.name || 'Training Program'} ({form.trainingType})</span>
                  <span className="tabular-nums">
                    {selectedPackage
                      ? formatCurrencyINR(selectedPackage.discountPrice || selectedPackage.price)
                      : selectedProgram?.price
                      ? formatCurrencyINR(selectedProgram.discountPrice || selectedProgram.price)
                      : 'Consultation'}
                  </span>
                </div>
                <p className="text-text-secondary">
                  Coach: {form.autoAssignTrainer ? 'Auto-assigned best fit' : selectedTrainer?.name || 'To be assigned'} •{' '}
                  {form.startTime ? `${form.sessionDate} at ${form.startTime} IST` : form.preferredTime}
                </p>
              </div>

              <div className="flex justify-between gap-2 pt-2">
                <Button type="button" variant="secondary" onClick={() => setStep(2)}>
                  ← Back
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  loading={submitting}
                  leftIcon={
                    selectedPackage && isAuthenticated ? <CreditCard className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />
                  }
                >
                  {selectedPackage && isAuthenticated
                    ? 'Submit & Proceed to Razorpay'
                    : 'Submit Enrollment Request'}
                </Button>
              </div>
            </div>
          )}
        </form>
      )}
    </Modal>
  );
}
