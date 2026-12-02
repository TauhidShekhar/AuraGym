import { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Calendar,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Download,
  Edit3,
  FolderKanban,
  Package,
  Plus,
  RefreshCw,
  Settings,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import Card from '../common/Card';
import Badge from '../common/Badge';
import Button from '../common/Button';
import Modal from '../common/Modal';
import ConfirmDialog from '../common/ConfirmDialog';
import EmptyState from '../common/EmptyState';
import Skeleton from '../common/Skeleton';
import StatCard from '../dashboard/StatCard';
import FormField from '../forms/FormField';
import Input from '../forms/Input';
import Select from '../forms/Select';
import Textarea from '../forms/Textarea';
import Checkbox from '../forms/Checkbox';
import { trainingService } from '../../services/trainingService';
import { adminService } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import { formatCurrencyINR, formatDateIST } from '../../utils/formatters';
import { cn } from '../../utils/cn';

const MODES = ['One-to-One', 'Small Group', 'Group Session'];
const LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'All Levels'];
const ENROLLMENT_STATUSES = [
  'Pending',
  'Approved',
  'Assigned',
  'Awaiting Payment',
  'Active',
  'Completed',
  'Cancelled',
  'Rejected',
];
const BOOKING_STATUSES = ['Pending', 'Confirmed', 'Assigned', 'Rescheduled', 'Completed', 'Cancelled', 'Rejected'];

const parseCsvList = (val = '') =>
  String(val)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

export default function AdminTrainingOperationsTabs({
  activeTab,
  trainers = [],
  categories = [],
  programs = [],
  packages = [],
  enrollments = [],
  bookings = [],
  attendance = [],
  progress = [],
  reports = null,
  settings = null,
  loading = false,
  onReloadAll,
}) {
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);

  // Category modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catForm, setCatForm] = useState({
    name: '',
    slug: '',
    description: '',
    icon: 'Dumbbell',
    displayOrder: 1,
    isActive: true,
  });
  const [deleteCatTarget, setDeleteCatTarget] = useState(null);

  // Program modal state
  const [progModalOpen, setProgModalOpen] = useState(false);
  const [editingProg, setEditingProg] = useState(null);
  const [progForm, setProgForm] = useState({
    name: '',
    slug: '',
    image: '',
    shortDescription: '',
    detailedDescription: '',
    category: 'Personal Training',
    fitnessLevel: 'All Levels',
    durationWeeks: 8,
    sessionsPerWeek: 3,
    sessionDurationMinutes: 60,
    availableModes: ['One-to-One'],
    assignedTrainers: [],
    maxCapacity: 1,
    price: 0,
    discountPrice: '',
    includedText: '',
    requirementsText: '',
    displayOrder: 1,
    featured: false,
    isActive: true,
    isArchived: false,
  });
  const [deleteProgTarget, setDeleteProgTarget] = useState(null);

  // Package modal state
  const [pkgModalOpen, setPkgModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState(null);
  const [pkgForm, setPkgForm] = useState({
    name: '',
    slug: '',
    trainingType: 'One-to-One',
    sessionCount: 10,
    validityDays: 45,
    price: 8999,
    discountPrice: '',
    programId: '',
    eligibleTrainers: [],
    refundPolicy: '100% refundable before the first session starts. Non-transferable once sessions begin.',
    description: '',
    displayOrder: 1,
    isActive: true,
  });
  const [deletePkgTarget, setDeletePkgTarget] = useState(null);

  // Enrollment edit modal
  const [editingEnr, setEditingEnr] = useState(null);
  const [enrForm, setEnrForm] = useState({
    status: 'Pending',
    trainerId: '',
    totalSessions: 0,
    remainingSessions: 0,
    adminNotes: '',
  });

  // Booking edit modal
  const [editingBooking, setEditingBooking] = useState(null);
  const [bookingForm, setBookingForm] = useState({
    status: 'Confirmed',
    trainerId: '',
    sessionDate: '',
    startTime: '',
    adminNotes: '',
  });
  const [bookingFilterStatus, setBookingFilterStatus] = useState('');
  const [exportingCsv, setExportingCsv] = useState(false);

  // Training Policy inline editor
  const initialPolicy = settings?.trainingSettings || {};
  const [policyForm, setPolicyForm] = useState({
    requireEnrollmentApproval: initialPolicy.requireEnrollmentApproval ?? false,
    autoAssignTrainerEnabled: initialPolicy.autoAssignTrainerEnabled ?? true,
    allowGuestEnrollment: initialPolicy.allowGuestEnrollment ?? true,
    allowMemberReschedule: initialPolicy.allowMemberReschedule ?? true,
    cancellationNoticeHours: initialPolicy.cancellationNoticeHours ?? 12,
    bookingWindowDays: initialPolicy.bookingWindowDays ?? 30,
  });

  const filteredBookings = useMemo(() => {
    if (!bookingFilterStatus) return bookings;
    return bookings.filter((b) => b.status === bookingFilterStatus);
  }, [bookings, bookingFilterStatus]);

  /* ---------------- CATEGORIES HANDLERS ---------------- */
  const openCatModal = (cat = null) => {
    setEditingCat(cat);
    setCatForm(
      cat
        ? {
            name: cat.name || '',
            slug: cat.slug || '',
            description: cat.description || '',
            icon: cat.icon || 'Dumbbell',
            displayOrder: cat.displayOrder ?? 1,
            isActive: cat.isActive !== false,
          }
        : {
            name: '',
            slug: '',
            description: '',
            icon: 'Dumbbell',
            displayOrder: categories.length + 1,
            isActive: true,
          }
    );
    setCatModalOpen(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...catForm,
        name: catForm.name.trim(),
        slug: catForm.slug.trim() || undefined,
        displayOrder: Number(catForm.displayOrder || 1),
      };
      if (editingCat) {
        await trainingService.adminUpdateCategory(editingCat._id, payload);
        showToast({ title: 'Category updated', message: payload.name, variant: 'success' });
      } else {
        await trainingService.adminCreateCategory(payload);
        showToast({ title: 'Category created', message: payload.name, variant: 'success' });
      }
      setCatModalOpen(false);
      await onReloadAll();
    } catch (err) {
      showToast({ title: 'Category Error', message: err.response?.data?.message || 'Failed to save category.', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategory = async () => {
    if (!deleteCatTarget) return;
    setSaving(true);
    try {
      await trainingService.adminDeleteCategory(deleteCatTarget._id);
      showToast({ title: 'Category deleted', message: deleteCatTarget.name, variant: 'success' });
      setDeleteCatTarget(null);
      await onReloadAll();
    } catch (err) {
      showToast({ title: 'Delete Failed', message: err.response?.data?.message || 'Failed to delete category.', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- PROGRAMS HANDLERS ---------------- */
  const openProgModal = (prog = null) => {
    setEditingProg(prog);
    setProgForm(
      prog
        ? {
            name: prog.name || '',
            slug: prog.slug || '',
            image: prog.image || '',
            shortDescription: prog.shortDescription || '',
            detailedDescription: prog.detailedDescription || '',
            category: prog.category || 'Personal Training',
            fitnessLevel: prog.fitnessLevel || 'All Levels',
            durationWeeks: prog.durationWeeks ?? 8,
            sessionsPerWeek: prog.sessionsPerWeek ?? 3,
            sessionDurationMinutes: prog.sessionDurationMinutes ?? 60,
            availableModes: prog.availableModes?.length ? prog.availableModes : ['One-to-One'],
            assignedTrainers: (prog.assignedTrainers || []).map((t) => (typeof t === 'string' ? t : t._id)),
            maxCapacity: prog.maxCapacity ?? 1,
            price: prog.price ?? 0,
            discountPrice: prog.discountPrice ?? '',
            includedText: (prog.includedServices || []).join(', '),
            requirementsText: (prog.requirements || []).join(', '),
            displayOrder: prog.displayOrder ?? 1,
            featured: Boolean(prog.featured),
            isActive: prog.isActive !== false,
            isArchived: Boolean(prog.isArchived),
          }
        : {
            name: '',
            slug: '',
            image: '/images/trainers/program-strength.jpg',
            shortDescription: '',
            detailedDescription: '',
            category: categories[0]?.name || 'Personal Training',
            fitnessLevel: 'All Levels',
            durationWeeks: 8,
            sessionsPerWeek: 3,
            sessionDurationMinutes: 60,
            availableModes: ['One-to-One'],
            assignedTrainers: [],
            maxCapacity: 1,
            price: 0,
            discountPrice: '',
            includedText: 'Movement assessment, Custom progression, Form check',
            requirementsText: 'Gym footwear, Water bottle',
            displayOrder: programs.length + 1,
            featured: false,
            isActive: true,
            isArchived: false,
          }
    );
    setProgModalOpen(true);
  };

  const toggleArrayId = (arr, id) => (arr.includes(id) ? arr.filter((item) => item !== id) : [...arr, id]);

  const handleSaveProgram = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: progForm.name.trim(),
        slug: progForm.slug.trim() || undefined,
        image: progForm.image.trim(),
        shortDescription: progForm.shortDescription.trim(),
        detailedDescription: progForm.detailedDescription.trim(),
        category: progForm.category.trim(),
        fitnessLevel: progForm.fitnessLevel,
        durationWeeks: Number(progForm.durationWeeks || 4),
        sessionsPerWeek: Number(progForm.sessionsPerWeek || 3),
        sessionDurationMinutes: Number(progForm.sessionDurationMinutes || 60),
        availableModes: progForm.availableModes.length ? progForm.availableModes : ['One-to-One'],
        assignedTrainers: progForm.assignedTrainers,
        maxCapacity: Number(progForm.maxCapacity || 1),
        price: Number(progForm.price || 0),
        discountPrice: progForm.discountPrice !== '' ? Number(progForm.discountPrice) : null,
        includedServices: parseCsvList(progForm.includedText),
        requirements: parseCsvList(progForm.requirementsText),
        displayOrder: Number(progForm.displayOrder || 1),
        featured: Boolean(progForm.featured),
        isActive: Boolean(progForm.isActive),
        isArchived: Boolean(progForm.isArchived),
      };
      if (editingProg) {
        await trainingService.adminUpdateProgram(editingProg._id, payload);
        showToast({ title: 'Program updated', message: payload.name, variant: 'success' });
      } else {
        await trainingService.adminCreateProgram(payload);
        showToast({ title: 'Program created', message: payload.name, variant: 'success' });
      }
      setProgModalOpen(false);
      await onReloadAll();
    } catch (err) {
      showToast({ title: 'Program Error', message: err.response?.data?.message || 'Unable to save program.', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProgram = async () => {
    if (!deleteProgTarget) return;
    setSaving(true);
    try {
      await trainingService.adminDeleteProgram(deleteProgTarget._id);
      showToast({ title: 'Program removed', message: deleteProgTarget.name, variant: 'success' });
      setDeleteProgTarget(null);
      await onReloadAll();
    } catch (err) {
      showToast({ title: 'Delete Failed', message: err.response?.data?.message || 'Unable to remove program.', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- PACKAGES HANDLERS ---------------- */
  const openPkgModal = (pkg = null) => {
    setEditingPkg(pkg);
    setPkgForm(
      pkg
        ? {
            name: pkg.name || '',
            slug: pkg.slug || '',
            trainingType: pkg.trainingType || 'One-to-One',
            sessionCount: pkg.sessionCount ?? 10,
            validityDays: pkg.validityDays ?? 45,
            price: pkg.price ?? 8999,
            discountPrice: pkg.discountPrice ?? '',
            programId: pkg.programId?._id || pkg.programId || '',
            eligibleTrainers: (pkg.eligibleTrainers || []).map((t) => (typeof t === 'string' ? t : t._id)),
            refundPolicy: pkg.refundPolicy || '',
            description: pkg.description || '',
            displayOrder: pkg.displayOrder ?? 1,
            isActive: pkg.isActive !== false,
          }
        : {
            name: '',
            slug: '',
            trainingType: 'One-to-One',
            sessionCount: 10,
            validityDays: 45,
            price: 8999,
            discountPrice: '',
            programId: programs[0]?._id || '',
            eligibleTrainers: [],
            refundPolicy: 'Full refund eligible prior to first completed session within 7 days.',
            description: '',
            displayOrder: packages.length + 1,
            isActive: true,
          }
    );
    setPkgModalOpen(true);
  };

  const handleSavePackage = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: pkgForm.name.trim(),
        slug: pkgForm.slug.trim() || undefined,
        trainingType: pkgForm.trainingType,
        sessionCount: Number(pkgForm.sessionCount),
        validityDays: Number(pkgForm.validityDays),
        price: Number(pkgForm.price),
        discountPrice: pkgForm.discountPrice !== '' ? Number(pkgForm.discountPrice) : null,
        programId: pkgForm.programId || null,
        eligibleTrainers: pkgForm.eligibleTrainers,
        refundPolicy: pkgForm.refundPolicy.trim(),
        description: pkgForm.description.trim(),
        displayOrder: Number(pkgForm.displayOrder || 1),
        isActive: Boolean(pkgForm.isActive),
      };
      if (editingPkg) {
        await trainingService.adminUpdatePackage(editingPkg._id, payload);
        showToast({ title: 'Package updated', message: payload.name, variant: 'success' });
      } else {
        await trainingService.adminCreatePackage(payload);
        showToast({ title: 'Package created', message: payload.name, variant: 'success' });
      }
      setPkgModalOpen(false);
      await onReloadAll();
    } catch (err) {
      showToast({ title: 'Package Error', message: err.response?.data?.message || 'Unable to save package.', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePackage = async () => {
    if (!deletePkgTarget) return;
    setSaving(true);
    try {
      await trainingService.adminDeletePackage(deletePkgTarget._id);
      showToast({ title: 'Package deleted', message: deletePkgTarget.name, variant: 'success' });
      setDeletePkgTarget(null);
      await onReloadAll();
    } catch (err) {
      showToast({ title: 'Delete Failed', message: err.response?.data?.message || 'Unable to delete package.', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- ENROLLMENTS & BOOKINGS ---------------- */
  const openEditEnrollment = (enr) => {
    setEditingEnr(enr);
    setEnrForm({
      status: enr.status || 'Pending',
      trainerId: enr.trainerId?._id || enr.trainerId || '',
      totalSessions: enr.totalSessions ?? 0,
      remainingSessions: enr.remainingSessions ?? 0,
      adminNotes: enr.adminNotes || '',
    });
  };

  const handleSaveEnrollment = async (e) => {
    e.preventDefault();
    if (!editingEnr) return;
    setSaving(true);
    try {
      await trainingService.adminUpdateEnrollment(editingEnr._id, {
        status: enrForm.status,
        trainerId: enrForm.trainerId || null,
        totalSessions: Number(enrForm.totalSessions || 0),
        remainingSessions: Number(enrForm.remainingSessions || 0),
        adminNotes: enrForm.adminNotes.trim(),
      });
      showToast({ title: 'Enrollment updated', message: editingEnr.enrollmentCode, variant: 'success' });
      setEditingEnr(null);
      await onReloadAll();
    } catch (err) {
      showToast({ title: 'Enrollment Update Failed', message: err.response?.data?.message || 'Update failed.', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const openEditBooking = (bk) => {
    setEditingBooking(bk);
    setBookingForm({
      status: bk.status || 'Confirmed',
      trainerId: bk.trainerId?._id || bk.trainerId || '',
      sessionDate: bk.sessionDate || '',
      startTime: bk.startTime || '',
      adminNotes: bk.adminNotes || '',
    });
  };

  const handleSaveBooking = async (e) => {
    e.preventDefault();
    if (!editingBooking) return;
    setSaving(true);
    try {
      const payload = {
        status: bookingForm.status,
        adminNotes: bookingForm.adminNotes.trim(),
      };
      if (bookingForm.trainerId) payload.trainerId = bookingForm.trainerId;
      if (
        bookingForm.sessionDate &&
        bookingForm.startTime &&
        (bookingForm.sessionDate !== editingBooking.sessionDate || bookingForm.startTime !== editingBooking.startTime)
      ) {
        payload.sessionDate = bookingForm.sessionDate;
        payload.startTime = bookingForm.startTime;
      }
      await trainingService.adminUpdateBooking(editingBooking._id, payload);
      showToast({ title: 'Booking updated', message: editingBooking.bookingCode, variant: 'success' });
      setEditingBooking(null);
      await onReloadAll();
    } catch (err) {
      showToast({ title: 'Booking Update Failed', message: err.response?.data?.message || 'Unable to update booking.', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleExportBookingsCsv = async () => {
    setExportingCsv(true);
    try {
      const blob = await trainingService.adminExportBookingsCsv();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'aura-gym-training-bookings.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast({ title: 'CSV Exported', message: 'Training bookings downloaded.', variant: 'success' });
    } catch (err) {
      showToast({ title: 'Export Failed', message: err.response?.data?.message || 'Unable to export CSV.', variant: 'error' });
    } finally {
      setExportingCsv(false);
    }
  };

  const handleSavePolicy = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminService.updateSettings({
        trainingSettings: {
          requireEnrollmentApproval: Boolean(policyForm.requireEnrollmentApproval),
          autoAssignTrainerEnabled: Boolean(policyForm.autoAssignTrainerEnabled),
          allowGuestEnrollment: Boolean(policyForm.allowGuestEnrollment),
          allowMemberReschedule: Boolean(policyForm.allowMemberReschedule),
          cancellationNoticeHours: Number(policyForm.cancellationNoticeHours || 12),
          bookingWindowDays: Number(policyForm.bookingWindowDays || 30),
        },
      });
      showToast({ title: 'PT Policy Saved', message: 'Booking and enrollment rules updated.', variant: 'success' });
      await onReloadAll();
    } catch (err) {
      showToast({ title: 'Policy Update Failed', message: err.response?.data?.message || 'Failed to update PT policy.', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading && !categories.length && !programs.length) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2].map((i) => (
          <Card key={i} padding="lg">
            <Skeleton className="h-36 w-full" variant="card" />
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* CATEGORIES TAB */}
      {activeTab === 'categories' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-headline-sm text-text-primary">Trainer & Program Categories</h2>
              <p className="text-caption text-text-secondary">
                Organize specialization tags used for filtering on /trainers and /training-programs.
              </p>
            </div>
            <Button variant="primary" size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => openCatModal(null)}>
              Add Category
            </Button>
          </div>

          {categories.length === 0 ? (
            <EmptyState
              icon={<Award className="h-6 w-6 text-text-muted" />}
              title="No Categories Created"
              description="Add specialization categories like Strength Coaching, Fat Loss, Powerlifting, or Mobility."
              actionLabel="Add Category"
              onAction={() => openCatModal(null)}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((cat) => (
                <Card key={cat._id} padding="md" className="flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-text-primary">{cat.name}</h3>
                      <Badge variant={cat.isActive ? 'success' : 'neutral'}>
                        {cat.isActive ? 'Active' : 'Hidden'}
                      </Badge>
                    </div>
                    <p className="text-caption text-accent mt-0.5">/{cat.slug}</p>
                    {cat.description && (
                      <p className="mt-2 text-caption text-text-secondary line-clamp-2">{cat.description}</p>
                    )}
                  </div>
                  <div className="flex justify-end gap-2 pt-2 border-t border-border-divider">
                    <Button variant="secondary" size="sm" leftIcon={<Edit3 className="h-3.5 w-3.5" />} onClick={() => openCatModal(cat)}>
                      Edit
                    </Button>
                    <Button variant="destructive" size="sm" leftIcon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => setDeleteCatTarget(cat)}>
                      Delete
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TRAINING PROGRAMS TAB */}
      {activeTab === 'programs' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-headline-sm text-text-primary">Structured Training Programs</h2>
              <p className="text-caption text-text-secondary">
                Create coaching tracks, assign eligible trainers, and configure session capacities.
              </p>
            </div>
            <Button variant="primary" size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => openProgModal(null)}>
              Create Program
            </Button>
          </div>

          {programs.length === 0 ? (
            <EmptyState
              icon={<FolderKanban className="h-6 w-6 text-text-muted" />}
              title="No Training Programs Yet"
              description="Add structured programs for Strength, Transformation, Mobility, or Competition Prep."
              actionLabel="Create Program"
              onAction={() => openProgModal(null)}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {programs.map((prog) => (
                <Card key={prog._id} padding="md" className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-headline-sm text-text-primary">{prog.name}</h3>
                        {prog.featured && <Badge variant="accent">Featured</Badge>}
                        <Badge variant={prog.isArchived ? 'danger' : prog.isActive ? 'success' : 'neutral'}>
                          {prog.isArchived ? 'Archived' : prog.isActive ? 'Published' : 'Draft'}
                        </Badge>
                      </div>
                      <p className="text-caption text-text-secondary mt-0.5">
                        {prog.category} • {prog.fitnessLevel} • {prog.durationWeeks} weeks • {prog.sessionDurationMinutes} min/session
                      </p>
                    </div>
                    <span className="font-display text-body-lg font-bold text-text-primary tabular-nums">
                      {prog.price > 0 ? formatCurrencyINR(prog.discountPrice || prog.price) : 'Package-Priced'}
                    </span>
                  </div>

                  {prog.shortDescription && (
                    <p className="text-caption text-text-secondary line-clamp-2">{prog.shortDescription}</p>
                  )}

                  <div className="flex flex-wrap gap-1.5 text-caption">
                    {(prog.availableModes || []).map((m) => (
                      <Badge key={m} variant="neutral">{m}</Badge>
                    ))}
                    <span className="text-text-muted ml-auto">
                      Coaches: {(prog.assignedTrainers || []).map((t) => t.name || 'Assigned').join(', ') || 'Any Active'}
                    </span>
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-border-divider">
                    <Button variant="secondary" size="sm" leftIcon={<Edit3 className="h-3.5 w-3.5" />} onClick={() => openProgModal(prog)}>
                      Edit
                    </Button>
                    <Button variant="destructive" size="sm" leftIcon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => setDeleteProgTarget(prog)}>
                      Delete
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PT PACKAGES TAB */}
      {activeTab === 'packages' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-headline-sm text-text-primary">Personal Training Session Packages</h2>
              <p className="text-caption text-text-secondary">
                Purchasable via Razorpay with automatic credit allocation and validity expiry in IST.
              </p>
            </div>
            <Button variant="primary" size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => openPkgModal(null)}>
              Create Package
            </Button>
          </div>

          {packages.length === 0 ? (
            <EmptyState
              icon={<Package className="h-6 w-6 text-text-muted" />}
              title="No PT Packages Configured"
              description="Add Single Session, 10-Session Pack, or Monthly PT tiers for Razorpay checkout."
              actionLabel="Create Package"
              onAction={() => openPkgModal(null)}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {packages.map((pkg) => (
                <Card key={pkg._id} padding="md" className="flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-headline-sm text-text-primary">{pkg.name}</h3>
                        <p className="text-caption text-accent">{pkg.trainingType}</p>
                      </div>
                      <Badge variant={pkg.isActive ? 'success' : 'neutral'}>
                        {pkg.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>

                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-headline-md text-text-primary tabular-nums">
                        {formatCurrencyINR(pkg.discountPrice && pkg.discountPrice < pkg.price ? pkg.discountPrice : pkg.price)}
                      </span>
                      {pkg.discountPrice && pkg.discountPrice < pkg.price && (
                        <span className="text-caption text-text-muted line-through tabular-nums">
                          {formatCurrencyINR(pkg.price)}
                        </span>
                      )}
                    </div>

                    <p className="text-caption text-text-secondary tabular-nums">
                      {pkg.sessionCount} sessions • Valid {pkg.validityDays} days
                      {pkg.programId?.name ? ` • ${pkg.programId.name}` : ''}
                    </p>
                    {pkg.refundPolicy && (
                      <p className="text-caption text-text-muted line-clamp-2">{pkg.refundPolicy}</p>
                    )}
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-border-divider">
                    <Button variant="secondary" size="sm" leftIcon={<Edit3 className="h-3.5 w-3.5" />} onClick={() => openPkgModal(pkg)}>
                      Edit
                    </Button>
                    <Button variant="destructive" size="sm" leftIcon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => setDeletePkgTarget(pkg)}>
                      Delete
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ENROLLMENTS & BOOKINGS TAB */}
      {activeTab === 'operations' && (
        <div className="space-y-6">
          <Card padding="lg" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-headline-sm text-text-primary">PT Enrollments & Inquiries</h2>
                <p className="text-caption text-text-secondary">
                  Approve pending enrollments, assign trainers, or adjust remaining session credits.
                </p>
              </div>
              <Badge variant="neutral">{enrollments.length} enrollments</Badge>
            </div>

            {enrollments.length === 0 ? (
              <EmptyState
                icon={<ClipboardList className="h-6 w-6 text-text-muted" />}
                title="No Enrollments Yet"
                description="Visitor inquiries and member PT purchases appear here."
              />
            ) : (
              <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                {enrollments.map((enr) => (
                  <div
                    key={enr._id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-border-divider bg-surface-secondary/60 p-3.5"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-caption font-bold text-accent">{enr.enrollmentCode}</span>
                        <span className="font-semibold text-text-primary">
                          {enr.userId?.name || enr.guestInfo?.name || 'Guest'}
                        </span>
                        <Badge variant={enr.status === 'Active' ? 'success' : enr.status === 'Rejected' ? 'danger' : 'warning'}>
                          {enr.status}
                        </Badge>
                      </div>
                      <p className="text-caption text-text-secondary">
                        {enr.programId?.name || 'Training'} • Coach: {enr.trainerId?.name || 'Unassigned'} •{' '}
                        {enr.packageId?.name || 'Inquiry'}
                        {enr.totalSessions > 0 ? ` (${enr.remainingSessions}/${enr.totalSessions} left)` : ''}
                      </p>
                      <p className="text-caption text-text-muted">
                        {enr.userId?.email || enr.guestInfo?.email} • {enr.userId?.phone || enr.guestInfo?.phone || '—'}
                      </p>
                    </div>
                    <Button variant="secondary" size="sm" onClick={() => openEditEnrollment(enr)}>
                      Manage
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card padding="lg" className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-headline-sm text-text-primary">Session Bookings Roster</h2>
                <p className="text-caption text-text-secondary">
                  Monitor and reschedule sessions, assign trainers, or export attendance CSV.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  value={bookingFilterStatus}
                  onChange={(e) => setBookingFilterStatus(e.target.value)}
                  className="w-40"
                >
                  <option value="">All Statuses</option>
                  {BOOKING_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </Select>
                <Button
                  variant="secondary"
                  size="sm"
                  loading={exportingCsv}
                  leftIcon={<Download className="h-4 w-4" />}
                  onClick={handleExportBookingsCsv}
                >
                  Export CSV
                </Button>
              </div>
            </div>

            {filteredBookings.length === 0 ? (
              <EmptyState
                icon={<Calendar className="h-6 w-6 text-text-muted" />}
                title="No Matching Bookings"
                description="No session bookings match the selected status filter."
              />
            ) : (
              <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                {filteredBookings.map((bk) => (
                  <div
                    key={bk._id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-border-divider bg-surface-secondary/60 p-3.5"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-caption font-bold text-accent">{bk.bookingCode}</span>
                        <span className="font-semibold text-text-primary tabular-nums">
                          {bk.sessionDate} ({bk.startTime}–{bk.endTime} IST)
                        </span>
                        <Badge variant={bk.status === 'Completed' || bk.status === 'Confirmed' ? 'success' : bk.status === 'Cancelled' ? 'danger' : 'warning'}>
                          {bk.status}
                        </Badge>
                      </div>
                      <p className="text-caption text-text-secondary">
                        Client: {bk.userId?.name || bk.guestInfo?.name || 'Guest'} • Trainer: {bk.trainerId?.name || 'Unassigned'} • {bk.programId?.name || 'Session'}
                      </p>
                    </div>
                    <Button variant="secondary" size="sm" onClick={() => openEditBooking(bk)}>
                      Edit / Reschedule
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* REPORTS, ATTENDANCE, PROGRESS & POLICY TAB */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard label="PT Package Revenue" value={formatCurrencyINR(reports?.ptRevenue || 0)} icon={<CreditCard className="h-4 w-4" />} />
            <StatCard label="Active / Total Trainers" value={`${reports?.activeTrainers || 0} / ${reports?.totalTrainers || 0}`} icon={<Award className="h-4 w-4" />} />
            <StatCard label="Completed Sessions" value={reports?.completedSessions || 0} icon={<CheckCircle2 className="h-4 w-4" />} />
            <StatCard label="Upcoming Confirmed" value={reports?.upcomingSessions || 0} icon={<Activity className="h-4 w-4" />} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card padding="lg" className="lg:col-span-5 space-y-4">
              <div className="flex items-center gap-2">
                <Settings className="h-4 w-4 text-accent" />
                <h3 className="font-display text-headline-sm text-text-primary">Personal Training Policies</h3>
              </div>
              <form onSubmit={handleSavePolicy} className="space-y-3">
                <Checkbox
                  label="Require Admin approval before inquiries become Confirmed"
                  checked={policyForm.requireEnrollmentApproval}
                  onChange={(e) => setPolicyForm((s) => ({ ...s, requireEnrollmentApproval: e.target.checked }))}
                />
                <Checkbox
                  label="Allow automatic trainer assignment when visitor doesn't pick"
                  checked={policyForm.autoAssignTrainerEnabled}
                  onChange={(e) => setPolicyForm((s) => ({ ...s, autoAssignTrainerEnabled: e.target.checked }))}
                />
                <Checkbox
                  label="Allow logged-out visitors to submit public PT inquiries"
                  checked={policyForm.allowGuestEnrollment}
                  onChange={(e) => setPolicyForm((s) => ({ ...s, allowGuestEnrollment: e.target.checked }))}
                />
                <Checkbox
                  label="Allow members to reschedule their upcoming bookings"
                  checked={policyForm.allowMemberReschedule}
                  onChange={(e) => setPolicyForm((s) => ({ ...s, allowMemberReschedule: e.target.checked }))}
                />
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <FormField label="Notice Hours (Cancel)">
                    <Input
                      type="number"
                      min={0}
                      max={168}
                      value={policyForm.cancellationNoticeHours}
                      onChange={(e) => setPolicyForm((s) => ({ ...s, cancellationNoticeHours: e.target.value }))}
                    />
                  </FormField>
                  <FormField label="Booking Window (Days)">
                    <Input
                      type="number"
                      min={1}
                      max={180}
                      value={policyForm.bookingWindowDays}
                      onChange={(e) => setPolicyForm((s) => ({ ...s, bookingWindowDays: e.target.value }))}
                    />
                  </FormField>
                </div>
                <Button type="submit" variant="primary" size="sm" loading={saving}>
                  Save PT Policy
                </Button>
              </form>
            </Card>

            <Card padding="lg" className="lg:col-span-7 space-y-4">
              <h3 className="font-display text-headline-sm text-text-primary">Recent PT Payments</h3>
              {!reports?.ptPayments?.length ? (
                <EmptyState
                  icon={<CreditCard className="h-6 w-6 text-text-muted" />}
                  title="No PT Payments Recorded"
                  description="Razorpay settlements for PT packages will show here."
                />
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {reports.ptPayments.map((pay) => (
                    <div
                      key={pay._id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border-divider bg-surface-secondary/60 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-text-primary truncate">
                          {pay.userId?.name || 'Member'} • {pay.ptEnrollmentId?.enrollmentCode || 'PT'}
                        </p>
                        <p className="text-caption text-text-muted tabular-nums">
                          {pay.ptSnapshot?.packageName || 'PT Package'} • {formatDateIST(pay.createdAt)}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-semibold text-text-primary tabular-nums">{formatCurrencyINR(pay.amount)}</p>
                        <Badge variant={pay.paymentStatus === 'Paid' ? 'success' : 'neutral'}>{pay.paymentStatus}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card padding="lg" className="space-y-3">
              <h3 className="font-display text-headline-sm text-text-primary">Attendance Audit Log</h3>
              {attendance.length === 0 ? (
                <p className="text-caption text-text-muted">No attendance records marked by trainers yet.</p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {attendance.map((rec) => (
                    <div key={rec._id} className="flex items-center justify-between gap-2 rounded-lg border border-border-divider bg-surface-secondary/60 px-3 py-2 text-caption">
                      <div>
                        <p className="font-medium text-text-primary">
                          {rec.userId?.name || 'Client'} with {rec.trainerId?.name || 'Coach'}
                        </p>
                        <p className="text-text-muted tabular-nums">
                          {rec.bookingId?.bookingCode} • {rec.sessionDate}
                        </p>
                      </div>
                      <Badge variant={rec.status === 'Present' ? 'success' : rec.status === 'Late' ? 'warning' : 'danger'}>
                        {rec.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card padding="lg" className="space-y-3">
              <h3 className="font-display text-headline-sm text-text-primary">Client Progress Audit Log</h3>
              {progress.length === 0 ? (
                <p className="text-caption text-text-muted">No trainer progress check-ins logged yet.</p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {progress.map((entry) => (
                    <div key={entry._id} className="rounded-lg border border-border-divider bg-surface-secondary/60 px-3 py-2 text-caption space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-text-primary">
                          {entry.userId?.name || 'Client'} • {entry.trainerId?.name || 'Coach'}
                        </span>
                        <span className="text-text-muted tabular-nums">{formatDateIST(entry.progressDate)}</span>
                      </div>
                      <p className="text-text-secondary">
                        Goal: {entry.goalProgressPercent ?? '—'}% • Consistency: {entry.consistencyScore ?? '—'}%
                        {entry.strengthMilestones?.length ? ` • ${entry.strengthMilestones[0]}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* CATEGORY MODAL */}
      <Modal
        isOpen={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCat ? `Edit ${editingCat.name}` : 'Create Trainer Category'}
        size="sm"
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <FormField label="Category Name" required>
            <Input
              value={catForm.name}
              onChange={(e) => setCatForm((s) => ({ ...s, name: e.target.value }))}
              placeholder="Strength & Conditioning"
              required
            />
          </FormField>
          <FormField label="Slug (optional auto)">
            <Input
              value={catForm.slug}
              onChange={(e) => setCatForm((s) => ({ ...s, slug: e.target.value }))}
              placeholder="strength-and-conditioning"
            />
          </FormField>
          <FormField label="Description">
            <Textarea
              rows={2}
              value={catForm.description}
              onChange={(e) => setCatForm((s) => ({ ...s, description: e.target.value }))}
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Display Order">
              <Input
                type="number"
                min={0}
                value={catForm.displayOrder}
                onChange={(e) => setCatForm((s) => ({ ...s, displayOrder: e.target.value }))}
              />
            </FormField>
            <div className="flex items-end pb-2">
              <Checkbox
                label="Active"
                checked={catForm.isActive}
                onChange={(e) => setCatForm((s) => ({ ...s, isActive: e.target.checked }))}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setCatModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Save</Button>
          </div>
        </form>
      </Modal>

      {/* PROGRAM MODAL */}
      <Modal
        isOpen={progModalOpen}
        onClose={() => setProgModalOpen(false)}
        title={editingProg ? `Edit ${editingProg.name}` : 'Create Training Program'}
        size="lg"
      >
        <form onSubmit={handleSaveProgram} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Program Name" required>
              <Input
                value={progForm.name}
                onChange={(e) => setProgForm((s) => ({ ...s, name: e.target.value }))}
                required
              />
            </FormField>
            <FormField label="Category">
              <Input
                value={progForm.category}
                onChange={(e) => setProgForm((s) => ({ ...s, category: e.target.value }))}
              />
            </FormField>
            <FormField label="Fitness Level">
              <Select
                value={progForm.fitnessLevel}
                onChange={(e) => setProgForm((s) => ({ ...s, fitnessLevel: e.target.value }))}
              >
                {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
              </Select>
            </FormField>
            <FormField label="Cover Image URL">
              <Input
                value={progForm.image}
                onChange={(e) => setProgForm((s) => ({ ...s, image: e.target.value }))}
              />
            </FormField>
          </div>

          <FormField label="Short Description">
            <Input
              value={progForm.shortDescription}
              onChange={(e) => setProgForm((s) => ({ ...s, shortDescription: e.target.value }))}
            />
          </FormField>
          <FormField label="Detailed Description">
            <Textarea
              rows={3}
              value={progForm.detailedDescription}
              onChange={(e) => setProgForm((s) => ({ ...s, detailedDescription: e.target.value }))}
            />
          </FormField>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <FormField label="Weeks">
              <Input type="number" min={1} value={progForm.durationWeeks} onChange={(e) => setProgForm((s) => ({ ...s, durationWeeks: e.target.value }))} />
            </FormField>
            <FormField label="Sessions/Wk">
              <Input type="number" min={1} value={progForm.sessionsPerWeek} onChange={(e) => setProgForm((s) => ({ ...s, sessionsPerWeek: e.target.value }))} />
            </FormField>
            <FormField label="Mins/Session">
              <Input type="number" min={15} value={progForm.sessionDurationMinutes} onChange={(e) => setProgForm((s) => ({ ...s, sessionDurationMinutes: e.target.value }))} />
            </FormField>
            <FormField label="Max Capacity">
              <Input type="number" min={1} value={progForm.maxCapacity} onChange={(e) => setProgForm((s) => ({ ...s, maxCapacity: e.target.value }))} />
            </FormField>
          </div>

          <div>
            <p className="text-caption font-semibold text-text-secondary mb-2">Available Modes</p>
            <div className="flex flex-wrap gap-3">
              {MODES.map((m) => (
                <Checkbox
                  key={m}
                  label={m}
                  checked={progForm.availableModes.includes(m)}
                  onChange={() => setProgForm((s) => ({ ...s, availableModes: toggleArrayId(s.availableModes, m) }))}
                />
              ))}
            </div>
          </div>

          <div>
            <p className="text-caption font-semibold text-text-secondary mb-2">Assigned Trainers</p>
            <div className="flex flex-wrap gap-3">
              {trainers.map((t) => (
                <Checkbox
                  key={t._id}
                  label={t.name}
                  checked={progForm.assignedTrainers.includes(t._id)}
                  onChange={() => setProgForm((s) => ({ ...s, assignedTrainers: toggleArrayId(s.assignedTrainers, t._id) }))}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Included Services (comma-separated)">
              <Input value={progForm.includedText} onChange={(e) => setProgForm((s) => ({ ...s, includedText: e.target.value }))} />
            </FormField>
            <FormField label="Requirements (comma-separated)">
              <Input value={progForm.requirementsText} onChange={(e) => setProgForm((s) => ({ ...s, requirementsText: e.target.value }))} />
            </FormField>
          </div>

          <div className="flex flex-wrap gap-4 pt-1">
            <Checkbox label="Published" checked={progForm.isActive} onChange={(e) => setProgForm((s) => ({ ...s, isActive: e.target.checked }))} />
            <Checkbox label="Featured" checked={progForm.featured} onChange={(e) => setProgForm((s) => ({ ...s, featured: e.target.checked }))} />
            <Checkbox label="Archived" checked={progForm.isArchived} onChange={(e) => setProgForm((s) => ({ ...s, isArchived: e.target.checked }))} />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setProgModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Save Program</Button>
          </div>
        </form>
      </Modal>

      {/* PACKAGE MODAL */}
      <Modal
        isOpen={pkgModalOpen}
        onClose={() => setPkgModalOpen(false)}
        title={editingPkg ? `Edit ${editingPkg.name}` : 'Create PT Package'}
        size="md"
      >
        <form onSubmit={handleSavePackage} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Package Name" required>
              <Input value={pkgForm.name} onChange={(e) => setPkgForm((s) => ({ ...s, name: e.target.value }))} required />
            </FormField>
            <FormField label="Training Mode">
              <Select value={pkgForm.trainingType} onChange={(e) => setPkgForm((s) => ({ ...s, trainingType: e.target.value }))}>
                {MODES.map((m) => <option key={m} value={m}>{m}</option>)}
              </Select>
            </FormField>
            <FormField label="Session Count" required>
              <Input type="number" min={1} value={pkgForm.sessionCount} onChange={(e) => setPkgForm((s) => ({ ...s, sessionCount: e.target.value }))} required />
            </FormField>
            <FormField label="Validity (Days)" required>
              <Input type="number" min={1} value={pkgForm.validityDays} onChange={(e) => setPkgForm((s) => ({ ...s, validityDays: e.target.value }))} required />
            </FormField>
            <FormField label="Regular Price (INR)" required>
              <Input type="number" min={1} value={pkgForm.price} onChange={(e) => setPkgForm((s) => ({ ...s, price: e.target.value }))} required />
            </FormField>
            <FormField label="Discount Price (INR)">
              <Input type="number" min={0} value={pkgForm.discountPrice} onChange={(e) => setPkgForm((s) => ({ ...s, discountPrice: e.target.value }))} />
            </FormField>
          </div>

          <FormField label="Linked Training Program">
            <Select value={pkgForm.programId} onChange={(e) => setPkgForm((s) => ({ ...s, programId: e.target.value }))}>
              <option value="">Any Program</option>
              {programs.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
            </Select>
          </FormField>

          <FormField label="Refund Policy">
            <Textarea rows={2} value={pkgForm.refundPolicy} onChange={(e) => setPkgForm((s) => ({ ...s, refundPolicy: e.target.value }))} />
          </FormField>

          <Checkbox label="Active for Member Checkout" checked={pkgForm.isActive} onChange={(e) => setPkgForm((s) => ({ ...s, isActive: e.target.checked }))} />

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setPkgModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Save Package</Button>
          </div>
        </form>
      </Modal>

      {/* MANAGE ENROLLMENT MODAL */}
      <Modal
        isOpen={Boolean(editingEnr)}
        onClose={() => setEditingEnr(null)}
        title="Manage PT Enrollment"
        subtitle={editingEnr ? `${editingEnr.enrollmentCode} • ${editingEnr.userId?.name || editingEnr.guestInfo?.name || 'Client'}` : ''}
        size="md"
      >
        <form onSubmit={handleSaveEnrollment} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Enrollment Status">
              <Select value={enrForm.status} onChange={(e) => setEnrForm((s) => ({ ...s, status: e.target.value }))}>
                {ENROLLMENT_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
              </Select>
            </FormField>
            <FormField label="Assigned Trainer">
              <Select value={enrForm.trainerId} onChange={(e) => setEnrForm((s) => ({ ...s, trainerId: e.target.value }))}>
                <option value="">Unassigned</option>
                {trainers.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
              </Select>
            </FormField>
            <FormField label="Total Sessions">
              <Input type="number" min={0} value={enrForm.totalSessions} onChange={(e) => setEnrForm((s) => ({ ...s, totalSessions: e.target.value }))} />
            </FormField>
            <FormField label="Remaining Sessions">
              <Input type="number" min={0} value={enrForm.remainingSessions} onChange={(e) => setEnrForm((s) => ({ ...s, remainingSessions: e.target.value }))} />
            </FormField>
          </div>
          <FormField label="Admin Notes">
            <Textarea rows={2} value={enrForm.adminNotes} onChange={(e) => setEnrForm((s) => ({ ...s, adminNotes: e.target.value }))} />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setEditingEnr(null)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Update Enrollment</Button>
          </div>
        </form>
      </Modal>

      {/* EDIT BOOKING MODAL */}
      <Modal
        isOpen={Boolean(editingBooking)}
        onClose={() => setEditingBooking(null)}
        title="Manage Session Booking"
        subtitle={editingBooking ? `${editingBooking.bookingCode}` : ''}
        size="md"
      >
        <form onSubmit={handleSaveBooking} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Booking Status">
              <Select value={bookingForm.status} onChange={(e) => setBookingForm((s) => ({ ...s, status: e.target.value }))}>
                {BOOKING_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
              </Select>
            </FormField>
            <FormField label="Assigned Trainer">
              <Select value={bookingForm.trainerId} onChange={(e) => setBookingForm((s) => ({ ...s, trainerId: e.target.value }))}>
                <option value="">Select Trainer</option>
                {trainers.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
              </Select>
            </FormField>
            <FormField label="Session Date (IST)">
              <Input type="date" value={bookingForm.sessionDate} onChange={(e) => setBookingForm((s) => ({ ...s, sessionDate: e.target.value }))} />
            </FormField>
            <FormField label="Start Time (HH:MM)">
              <Input value={bookingForm.startTime} onChange={(e) => setBookingForm((s) => ({ ...s, startTime: e.target.value }))} placeholder="09:00" />
            </FormField>
          </div>
          <FormField label="Admin Notes">
            <Textarea rows={2} value={bookingForm.adminNotes} onChange={(e) => setBookingForm((s) => ({ ...s, adminNotes: e.target.value }))} />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setEditingBooking(null)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Save Booking</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteCatTarget)}
        onClose={() => setDeleteCatTarget(null)}
        onConfirm={handleDeleteCategory}
        variant="danger"
        title="Delete Category?"
        description={`Delete category "${deleteCatTarget?.name || ''}"?`}
        confirmLabel="Delete"
        loading={saving}
      />
      <ConfirmDialog
        isOpen={Boolean(deleteProgTarget)}
        onClose={() => setDeleteProgTarget(null)}
        onConfirm={handleDeleteProgram}
        variant="danger"
        title="Delete Program?"
        description={`Delete training program "${deleteProgTarget?.name || ''}"?`}
        confirmLabel="Delete"
        loading={saving}
      />
      <ConfirmDialog
        isOpen={Boolean(deletePkgTarget)}
        onClose={() => setDeletePkgTarget(null)}
        onConfirm={handleDeletePackage}
        variant="danger"
        title="Delete Package?"
        description={`Delete PT package "${deletePkgTarget?.name || ''}"?`}
        confirmLabel="Delete"
        loading={saving}
      />
    </div>
  );
}
