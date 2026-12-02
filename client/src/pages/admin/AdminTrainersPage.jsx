import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Calendar,
  CalendarClock,
  ClipboardList,
  CloudUpload,
  Edit3,
  ExternalLink,
  FolderKanban,
  Package,
  Plus,
  Power,
  Star,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import AdminDashboardLayout from '../../layouts/AdminDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import PageHeader from '../../components/layout/PageHeader';
import DataTable from '../../components/admin/DataTable';
import AdminTrainingOperationsTabs from '../../components/admin/AdminTrainingOperationsTabs';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Alert from '../../components/common/Alert';
import ErrorState from '../../components/common/ErrorState';
import FormField from '../../components/forms/FormField';
import Input from '../../components/forms/Input';
import Select from '../../components/forms/Select';
import Textarea from '../../components/forms/Textarea';
import Checkbox from '../../components/forms/Checkbox';
import { adminService } from '../../services/adminService';
import { trainingService } from '../../services/trainingService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useToast } from '../../context/ToastContext';
import { broadcastLiveContentUpdate, useSettings } from '../../context/SettingsContext';
import { uploadFileToCloudinary } from '../../utils/cloudinaryUpload';
import { cn } from '../../utils/cn';

const DAY_LABELS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const DEFAULT_WEEK = DAY_LABELS.map((_, idx) => ({
  dayOfWeek: idx,
  isWorking: idx !== 0,
  startTime: '06:00',
  endTime: '20:00',
  breakStart: '13:00',
  breakEnd: '15:00',
}));

const EMPTY_FORM = {
  name: '',
  slug: '',
  designation: '',
  specialization: '',
  categoriesText: '',
  shortIntro: '',
  bio: '',
  languagesText: 'English, Hindi',
  qualificationsText: '',
  certificationsText: '',
  skillsText: '',
  achievementsText: '',
  philosophy: '',
  coachingApproach: '',
  programsText: '',
  experienceYears: 0,
  availability: '',
  contactEmail: '',
  image: '',
  introVideoUrl: '',
  description: '',
  instagram: '',
  linkedin: '',
  youtube: '',
  assignedUserId: '',
  autoAssignEnabled: true,
  featured: false,
  displayOrder: 1,
  isActive: true,
};

const parseCommaList = (val = '') =>
  String(val)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

export default function AdminTrainersPage() {
  const { showToast } = useToast();
  const { settings, reloadSettings } = useSettings();

  const [activeTab, setActiveTab] = useState('trainers');

  const trainersQuery = useAsyncData(adminService.getTrainers, []);
  const trainers = Array.isArray(trainersQuery.data) ? trainersQuery.data : [];

  const staffQuery = useAsyncData(adminService.getStaffList, []);
  const staffUsers = Array.isArray(staffQuery.data) ? staffQuery.data : [];
  const trainerAccounts = useMemo(
    () => staffUsers.filter((u) => u.role === 'trainer'),
    [staffUsers]
  );

  // Training Operations state loaded in parallel for sub-tabs
  const [opsLoading, setOpsLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [packages, setPackages] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [progress, setProgress] = useState([]);
  const [reports, setReports] = useState(null);

  const loadTrainingOperations = useCallback(async () => {
    setOpsLoading(true);
    try {
      const [cats, progs, pkgs, enrs, bks, att, progLogs, reps] = await Promise.all([
        trainingService.adminGetCategories(),
        trainingService.adminGetPrograms(),
        trainingService.adminGetPackages(),
        trainingService.adminGetEnrollments(),
        trainingService.adminGetBookings(),
        trainingService.adminGetAttendance(),
        trainingService.adminGetProgress(),
        trainingService.adminGetReports(),
      ]);
      setCategories(cats || []);
      setPrograms(progs || []);
      setPackages(pkgs || []);
      setEnrollments(enrs || []);
      setBookings(bks || []);
      setAttendance(att || []);
      setProgress(progLogs || []);
      setReports(reps || null);
    } catch {
      // keep existing state cleanly
    } finally {
      setOpsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTrainingOperations();
  }, [loadTrainingOperations]);

  const reloadAllData = async () => {
    await Promise.all([trainersQuery.reload(), loadTrainingOperations(), reloadSettings({ silent: true })]);
    broadcastLiveContentUpdate();
  };

  // Trainer CRUD modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTrainer, setEditingTrainer] = useState(null);
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Trainer Availability Modal state
  const [availTrainer, setAvailTrainer] = useState(null);
  const [availLoading, setAvailLoading] = useState(false);
  const [availSchedule, setAvailSchedule] = useState(DEFAULT_WEEK);
  const [slotDuration, setSlotDuration] = useState(60);
  const [isAcceptingBookings, setIsAcceptingBookings] = useState(true);
  const [unavailableDates, setUnavailableDates] = useState([]);
  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [newHolidayReason, setNewHolidayReason] = useState('');

  const openCreateModal = () => {
    setEditingTrainer(null);
    setFormState({ ...EMPTY_FORM, displayOrder: trainers.length + 1 });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (trainer) => {
    setEditingTrainer(trainer);
    setFormState({
      name: trainer.name || '',
      slug: trainer.slug || '',
      designation: trainer.designation || '',
      specialization: trainer.specialization || '',
      categoriesText: Array.isArray(trainer.categories) ? trainer.categories.join(', ') : '',
      shortIntro: trainer.shortIntro || '',
      bio: trainer.bio || '',
      languagesText: Array.isArray(trainer.languages) ? trainer.languages.join(', ') : 'English, Hindi',
      qualificationsText: Array.isArray(trainer.qualifications) ? trainer.qualifications.join(', ') : '',
      certificationsText: Array.isArray(trainer.certifications) ? trainer.certifications.join(', ') : '',
      skillsText: Array.isArray(trainer.skills) ? trainer.skills.join(', ') : '',
      achievementsText: Array.isArray(trainer.achievements) ? trainer.achievements.join(', ') : '',
      philosophy: trainer.philosophy || '',
      coachingApproach: trainer.coachingApproach || '',
      programsText: Array.isArray(trainer.programs) ? trainer.programs.join(', ') : '',
      experienceYears: trainer.experienceYears ?? 0,
      availability: trainer.availability || '',
      contactEmail: trainer.contactEmail || '',
      image: trainer.image || '',
      introVideoUrl: trainer.introVideoUrl || '',
      description: trainer.description || '',
      instagram: trainer.socialLinks?.instagram || '',
      linkedin: trainer.socialLinks?.linkedin || '',
      youtube: trainer.socialLinks?.youtube || '',
      assignedUserId: trainer.assignedUserId?._id || trainer.assignedUserId || '',
      autoAssignEnabled: trainer.autoAssignEnabled !== false,
      featured: Boolean(trainer.featured),
      displayOrder: trainer.displayOrder ?? 1,
      isActive: trainer.isActive !== false,
    });
    setFormError('');
    setModalOpen(true);
  };

  const openAvailabilityModal = async (trainer) => {
    setAvailTrainer(trainer);
    setAvailLoading(true);
    try {
      const data = await trainingService.adminGetTrainerAvailability(trainer._id);
      if (data?.weeklySchedule?.length === 7) {
        setAvailSchedule(data.weeklySchedule);
      } else {
        setAvailSchedule(DEFAULT_WEEK);
      }
      setSlotDuration(data?.slotDurationMinutes || 60);
      setIsAcceptingBookings(data?.isAcceptingBookings !== false);
      setUnavailableDates(Array.isArray(data?.unavailableDates) ? data.unavailableDates : []);
    } catch {
      setAvailSchedule(DEFAULT_WEEK);
    } finally {
      setAvailLoading(false);
    }
  };

  const handleSaveAvailability = async (e) => {
    e.preventDefault();
    if (!availTrainer) return;
    setSaving(true);
    try {
      await trainingService.adminUpdateTrainerAvailability(availTrainer._id, {
        weeklySchedule: availSchedule.map((d) => ({
          dayOfWeek: d.dayOfWeek,
          isWorking: Boolean(d.isWorking),
          startTime: d.startTime || '06:00',
          endTime: d.endTime || '20:00',
          breakStart: d.breakStart || '',
          breakEnd: d.breakEnd || '',
        })),
        slotDurationMinutes: Number(slotDuration || 60),
        isAcceptingBookings: Boolean(isAcceptingBookings),
        unavailableDates,
      });
      showToast({ title: 'Schedule Saved', message: `${availTrainer.name} weekly IST slots updated.`, variant: 'success' });
      setAvailTrainer(null);
    } catch (err) {
      showToast({ title: 'Schedule Error', message: err.response?.data?.message || 'Unable to save trainer schedule.', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setFormError('');
    try {
      const uploaded = await uploadFileToCloudinary(file, 'auragym/trainers');
      setFormState((s) => ({ ...s, image: uploaded.imageUrl }));
      showToast({ title: 'Trainer photo uploaded', message: 'Cloudinary URL attached.', variant: 'success' });
    } catch (err) {
      setFormError(err.response?.data?.message || err.message || 'Image upload failed.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSaveTrainer = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');

    const payload = {
      name: formState.name.trim(),
      slug: formState.slug.trim() || undefined,
      designation: formState.designation.trim(),
      specialization: formState.specialization.trim(),
      categories: parseCommaList(formState.categoriesText),
      shortIntro: formState.shortIntro.trim(),
      bio: formState.bio.trim(),
      languages: parseCommaList(formState.languagesText),
      qualifications: parseCommaList(formState.qualificationsText),
      certifications: parseCommaList(formState.certificationsText),
      skills: parseCommaList(formState.skillsText),
      achievements: parseCommaList(formState.achievementsText),
      philosophy: formState.philosophy.trim(),
      coachingApproach: formState.coachingApproach.trim(),
      programs: parseCommaList(formState.programsText),
      experienceYears: Number(formState.experienceYears || 0),
      availability: formState.availability.trim(),
      contactEmail: formState.contactEmail.trim(),
      image: formState.image.trim(),
      introVideoUrl: formState.introVideoUrl.trim(),
      description: formState.description.trim() || formState.shortIntro.trim(),
      assignedUserId: formState.assignedUserId || null,
      autoAssignEnabled: Boolean(formState.autoAssignEnabled),
      socialLinks: {
        instagram: formState.instagram.trim(),
        linkedin: formState.linkedin.trim(),
        youtube: formState.youtube.trim(),
      },
      featured: Boolean(formState.featured),
      displayOrder: Number(formState.displayOrder || 1),
      isActive: Boolean(formState.isActive),
    };

    try {
      if (editingTrainer) {
        await adminService.updateTrainer(editingTrainer._id, payload);
        showToast({ title: 'Trainer updated', message: `${payload.name} saved cleanly.`, variant: 'success' });
      } else {
        await adminService.createTrainer(payload);
        showToast({ title: 'Trainer added', message: `${payload.name} published.`, variant: 'success' });
      }
      setModalOpen(false);
      await reloadAllData();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Unable to save trainer profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisibility = async (trainer) => {
    try {
      await adminService.updateTrainer(trainer._id, { isActive: !trainer.isActive });
      showToast({
        title: trainer.isActive ? 'Trainer Hidden' : 'Trainer Published',
        message: `${trainer.name} updated.`,
        variant: 'success',
      });
      await trainersQuery.reload();
      broadcastLiveContentUpdate();
    } catch (err) {
      showToast({
        title: 'Update Failed',
        message: err.response?.data?.message || 'Unable to toggle visibility.',
        variant: 'error',
      });
    }
  };

  const handleDeleteTrainer = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminService.deleteTrainer(deleteTarget._id);
      showToast({ title: 'Trainer deleted', message: `${deleteTarget.name} removed.`, variant: 'success' });
      setDeleteTarget(null);
      await reloadAllData();
    } catch (err) {
      showToast({
        title: 'Delete Failed',
        message: err.response?.data?.message || 'Could not remove trainer.',
        variant: 'error',
      });
      setDeleteTarget(null);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Trainer',
      render: (row) => (
        <div className="flex items-center gap-3">
          <Avatar src={row.image} name={row.name} size="sm" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-text-primary truncate">{row.name}</span>
              {row.featured && <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400 shrink-0" />}
            </div>
            <p className="text-caption text-text-muted truncate">
              {row.designation || row.specialization}
              {row.slug ? ` • /trainers/${row.slug}` : ''}
            </p>
          </div>
        </div>
      ),
    },
    { key: 'specialization', label: 'Specialization' },
    {
      key: 'experienceYears',
      label: 'Experience',
      render: (row) => <span className="tabular-nums">{typeof row.experienceYears === 'number' ? `${row.experienceYears} yrs` : '—'}</span>,
    },
    {
      key: 'isActive',
      label: 'Status',
      render: (row) => (
        <div className="flex flex-wrap gap-1.5">
          <Badge variant={row.isActive ? 'success' : 'neutral'}>{row.isActive ? 'Published' : 'Hidden'}</Badge>
          {row.assignedUserId && <Badge variant="info">Portal Linked</Badge>}
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex flex-wrap justify-end items-center gap-1.5">
          <Button variant="secondary" size="sm" leftIcon={<CalendarClock className="h-3.5 w-3.5" />} onClick={() => openAvailabilityModal(row)}>
            Slots
          </Button>
          <Button variant="secondary" size="sm" leftIcon={<Edit3 className="h-3.5 w-3.5" />} onClick={() => openEditModal(row)}>
            Edit
          </Button>
          <Button variant="secondary" size="sm" leftIcon={<Power className="h-3.5 w-3.5" />} onClick={() => handleToggleVisibility(row)}>
            {row.isActive ? 'Hide' : 'Publish'}
          </Button>
          <Button variant="destructive" size="sm" leftIcon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => setDeleteTarget(row)}>
            Delete
          </Button>
        </div>
      ),
    },
  ];

  const tabs = [
    { id: 'trainers', label: `Trainers (${trainers.length})`, icon: Users },
    { id: 'categories', label: `Categories (${categories.length})`, icon: Award },
    { id: 'programs', label: `Programs (${programs.length})`, icon: FolderKanban },
    { id: 'packages', label: `PT Packages (${packages.length})`, icon: Package },
    { id: 'operations', label: `Enrollments & Bookings (${enrollments.length}/${bookings.length})`, icon: ClipboardList },
    { id: 'reports', label: 'Reports & Policy', icon: BarChart3 },
  ];

  return (
    <AdminDashboardLayout>
      <SeoHead title="Personal Training & Trainers Console" description="Manage Aura Gym trainers, programs, packages, and bookings" path="/admin/trainers" noIndex />

      <div className="space-y-6">
        <PageHeader
          eyebrow="Personal Training & Coaching"
          title="Trainers & PT Operations"
          subtitle="Full administrative control over trainers, specializations, IST schedules, training programs, Razorpay PT packages, bookings, and policies."
          breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Trainers & PT' }]}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/trainers" target="_blank" rel="noreferrer">
                <Button variant="secondary" size="sm" rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
                  Public Directory
                </Button>
              </Link>
              <Button variant="primary" size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
                Add Trainer
              </Button>
            </div>
          }
        />

        {/* Console Sub-Tabs */}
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
                  'inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-caption sm:text-body-md font-medium transition-colors',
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

        {activeTab === 'trainers' ? (
          trainersQuery.error ? (
            <ErrorState title="Unable to Load Trainers" message={trainersQuery.error} onRetry={trainersQuery.reload} />
          ) : (
            <DataTable
              columns={columns}
              data={trainers}
              keyField="_id"
              loading={trainersQuery.loading}
              emptyTitle="No Trainers Added Yet"
              emptyDescription="Add your first trainer profile to showcase coaching staff on the public website."
              emptyActionLabel="Add Trainer"
              onEmptyAction={openCreateModal}
              mobileCardRenderer={(row) => (
                <Card padding="sm" className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar src={row.image} name={row.name} size="sm" />
                      <div>
                        <p className="font-semibold text-text-primary">{row.name}</p>
                        <p className="text-caption text-text-muted">{row.specialization}</p>
                      </div>
                    </div>
                    <Badge variant={row.isActive ? 'success' : 'neutral'}>{row.isActive ? 'Published' : 'Hidden'}</Badge>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-border-divider">
                    <Button variant="secondary" size="sm" onClick={() => openAvailabilityModal(row)}>Slots</Button>
                    <Button variant="secondary" size="sm" onClick={() => openEditModal(row)}>Edit</Button>
                    <Button variant="secondary" size="sm" onClick={() => handleToggleVisibility(row)}>
                      {row.isActive ? 'Hide' : 'Publish'}
                    </Button>
                    <Button variant="destructive" size="sm" onClick={() => setDeleteTarget(row)}>Delete</Button>
                  </div>
                </Card>
              )}
            />
          )
        ) : (
          <AdminTrainingOperationsTabs
            activeTab={activeTab}
            trainers={trainers}
            categories={categories}
            programs={programs}
            packages={packages}
            enrollments={enrollments}
            bookings={bookings}
            attendance={attendance}
            progress={progress}
            reports={reports}
            settings={settings}
            loading={opsLoading}
            onReloadAll={reloadAllData}
          />
        )}
      </div>

      {/* TRAINER CREATE / EDIT MODAL */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTrainer ? `Edit ${editingTrainer.name}` : 'Add Trainer Profile'}
        subtitle="Trainer details sync to /trainers, /trainers/:slug, and the Coach Portal."
        size="lg"
      >
        <form onSubmit={handleSaveTrainer} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          {formError && <Alert variant="error" message={formError} onDismiss={() => setFormError('')} />}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="Trainer Name" htmlFor="tr-name" required>
              <Input
                id="tr-name"
                value={formState.name}
                onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                placeholder="Vikram Rathore"
                leftIcon={<UserCheck className="h-4 w-4" />}
                required
              />
            </FormField>
            <FormField label="URL Slug (auto if blank)" htmlFor="tr-slug">
              <Input
                id="tr-slug"
                value={formState.slug}
                onChange={(e) => setFormState((s) => ({ ...s, slug: e.target.value }))}
                placeholder="vikram-rathore"
              />
            </FormField>
            <FormField label="Designation / Title" htmlFor="tr-desig">
              <Input
                id="tr-desig"
                value={formState.designation}
                onChange={(e) => setFormState((s) => ({ ...s, designation: e.target.value }))}
                placeholder="Head Strength Coach"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="Primary Specialization" htmlFor="tr-spec" required>
              <Input
                id="tr-spec"
                value={formState.specialization}
                onChange={(e) => setFormState((s) => ({ ...s, specialization: e.target.value }))}
                placeholder="Strength & Conditioning"
                required
              />
            </FormField>
            <FormField label="Experience (Years)" htmlFor="tr-exp">
              <Input
                id="tr-exp"
                type="number"
                min={0}
                max={60}
                value={formState.experienceYears}
                onChange={(e) => setFormState((s) => ({ ...s, experienceYears: e.target.value }))}
              />
            </FormField>
            <FormField label="Display Order" htmlFor="tr-order">
              <Input
                id="tr-order"
                type="number"
                min={0}
                value={formState.displayOrder}
                onChange={(e) => setFormState((s) => ({ ...s, displayOrder: e.target.value }))}
              />
            </FormField>
          </div>

          <div className="rounded-lg border border-border-subtle bg-surface-secondary p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-label-md text-text-primary">Trainer Photo (Cloudinary Direct Upload)</p>
              <p className="text-caption text-text-muted">Upload portrait or enter `/images/trainers/...` or HTTPS URL.</p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded bg-surface-elevated border border-border-subtle px-3 py-2 text-label-md text-text-primary hover:border-accent transition-colors shrink-0">
              <CloudUpload className="h-4 w-4 text-accent" />
              <span>{uploadingImage ? 'Uploading...' : 'Upload Portrait'}</span>
              <input type="file" accept="image/*" className="hidden" disabled={uploadingImage} onChange={handlePhotoUpload} />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Image URL" htmlFor="tr-img">
              <Input
                id="tr-img"
                value={formState.image}
                onChange={(e) => setFormState((s) => ({ ...s, image: e.target.value }))}
                placeholder="/images/trainers/coach-vikram.jpg"
              />
            </FormField>
            <FormField label="Linked Trainer Portal Account" htmlFor="tr-user">
              <Select
                id="tr-user"
                value={formState.assignedUserId}
                onChange={(e) => setFormState((s) => ({ ...s, assignedUserId: e.target.value }))}
              >
                <option value="">Not linked to login user</option>
                {trainerAccounts.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Availability Summary" htmlFor="tr-avail">
              <Input
                id="tr-avail"
                value={formState.availability}
                onChange={(e) => setFormState((s) => ({ ...s, availability: e.target.value }))}
                placeholder="Mon–Sat, 6 AM – 8 PM IST"
              />
            </FormField>
            <FormField label="Coach Contact Email" htmlFor="tr-email">
              <Input
                id="tr-email"
                type="email"
                value={formState.contactEmail}
                onChange={(e) => setFormState((s) => ({ ...s, contactEmail: e.target.value }))}
                placeholder="coach@auragym.com"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Categories (comma-separated)">
              <Input value={formState.categoriesText} onChange={(e) => setFormState((s) => ({ ...s, categoriesText: e.target.value }))} placeholder="Strength Training, Powerlifting" />
            </FormField>
            <FormField label="Languages (comma-separated)">
              <Input value={formState.languagesText} onChange={(e) => setFormState((s) => ({ ...s, languagesText: e.target.value }))} placeholder="English, Hindi" />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Certifications (comma-separated)">
              <Input value={formState.certificationsText} onChange={(e) => setFormState((s) => ({ ...s, certificationsText: e.target.value }))} placeholder="NSCA CSCS, CrossFit L2" />
            </FormField>
            <FormField label="Qualifications (comma-separated)">
              <Input value={formState.qualificationsText} onChange={(e) => setFormState((s) => ({ ...s, qualificationsText: e.target.value }))} placeholder="B.P.Ed, Certified Sports Nutritionist" />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Skills (comma-separated)">
              <Input value={formState.skillsText} onChange={(e) => setFormState((s) => ({ ...s, skillsText: e.target.value }))} placeholder="Powerlifting, Hypertrophy, Mobility" />
            </FormField>
            <FormField label="Achievements (comma-separated)">
              <Input value={formState.achievementsText} onChange={(e) => setFormState((s) => ({ ...s, achievementsText: e.target.value }))} placeholder="National Powerlifting Finalist" />
            </FormField>
          </div>

          <FormField label="Short Card Intro">
            <Input value={formState.shortIntro} onChange={(e) => setFormState((s) => ({ ...s, shortIntro: e.target.value }))} placeholder="One-line elevator summary for trainer cards" />
          </FormField>

          <FormField label="Detailed Bio / Description">
            <Textarea rows={3} value={formState.bio || formState.description} onChange={(e) => setFormState((s) => ({ ...s, bio: e.target.value, description: e.target.value }))} placeholder="Full coaching background and specialties..." />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Coaching Philosophy">
              <Textarea rows={2} value={formState.philosophy} onChange={(e) => setFormState((s) => ({ ...s, philosophy: e.target.value }))} />
            </FormField>
            <FormField label="Coaching Approach">
              <Textarea rows={2} value={formState.coachingApproach} onChange={(e) => setFormState((s) => ({ ...s, coachingApproach: e.target.value }))} />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="Instagram URL">
              <Input value={formState.instagram} onChange={(e) => setFormState((s) => ({ ...s, instagram: e.target.value }))} />
            </FormField>
            <FormField label="LinkedIn URL">
              <Input value={formState.linkedin} onChange={(e) => setFormState((s) => ({ ...s, linkedin: e.target.value }))} />
            </FormField>
            <FormField label="Intro Video URL">
              <Input value={formState.introVideoUrl} onChange={(e) => setFormState((s) => ({ ...s, introVideoUrl: e.target.value }))} />
            </FormField>
          </div>

          <div className="flex flex-wrap gap-5 pt-1">
            <Checkbox label="Publish on Website" checked={formState.isActive} onChange={(e) => setFormState((s) => ({ ...s, isActive: e.target.checked }))} />
            <Checkbox label="Feature Coach" checked={formState.featured} onChange={(e) => setFormState((s) => ({ ...s, featured: e.target.checked }))} />
            <Checkbox label="Allow Auto-Assign" checked={formState.autoAssignEnabled} onChange={(e) => setFormState((s) => ({ ...s, autoAssignEnabled: e.target.checked }))} />
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving || uploadingImage}>
              {editingTrainer ? 'Save Changes' : 'Add Trainer'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* TRAINER WEEKLY AVAILABILITY & HOLIDAY MODAL */}
      <Modal
        isOpen={Boolean(availTrainer)}
        onClose={() => setAvailTrainer(null)}
        title={`IST Schedule — ${availTrainer?.name || ''}`}
        subtitle="Configure working hours, mid-day break windows, and holiday dates (Asia/Kolkata)."
        size="lg"
      >
        {availLoading ? (
          <p className="text-body-md text-text-secondary py-6 text-center">Loading trainer schedule...</p>
        ) : (
          <form onSubmit={handleSaveAvailability} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Default Slot Duration (Minutes)">
                <Select value={slotDuration} onChange={(e) => setSlotDuration(Number(e.target.value))}>
                  <option value={30}>30 minutes</option>
                  <option value={45}>45 minutes</option>
                  <option value={60}>60 minutes</option>
                  <option value={90}>90 minutes</option>
                </Select>
              </FormField>
              <div className="flex items-end pb-2">
                <Checkbox
                  label="Accepting New Bookings"
                  checked={isAcceptingBookings}
                  onChange={(e) => setIsAcceptingBookings(e.target.checked)}
                />
              </div>
            </div>

            <div className="space-y-2">
              {availSchedule.map((day, idx) => (
                <div key={day.dayOfWeek} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center rounded-lg border border-border-divider bg-surface-secondary/60 p-2.5">
                  <div className="md:col-span-3">
                    <Checkbox
                      label={DAY_LABELS[day.dayOfWeek]}
                      checked={day.isWorking}
                      onChange={(e) =>
                        setAvailSchedule((prev) =>
                          prev.map((d, i) => (i === idx ? { ...d, isWorking: e.target.checked } : d))
                        )
                      }
                    />
                  </div>
                  <div className="md:col-span-4 flex items-center gap-2">
                    <Input
                      type="time"
                      disabled={!day.isWorking}
                      value={day.startTime}
                      onChange={(e) =>
                        setAvailSchedule((prev) =>
                          prev.map((d, i) => (i === idx ? { ...d, startTime: e.target.value } : d))
                        )
                      }
                    />
                    <span className="text-caption text-text-muted">to</span>
                    <Input
                      type="time"
                      disabled={!day.isWorking}
                      value={day.endTime}
                      onChange={(e) =>
                        setAvailSchedule((prev) =>
                          prev.map((d, i) => (i === idx ? { ...d, endTime: e.target.value } : d))
                        )
                      }
                    />
                  </div>
                  <div className="md:col-span-5 flex items-center gap-2">
                    <span className="text-caption text-text-muted shrink-0">Break:</span>
                    <Input
                      type="time"
                      disabled={!day.isWorking}
                      value={day.breakStart || ''}
                      onChange={(e) =>
                        setAvailSchedule((prev) =>
                          prev.map((d, i) => (i === idx ? { ...d, breakStart: e.target.value } : d))
                        )
                      }
                    />
                    <Input
                      type="time"
                      disabled={!day.isWorking}
                      value={day.breakEnd || ''}
                      onChange={(e) =>
                        setAvailSchedule((prev) =>
                          prev.map((d, i) => (i === idx ? { ...d, breakEnd: e.target.value } : d))
                        )
                      }
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-border-divider bg-surface-secondary/50 p-3 space-y-3">
              <p className="text-caption font-semibold text-text-primary">Holiday / Unavailable Dates</p>
              <div className="flex flex-wrap gap-2">
                <Input type="date" value={newHolidayDate} onChange={(e) => setNewHolidayDate(e.target.value)} className="w-44" />
                <Input value={newHolidayReason} onChange={(e) => setNewHolidayReason(e.target.value)} placeholder="Reason (e.g., Seminar / Leave)" className="flex-1 min-w-[160px]" />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    if (!newHolidayDate) return;
                    setUnavailableDates((prev) => [
                      ...prev.filter((u) => u.date !== newHolidayDate),
                      { date: newHolidayDate, reason: newHolidayReason.trim() || 'Unavailable' },
                    ]);
                    setNewHolidayDate('');
                    setNewHolidayReason('');
                  }}
                >
                  Add Holiday
                </Button>
              </div>
              {unavailableDates.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {unavailableDates.map((u) => (
                    <Badge key={u.date} variant="warning">
                      <span>{u.date} ({u.reason})</span>
                      <button
                        type="button"
                        className="ml-2 text-xs underline"
                        onClick={() => setUnavailableDates((prev) => prev.filter((item) => item.date !== u.date))}
                      >
                        ×
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setAvailTrainer(null)}>Cancel</Button>
              <Button type="submit" variant="primary" loading={saving}>Save Weekly Schedule</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteTrainer}
        loading={saving}
        variant="danger"
        title="Delete Trainer Profile?"
        description={`Are you sure you want to delete ${deleteTarget?.name || 'this trainer'}?`}
        confirmLabel="Delete Trainer"
      />
    </AdminDashboardLayout>
  );
}
