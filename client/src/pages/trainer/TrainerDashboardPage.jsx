import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Activity,
  Award,
  Bell,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  CheckSquare,
  ClipboardList,
  Clock,
  Dumbbell,
  Plus,
  Save,
  Trash2,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import TrainerDashboardLayout from '../../layouts/TrainerDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import PageHeader from '../../components/layout/PageHeader';
import StatCard from '../../components/dashboard/StatCard';
import BookingCalendar from '../../components/training/BookingCalendar';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Modal from '../../components/common/Modal';
import Alert from '../../components/common/Alert';
import Skeleton from '../../components/common/Skeleton';
import ErrorState from '../../components/common/ErrorState';
import FormField from '../../components/forms/FormField';
import Input from '../../components/forms/Input';
import Select from '../../components/forms/Select';
import Textarea from '../../components/forms/Textarea';
import Checkbox from '../../components/forms/Checkbox';
import { trainingService } from '../../services/trainingService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useToast } from '../../context/ToastContext';
import { formatDateIST, formatDateTimeIST } from '../../utils/formatters';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function TrainerDashboardPage() {
  const { section = 'overview' } = useParams();
  const { showToast } = useToast();

  const overviewQuery = useAsyncData(trainingService.getTrainerOverview, null, [section]);
  const clientsQuery = useAsyncData(trainingService.getTrainerClients, [], [section]);
  const programsQuery = useAsyncData(trainingService.getTrainerPrograms, [], [section]);
  const availabilityQuery = useAsyncData(trainingService.getTrainerAvailability, null, [section]);
  const bookingsQuery = useAsyncData(trainingService.getTrainerBookings, [], [section]);
  const attendanceQuery = useAsyncData(trainingService.getTrainerAttendance, [], [section]);
  const workoutsQuery = useAsyncData(trainingService.getTrainerWorkouts, [], [section]);
  const progressQuery = useAsyncData(trainingService.getTrainerProgress, [], [section]);
  const notificationsQuery = useAsyncData(trainingService.getTrainerNotifications, { notifications: [], unreadCount: 0 }, [section]);

  const [saving, setSaving] = useState(false);

  // Profile State
  const [profileForm, setProfileForm] = useState({
    shortIntro: '',
    bio: '',
    philosophy: '',
    coachingApproach: '',
    availability: '',
    languagesText: '',
    skillsText: '',
    introVideoUrl: '',
  });

  // Schedule State
  const [schedForm, setSchedForm] = useState(null);
  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [newHolidayReason, setNewHolidayReason] = useState('Personal Leave');

  // Client Dossier Modal
  const [selectedClient, setSelectedClient] = useState(null);

  // Booking Action / Session Notes Modal
  const [bookingModal, setBookingModal] = useState(null);
  const [bookingActionForm, setBookingActionForm] = useState({
    status: 'Confirmed',
    sessionDate: '',
    startTime: '',
    trainerNotes: '',
  });

  // Workout Plan Modal
  const [workoutOpen, setWorkoutOpen] = useState(false);
  const [editingWorkoutId, setEditingWorkoutId] = useState(null);
  const [workoutForm, setWorkoutForm] = useState({
    title: '',
    userId: '',
    goal: '',
    status: 'Active',
    notes: '',
    weeklyDays: [
      {
        dayLabel: 'Day 1',
        focus: 'Compound Strength',
        exercises: [
          {
            name: 'Barbell Back Squat',
            muscleGroup: 'Legs',
            equipment: 'Barbell & Rack',
            sets: 4,
            reps: '6-8',
            restSeconds: 120,
            instructions: 'Maintain neutral brace and full depth.',
          },
        ],
      },
    ],
  });

  // Progress Modal
  const [progressOpen, setProgressOpen] = useState(false);
  const [progressForm, setProgressForm] = useState({
    userId: '',
    consistencyScore: 90,
    goalProgressPercent: 50,
    strengthMilestonesText: '',
    exerciseName: 'Squat',
    exerciseValue: '100 kg x 5',
    observations: '',
    notes: '',
    consentedMetrics: false,
    weightKg: '',
    bodyFatPercent: '',
  });

  // Attendance Modal
  const [attForm, setAttForm] = useState({ bookingId: '', status: 'Present', notes: '' });

  useEffect(() => {
    const tr = overviewQuery.data?.trainer;
    if (tr) {
      setProfileForm({
        shortIntro: tr.shortIntro || '',
        bio: tr.bio || tr.description || '',
        philosophy: tr.philosophy || '',
        coachingApproach: tr.coachingApproach || '',
        availability: tr.availability || '',
        languagesText: Array.isArray(tr.languages) ? tr.languages.join(', ') : '',
        skillsText: Array.isArray(tr.skills) ? tr.skills.join(', ') : '',
        introVideoUrl: tr.introVideoUrl || '',
      });
    }
  }, [overviewQuery.data?.trainer]);

  useEffect(() => {
    if (availabilityQuery.data) {
      setSchedForm(availabilityQuery.data);
    }
  }, [availabilityQuery.data]);

  const metrics = overviewQuery.data?.metrics || {};
  const clients = Array.isArray(clientsQuery.data) ? clientsQuery.data : [];
  const bookings = Array.isArray(bookingsQuery.data) ? bookingsQuery.data : [];
  const programs = Array.isArray(programsQuery.data) ? programsQuery.data : [];
  const attendanceList = Array.isArray(attendanceQuery.data) ? attendanceQuery.data : [];
  const workoutPlans = Array.isArray(workoutsQuery.data) ? workoutsQuery.data : [];
  const progressList = Array.isArray(progressQuery.data) ? progressQuery.data : [];
  const notifications = Array.isArray(notificationsQuery.data?.notifications) ? notificationsQuery.data.notifications : [];

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await trainingService.updateTrainerSelfProfile({
        shortIntro: profileForm.shortIntro.trim(),
        bio: profileForm.bio.trim(),
        philosophy: profileForm.philosophy.trim(),
        coachingApproach: profileForm.coachingApproach.trim(),
        availability: profileForm.availability.trim(),
        languages: profileForm.languagesText.split(',').map((x) => x.trim()).filter(Boolean),
        skills: profileForm.skillsText.split(',').map((x) => x.trim()).filter(Boolean),
        introVideoUrl: profileForm.introVideoUrl.trim(),
      });
      showToast({ title: 'Trainer Profile Saved', variant: 'success' });
      overviewQuery.reload();
    } catch (err) {
      showToast({ title: 'Save Failed', message: err.response?.data?.message || 'Unable to update profile.', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSchedule = async (e) => {
    e.preventDefault();
    if (!schedForm) return;
    setSaving(true);
    try {
      await trainingService.updateTrainerAvailability({
        weeklySchedule: schedForm.weeklySchedule,
        slotDurationMinutes: Number(schedForm.slotDurationMinutes || 60),
        unavailableDates: schedForm.unavailableDates || [],
        isAcceptingBookings: Boolean(schedForm.isAcceptingBookings),
      });
      showToast({ title: 'Schedule & Availability Saved', variant: 'success' });
      availabilityQuery.reload();
    } catch (err) {
      showToast({ title: 'Update Failed', message: err.response?.data?.message || 'Unable to save schedule.', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const openBookingEditor = (b) => {
    setBookingModal(b);
    setBookingActionForm({
      status: b.status || 'Confirmed',
      sessionDate: b.sessionDate || '',
      startTime: b.startTime || '',
      trainerNotes: b.trainerNotes || '',
    });
  };

  const handleUpdateBooking = async (e) => {
    e.preventDefault();
    if (!bookingModal) return;
    setSaving(true);
    try {
      const payload = {
        status: bookingActionForm.status,
        trainerNotes: bookingActionForm.trainerNotes,
      };
      if (
        bookingActionForm.sessionDate !== bookingModal.sessionDate ||
        bookingActionForm.startTime !== bookingModal.startTime
      ) {
        payload.sessionDate = bookingActionForm.sessionDate;
        payload.startTime = bookingActionForm.startTime;
      }
      await trainingService.updateTrainerBooking(bookingModal._id, payload);
      showToast({ title: 'Session Updated Cleanly', variant: 'success' });
      setBookingModal(null);
      await Promise.all([bookingsQuery.reload(), overviewQuery.reload()]);
    } catch (err) {
      showToast({ title: 'Update Failed', message: err.response?.data?.message || 'Unable to update session.', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleMarkAttendance = async (e) => {
    e.preventDefault();
    if (!attForm.bookingId) return;
    setSaving(true);
    try {
      await trainingService.markTrainerAttendance(attForm);
      showToast({ title: 'Attendance Recorded', variant: 'success' });
      setAttForm({ bookingId: '', status: 'Present', notes: '' });
      await Promise.all([attendanceQuery.reload(), bookingsQuery.reload(), overviewQuery.reload()]);
    } catch (err) {
      showToast({ title: 'Attendance Error', message: err.response?.data?.message || 'Already marked or invalid.', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveWorkout = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingWorkoutId) {
        await trainingService.updateTrainerWorkout(editingWorkoutId, workoutForm);
        showToast({ title: 'Workout Plan Updated', variant: 'success' });
      } else {
        await trainingService.createTrainerWorkout(workoutForm);
        showToast({ title: 'Workout Plan Assigned', variant: 'success' });
      }
      setWorkoutOpen(false);
      setEditingWorkoutId(null);
      await workoutsQuery.reload();
    } catch (err) {
      showToast({ title: 'Save Failed', message: err.response?.data?.message || 'Unable to save workout plan.', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleCreateProgress = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await trainingService.createTrainerProgress({
        userId: progressForm.userId,
        consistencyScore: Number(progressForm.consistencyScore),
        goalProgressPercent: Number(progressForm.goalProgressPercent),
        strengthMilestones: progressForm.strengthMilestonesText.split('\n').map((x) => x.trim()).filter(Boolean),
        exercisePerformance: progressForm.exerciseName
          ? [{ exercise: progressForm.exerciseName, metric: 'Performance', value: progressForm.exerciseValue }]
          : [],
        observations: progressForm.observations.trim(),
        notes: progressForm.notes.trim(),
        optionalMetrics: progressForm.consentedMetrics
          ? {
              consented: true,
              weightKg: progressForm.weightKg ? Number(progressForm.weightKg) : null,
              bodyFatPercent: progressForm.bodyFatPercent ? Number(progressForm.bodyFatPercent) : null,
            }
          : { consented: false },
      });
      showToast({ title: 'Client Progress Saved', variant: 'success' });
      setProgressOpen(false);
      await progressQuery.reload();
    } catch (err) {
      showToast({ title: 'Save Failed', message: err.response?.data?.message || 'Unable to save progress.', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const recordedBookingIds = new Set(attendanceList.map((a) => String(a.bookingId?._id || a.bookingId)));
  const unmarkedBookings = bookings.filter((b) => !recordedBookingIds.has(String(b._id)) && b.status !== 'Rejected');

  return (
    <TrainerDashboardLayout>
      <SeoHead title="Trainer Dashboard" description="Aura Gym Coach Portal" path="/trainer/dashboard" noIndex />

      <div className="space-y-6">
        <PageHeader
          eyebrow="Coach Workspace"
          title={overviewQuery.data?.trainer?.name ? `${overviewQuery.data.trainer.name} — Portal` : 'Trainer Dashboard'}
          subtitle="Manage your assigned clients, live IST session bookings, workout plans, attendance, and client progress."
        />

        {overviewQuery.error ? (
          <ErrorState title="Trainer Profile Not Linked" message={overviewQuery.error} onRetry={overviewQuery.reload} />
        ) : overviewQuery.loading && section === 'overview' ? (
          <Skeleton className="h-64 w-full" variant="card" />
        ) : (
          <>
            {/* OVERVIEW SECTION */}
            {section === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard label="Assigned Clients" value={metrics.totalAssignedClients ?? 0} subtext={`${metrics.activeClients ?? 0} active`} icon={<Users className="h-4 w-4" />} />
                  <StatCard label="Today's Sessions" value={metrics.todaysSessions ?? 0} subtext="Asia/Kolkata schedule" highlight icon={<CalendarCheck className="h-4 w-4" />} />
                  <StatCard label="Upcoming Sessions" value={metrics.upcomingSessions ?? 0} subtext={`${metrics.pendingBookingRequests ?? 0} pending request(s)`} icon={<Calendar className="h-4 w-4" />} />
                  <StatCard label="Completed Sessions" value={metrics.completedSessions ?? 0} subtext={`${metrics.monthlySessionCount ?? 0} this month · ${metrics.cancelledSessions ?? 0} cancelled`} icon={<TrendingUp className="h-4 w-4" />} />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card padding="lg" className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-headline-sm text-text-primary">Today&apos;s Agenda (IST)</h2>
                      <Link to="/trainer/dashboard/bookings" className="text-caption text-accent">View Calendar →</Link>
                    </div>
                    {(overviewQuery.data?.todaysAgenda || []).length === 0 ? (
                      <p className="text-caption text-text-muted">No sessions booked for today.</p>
                    ) : (
                      <div className="divide-y divide-border-divider">
                        {overviewQuery.data.todaysAgenda.map((b) => (
                          <div key={b._id} className="py-3 flex items-center justify-between gap-2">
                            <div>
                              <p className="font-semibold text-text-primary">{b.userId?.name || b.guestInfo?.name}</p>
                              <p className="text-caption text-text-muted">{b.programId?.name} · {b.startTime}–{b.endTime} IST</p>
                            </div>
                            <Button size="sm" variant="secondary" onClick={() => openBookingEditor(b)}>
                              Manage
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>

                  <Card padding="lg" className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-headline-sm text-text-primary">Upcoming Sessions</h2>
                      <Link to="/trainer/dashboard/sessions" className="text-caption text-accent">Session Controls →</Link>
                    </div>
                    {(overviewQuery.data?.upcomingAgenda || []).length === 0 ? (
                      <p className="text-caption text-text-muted">No upcoming sessions scheduled yet.</p>
                    ) : (
                      <div className="divide-y divide-border-divider">
                        {overviewQuery.data.upcomingAgenda.map((b) => (
                          <div key={b._id} className="py-3 flex items-center justify-between gap-2">
                            <div>
                              <p className="font-semibold text-text-primary">{b.userId?.name || b.guestInfo?.name}</p>
                              <p className="text-caption text-text-muted">{b.sessionDate} · {b.startTime} IST</p>
                            </div>
                            <Badge variant="info">{b.status}</Badge>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                </div>
              </div>
            )}

            {/* MY PROFILE */}
            {section === 'profile' && (
              <Card padding="lg">
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <h2 className="font-display text-headline-sm text-text-primary">Coach Public Bio & Approach</h2>
                  <FormField label="Short Introduction" id="tp-intro">
                    <Input id="tp-intro" value={profileForm.shortIntro} onChange={(e) => setProfileForm((p) => ({ ...p, shortIntro: e.target.value }))} />
                  </FormField>
                  <FormField label="Detailed Biography" id="tp-bio">
                    <Textarea id="tp-bio" rows={4} value={profileForm.bio} onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))} />
                  </FormField>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField label="Training Philosophy" id="tp-phil">
                      <Textarea id="tp-phil" rows={3} value={profileForm.philosophy} onChange={(e) => setProfileForm((p) => ({ ...p, philosophy: e.target.value }))} />
                    </FormField>
                    <FormField label="Coaching Approach" id="tp-app">
                      <Textarea id="tp-app" rows={3} value={profileForm.coachingApproach} onChange={(e) => setProfileForm((p) => ({ ...p, coachingApproach: e.target.value }))} />
                    </FormField>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <FormField label="Availability Summary" id="tp-avail">
                      <Input id="tp-avail" value={profileForm.availability} onChange={(e) => setProfileForm((p) => ({ ...p, availability: e.target.value }))} />
                    </FormField>
                    <FormField label="Languages (comma-separated)" id="tp-lang">
                      <Input id="tp-lang" value={profileForm.languagesText} onChange={(e) => setProfileForm((p) => ({ ...p, languagesText: e.target.value }))} />
                    </FormField>
                    <FormField label="Skills (comma-separated)" id="tp-skills">
                      <Input id="tp-skills" value={profileForm.skillsText} onChange={(e) => setProfileForm((p) => ({ ...p, skillsText: e.target.value }))} />
                    </FormField>
                  </div>
                  <FormField label="Intro Video URL (Optional)" id="tp-vid">
                    <Input id="tp-vid" value={profileForm.introVideoUrl} onChange={(e) => setProfileForm((p) => ({ ...p, introVideoUrl: e.target.value }))} />
                  </FormField>
                  <div className="flex justify-end">
                    <Button type="submit" variant="primary" loading={saving} leftIcon={<Save className="h-4 w-4" />}>
                      Save Profile Changes
                    </Button>
                  </div>
                </form>
              </Card>
            )}

            {/* MY CLIENTS */}
            {section === 'clients' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {clients.length === 0 ? (
                  <Card padding="lg" className="col-span-full text-center text-text-muted">
                    No clients are currently assigned to your coaching roster.
                  </Card>
                ) : (
                  clients.map((c) => (
                    <Card key={c.clientKey} padding="lg" className="space-y-4">
                      <div className="flex items-center gap-3">
                        <Avatar src={c.profileImage} name={c.name} size="md" />
                        <div className="min-w-0">
                          <p className="font-semibold text-text-primary truncate">{c.name}</p>
                          <p className="text-caption text-text-muted truncate">{c.email}</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-center rounded-lg bg-surface-secondary p-2.5 text-caption">
                        <div>
                          <p className="font-bold text-text-primary">{c.enrollments.length}</p>
                          <p className="text-text-muted">Programs</p>
                        </div>
                        <div>
                          <p className="font-bold text-text-primary">{c.bookings.length}</p>
                          <p className="text-text-muted">Sessions</p>
                        </div>
                        <div>
                          <p className="font-bold text-text-primary">{c.workoutPlans.length}</p>
                          <p className="text-text-muted">Workouts</p>
                        </div>
                      </div>
                      <Button size="sm" variant="secondary" fullWidth onClick={() => setSelectedClient(c)}>
                        Inspect Client Dossier
                      </Button>
                    </Card>
                  ))
                )}
              </div>
            )}

            {/* ASSIGNED PROGRAMS */}
            {section === 'programs' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {programs.length === 0 ? (
                  <Card padding="lg" className="col-span-full text-center text-text-muted">
                    No training programs assigned yet.
                  </Card>
                ) : (
                  programs.map((p) => (
                    <Card key={p._id} padding="lg" className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Badge variant="accent">{p.category}</Badge>
                        <Badge variant="neutral">{p.fitnessLevel}</Badge>
                      </div>
                      <h3 className="font-display text-headline-sm text-text-primary">{p.name}</h3>
                      <p className="text-caption text-text-secondary">{p.shortDescription}</p>
                      <p className="text-caption text-text-muted tabular-nums">
                        {p.durationWeeks} weeks • {p.sessionsPerWeek}x/wk • {p.sessionDurationMinutes}m · {(p.availableModes || []).join(', ')}
                      </p>
                    </Card>
                  ))
                )}
              </div>
            )}

            {/* MY SCHEDULE / AVAILABILITY */}
            {(section === 'schedule' || section === 'settings') && !schedForm && (
              <Card padding="lg">
                <Skeleton className="h-64 w-full" variant="card" />
              </Card>
            )}
            {(section === 'schedule' || section === 'settings') && schedForm && (
              <form onSubmit={handleSaveSchedule} className="space-y-6">
                <Card padding="lg" className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-display text-headline-sm text-text-primary">Weekly Working Hours & Holidays (IST)</h2>
                    <Checkbox
                      label="Accepting New Session Bookings"
                      checked={schedForm.isAcceptingBookings !== false}
                      onChange={(e) => setSchedForm((s) => ({ ...s, isAcceptingBookings: e.target.checked }))}
                    />
                  </div>

                  <div className="w-full sm:w-56">
                    <FormField label="Default Slot Duration (mins)" id="slot-dur">
                      <Input
                        id="slot-dur"
                        type="number"
                        min={15}
                        max={180}
                        value={schedForm.slotDurationMinutes ?? 60}
                        onChange={(e) => setSchedForm((s) => ({ ...s, slotDurationMinutes: e.target.value }))}
                      />
                    </FormField>
                  </div>

                  <div className="space-y-2">
                    {(schedForm.weeklySchedule || []).map((day, idx) => (
                      <div key={day.dayOfWeek} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-center rounded-lg border border-border-subtle bg-surface-secondary p-3 text-caption">
                        <Checkbox
                          label={DAY_NAMES[day.dayOfWeek]}
                          checked={day.isWorking}
                          onChange={(e) =>
                            setSchedForm((s) => ({
                              ...s,
                              weeklySchedule: s.weeklySchedule.map((d, i) => (i === idx ? { ...d, isWorking: e.target.checked } : d)),
                            }))
                          }
                        />
                        <Input
                          type="time"
                          disabled={!day.isWorking}
                          value={day.startTime}
                          onChange={(e) =>
                            setSchedForm((s) => ({
                              ...s,
                              weeklySchedule: s.weeklySchedule.map((d, i) => (i === idx ? { ...d, startTime: e.target.value } : d)),
                            }))
                          }
                        />
                        <Input
                          type="time"
                          disabled={!day.isWorking}
                          value={day.endTime}
                          onChange={(e) =>
                            setSchedForm((s) => ({
                              ...s,
                              weeklySchedule: s.weeklySchedule.map((d, i) => (i === idx ? { ...d, endTime: e.target.value } : d)),
                            }))
                          }
                        />
                        <Input
                          type="time"
                          placeholder="Break Start"
                          disabled={!day.isWorking}
                          value={day.breakStart || ''}
                          onChange={(e) =>
                            setSchedForm((s) => ({
                              ...s,
                              weeklySchedule: s.weeklySchedule.map((d, i) => (i === idx ? { ...d, breakStart: e.target.value } : d)),
                            }))
                          }
                        />
                        <Input
                          type="time"
                          placeholder="Break End"
                          disabled={!day.isWorking}
                          value={day.breakEnd || ''}
                          onChange={(e) =>
                            setSchedForm((s) => ({
                              ...s,
                              weeklySchedule: s.weeklySchedule.map((d, i) => (i === idx ? { ...d, breakEnd: e.target.value } : d)),
                            }))
                          }
                        />
                        <span className="text-text-muted text-right hidden lg:inline">Start / End / Break</span>
                      </div>
                    ))}
                  </div>

                  {/* Holidays / Leave */}
                  <div className="pt-4 border-t border-border-divider space-y-3">
                    <p className="text-label-md text-text-primary">Unavailable Dates / Leave</p>
                    <div className="flex flex-wrap gap-2 items-end">
                      <Input type="date" className="w-44" value={newHolidayDate} onChange={(e) => setNewHolidayDate(e.target.value)} />
                      <Input className="w-56" placeholder="Reason" value={newHolidayReason} onChange={(e) => setNewHolidayReason(e.target.value)} />
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          if (!newHolidayDate) return;
                          setSchedForm((s) => ({
                            ...s,
                            unavailableDates: [...(s.unavailableDates || []), { date: newHolidayDate, reason: newHolidayReason || 'Leave' }],
                          }));
                          setNewHolidayDate('');
                        }}
                      >
                        Add Day Off
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(schedForm.unavailableDates || []).map((u, idx) => (
                        <Badge key={`${u.date}-${idx}`} variant="warning" className="inline-flex items-center gap-1.5">
                          <span>{u.date} ({u.reason})</span>
                          <button
                            type="button"
                            onClick={() =>
                              setSchedForm((s) => ({
                                ...s,
                                unavailableDates: s.unavailableDates.filter((_, i) => i !== idx),
                              }))
                            }
                          >
                            ×
                          </button>
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button type="submit" variant="primary" loading={saving} leftIcon={<Save className="h-4 w-4" />}>
                      Save Trainer Availability
                    </Button>
                  </div>
                </Card>
              </form>
            )}

            {/* BOOKINGS & SESSION MANAGEMENT */}
            {(section === 'bookings' || section === 'sessions') && (
              <BookingCalendar
                bookings={bookings}
                showTrainer={false}
                showClient
                renderActions={(b) => (
                  <>
                    {b.status === 'Pending' && (
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() =>
                          trainingService
                            .updateTrainerBooking(b._id, { status: 'Confirmed' })
                            .then(() => {
                              showToast({ title: 'Booking Confirmed', variant: 'success' });
                              bookingsQuery.reload();
                            })
                        }
                      >
                        Confirm
                      </Button>
                    )}
                    {['Confirmed', 'Assigned', 'Rescheduled'].includes(b.status) && (
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() =>
                          trainingService
                            .updateTrainerBooking(b._id, { status: 'Completed' })
                            .then(() => {
                              showToast({ title: 'Session Completed', variant: 'success' });
                              bookingsQuery.reload();
                            })
                        }
                      >
                        Mark Completed
                      </Button>
                    )}
                    <Button size="sm" variant="secondary" onClick={() => openBookingEditor(b)}>
                      Notes / Reschedule
                    </Button>
                  </>
                )}
              />
            )}

            {/* WORKOUT PLANS */}
            {section === 'workouts' && (
              <div className="space-y-4">
                <div className="flex justify-end">
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                    onClick={() => {
                      setEditingWorkoutId(null);
                      setWorkoutForm((w) => ({ ...w, userId: clients[0]?.clientId || '' }));
                      setWorkoutOpen(true);
                    }}
                  >
                    Create Workout Plan
                  </Button>
                </div>

                {workoutPlans.length === 0 ? (
                  <Card padding="lg" className="text-center text-text-muted">No workout plans assigned yet.</Card>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {workoutPlans.map((wp) => (
                      <Card key={wp._id} padding="lg" className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-headline-sm text-text-primary">{wp.title}</h3>
                          <Badge variant={wp.status === 'Active' ? 'success' : 'neutral'}>{wp.status}</Badge>
                        </div>
                        <p className="text-caption text-accent">Client: {wp.userId?.name || 'Member'}</p>
                        {wp.goal && <p className="text-caption text-text-secondary">Goal: {wp.goal}</p>}
                        <div className="space-y-2 pt-2 border-t border-border-divider">
                          {(wp.weeklyDays || []).map((day, dIdx) => (
                            <div key={dIdx} className="rounded bg-surface-secondary p-2.5 text-caption">
                              <p className="font-semibold text-text-primary">{day.dayLabel} — {day.focus}</p>
                              <ul className="mt-1 space-y-1 text-text-secondary">
                                {(day.exercises || []).map((ex, eIdx) => (
                                  <li key={eIdx}>
                                    • {ex.name}: {ex.sets} x {ex.reps} ({ex.restSeconds}s rest)
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                          {wp.status === 'Active' && (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() =>
                                trainingService.updateTrainerWorkout(wp._id, { status: 'Completed' }).then(() => {
                                  showToast({ title: 'Plan Marked Completed', variant: 'success' });
                                  workoutsQuery.reload();
                                })
                              }
                            >
                              Mark Completed
                            </Button>
                          )}
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* CLIENT PROGRESS */}
            {section === 'progress' && (
              <div className="space-y-4">
                <div className="flex justify-end">
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                    onClick={() => {
                      setProgressForm((p) => ({ ...p, userId: clients[0]?.clientId || '' }));
                      setProgressOpen(true);
                    }}
                  >
                    Log Client Progress
                  </Button>
                </div>

                {progressList.length === 0 ? (
                  <Card padding="lg" className="text-center text-text-muted">No client progress updates logged yet.</Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {progressList.map((pr) => (
                      <Card key={pr._id} padding="lg" className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <p className="font-semibold text-text-primary">{pr.userId?.name || 'Client'}</p>
                          <span className="text-caption text-text-muted tabular-nums">{formatDateIST(pr.progressDate)}</span>
                        </div>
                        <div className="flex gap-2">
                          {typeof pr.consistencyScore === 'number' && <Badge variant="info">Consistency {pr.consistencyScore}%</Badge>}
                          {typeof pr.goalProgressPercent === 'number' && <Badge variant="success">Goal {pr.goalProgressPercent}%</Badge>}
                        </div>
                        {pr.observations && <p className="text-caption text-text-secondary">{pr.observations}</p>}
                        {Array.isArray(pr.strengthMilestones) && pr.strengthMilestones.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {pr.strengthMilestones.map((m, idx) => (
                              <Badge key={idx} variant="neutral">{m}</Badge>
                            ))}
                          </div>
                        )}
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ATTENDANCE */}
            {section === 'attendance' && (
              <div className="space-y-6">
                <Card padding="lg" className="space-y-4">
                  <h2 className="font-display text-headline-sm text-text-primary">Mark Session Attendance</h2>
                  <form onSubmit={handleMarkAttendance} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                    <FormField label="Select Session Booking" id="att-booking" required>
                      <Select
                        id="att-booking"
                        value={attForm.bookingId}
                        placeholder="Choose unrecorded booking..."
                        options={unmarkedBookings.map((b) => ({
                          value: b._id,
                          label: `${b.sessionDate} ${b.startTime} — ${b.userId?.name || b.guestInfo?.name}`,
                        }))}
                        onChange={(e) => setAttForm((p) => ({ ...p, bookingId: e.target.value }))}
                        required
                      />
                    </FormField>
                    <FormField label="Attendance Status" id="att-status">
                      <Select
                        id="att-status"
                        value={attForm.status}
                        options={[
                          { value: 'Present', label: 'Present' },
                          { value: 'Absent', label: 'Absent' },
                          { value: 'Late', label: 'Late' },
                          { value: 'Excused', label: 'Excused' },
                          { value: 'Cancelled', label: 'Cancelled' },
                        ]}
                        onChange={(e) => setAttForm((p) => ({ ...p, status: e.target.value }))}
                      />
                    </FormField>
                    <FormField label="Notes" id="att-notes">
                      <Input id="att-notes" value={attForm.notes} onChange={(e) => setAttForm((p) => ({ ...p, notes: e.target.value }))} />
                    </FormField>
                    <Button type="submit" variant="primary" loading={saving} disabled={!attForm.bookingId}>
                      Record Attendance
                    </Button>
                  </form>
                </Card>

                <Card padding="lg" className="space-y-3">
                  <h3 className="font-display text-headline-sm text-text-primary">Attendance History</h3>
                  {attendanceList.length === 0 ? (
                    <p className="text-caption text-text-muted">No attendance logs yet.</p>
                  ) : (
                    <div className="divide-y divide-border-divider">
                      {attendanceList.map((a) => (
                        <div key={a._id} className="py-3 flex items-center justify-between gap-3 text-caption">
                          <div>
                            <p className="font-semibold text-text-primary">{a.userId?.name || 'Client'} · {a.bookingId?.bookingCode}</p>
                            <p className="text-text-muted">{a.sessionDate} · {a.notes || 'Recorded cleanly'}</p>
                          </div>
                          <Badge variant={a.status === 'Present' ? 'success' : a.status === 'Absent' ? 'danger' : 'warning'}>
                            {a.status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            )}

            {/* NOTIFICATIONS */}
            {section === 'notifications' && (
              <Card padding="lg" className="space-y-3">
                <h2 className="font-display text-headline-sm text-text-primary">Trainer Notification Center</h2>
                {notifications.length === 0 ? (
                  <p className="text-caption text-text-muted">No notifications yet.</p>
                ) : (
                  <div className="divide-y divide-border-divider">
                    {notifications.map((n) => (
                      <div key={n._id} className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-text-primary">{n.title}</p>
                          <p className="text-caption text-text-secondary">{n.message}</p>
                          <p className="text-caption text-text-muted mt-0.5">{formatDateTimeIST(n.createdAt)}</p>
                        </div>
                        {!n.isRead && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => trainingService.markTrainerNotificationRead(n._id).then(() => notificationsQuery.reload())}
                          >
                            Mark Read
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            )}
          </>
        )}
      </div>

      {/* Client Dossier Modal */}
      <Modal
        isOpen={Boolean(selectedClient)}
        onClose={() => setSelectedClient(null)}
        title={`Client Dossier — ${selectedClient?.name || ''}`}
        subtitle={selectedClient?.email || ''}
        size="lg"
      >
        {selectedClient && (
          <div className="space-y-4 text-caption">
            {selectedClient.enrollments.map((en) => (
              <div key={en._id} className="rounded-lg border border-border-subtle bg-surface-secondary p-3.5 space-y-1">
                <div className="flex justify-between font-semibold text-text-primary">
                  <span>{en.programId?.name} ({en.trainingType})</span>
                  <Badge variant="info">{en.status}</Badge>
                </div>
                <p className="text-text-secondary">Goal: {en.fitnessGoal || 'General Fitness'} • Exp: {en.previousExperience || '—'}</p>
                {en.totalSessions > 0 && (
                  <p className="text-accent font-semibold">Credits: {en.remainingSessions} / {en.totalSessions} remaining</p>
                )}
                {en.healthConsentAccepted && en.optionalHealthNote && (
                  <Alert variant="warning" title="Consented Joint/Modification Note" message={en.optionalHealthNote} />
                )}
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Booking Manage / Reschedule Modal */}
      <Modal isOpen={Boolean(bookingModal)} onClose={() => setBookingModal(null)} title={`Session ${bookingModal?.bookingCode || ''}`}>
        <form onSubmit={handleUpdateBooking} className="space-y-4">
          <FormField label="Status" id="bk-st">
            <Select
              id="bk-st"
              value={bookingActionForm.status}
              options={[
                { value: 'Confirmed', label: 'Confirmed' },
                { value: 'Completed', label: 'Completed' },
                { value: 'Rescheduled', label: 'Rescheduled' },
                { value: 'Cancelled', label: 'Cancelled' },
              ]}
              onChange={(e) => setBookingActionForm((p) => ({ ...p, status: e.target.value }))}
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Session Date (IST)" id="bk-dt">
              <Input type="date" id="bk-dt" value={bookingActionForm.sessionDate} onChange={(e) => setBookingActionForm((p) => ({ ...p, sessionDate: e.target.value }))} />
            </FormField>
            <FormField label="Start Time (HH:MM IST)" id="bk-tm">
              <Input type="time" id="bk-tm" value={bookingActionForm.startTime} onChange={(e) => setBookingActionForm((p) => ({ ...p, startTime: e.target.value }))} />
            </FormField>
          </div>
          <FormField label="Session / Coaching Notes" id="bk-notes">
            <Textarea id="bk-notes" rows={3} value={bookingActionForm.trainerNotes} onChange={(e) => setBookingActionForm((p) => ({ ...p, trainerNotes: e.target.value }))} />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setBookingModal(null)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Update Session</Button>
          </div>
        </form>
      </Modal>

      {/* Workout Plan Builder Modal */}
      <Modal isOpen={workoutOpen} onClose={() => setWorkoutOpen(false)} title="Assign Personalized Workout Plan" size="lg">
        <form onSubmit={handleSaveWorkout} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Plan Title" id="wp-title" required>
              <Input id="wp-title" value={workoutForm.title} onChange={(e) => setWorkoutForm((p) => ({ ...p, title: e.target.value }))} required />
            </FormField>
            <FormField label="Assigned Client" id="wp-client" required>
              <Select
                id="wp-client"
                value={workoutForm.userId}
                options={clients.filter((c) => c.clientId).map((c) => ({ value: c.clientId, label: `${c.name} (${c.email})` }))}
                onChange={(e) => setWorkoutForm((p) => ({ ...p, userId: e.target.value }))}
                required
              />
            </FormField>
          </div>
          <FormField label="Plan Goal" id="wp-goal">
            <Input id="wp-goal" value={workoutForm.goal} onChange={(e) => setWorkoutForm((p) => ({ ...p, goal: e.target.value }))} />
          </FormField>
          <div className="rounded-lg border border-border-subtle bg-surface-secondary p-3 space-y-3">
            <p className="text-label-md text-text-primary">Day 1 Exercise Block</p>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <Input
                placeholder="Exercise Name"
                value={workoutForm.weeklyDays[0]?.exercises[0]?.name || ''}
                onChange={(e) =>
                  setWorkoutForm((p) => {
                    const next = [...p.weeklyDays];
                    next[0].exercises[0].name = e.target.value;
                    return { ...p, weeklyDays: next };
                  })
                }
              />
              <Input
                type="number"
                placeholder="Sets"
                value={workoutForm.weeklyDays[0]?.exercises[0]?.sets || 3}
                onChange={(e) =>
                  setWorkoutForm((p) => {
                    const next = [...p.weeklyDays];
                    next[0].exercises[0].sets = Number(e.target.value);
                    return { ...p, weeklyDays: next };
                  })
                }
              />
              <Input
                placeholder="Reps"
                value={workoutForm.weeklyDays[0]?.exercises[0]?.reps || '10'}
                onChange={(e) =>
                  setWorkoutForm((p) => {
                    const next = [...p.weeklyDays];
                    next[0].exercises[0].reps = e.target.value;
                    return { ...p, weeklyDays: next };
                  })
                }
              />
              <Input
                placeholder="Muscle Group"
                value={workoutForm.weeklyDays[0]?.exercises[0]?.muscleGroup || ''}
                onChange={(e) =>
                  setWorkoutForm((p) => {
                    const next = [...p.weeklyDays];
                    next[0].exercises[0].muscleGroup = e.target.value;
                    return { ...p, weeklyDays: next };
                  })
                }
              />
            </div>
          </div>
          <FormField label="Trainer Instructions / Notes" id="wp-notes">
            <Textarea id="wp-notes" rows={2} value={workoutForm.notes} onChange={(e) => setWorkoutForm((p) => ({ ...p, notes: e.target.value }))} />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setWorkoutOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Assign Workout Plan</Button>
          </div>
        </form>
      </Modal>

      {/* Progress Modal */}
      <Modal isOpen={progressOpen} onClose={() => setProgressOpen(false)} title="Record Client Progress">
        <form onSubmit={handleCreateProgress} className="space-y-4">
          <FormField label="Client" id="pr-client" required>
            <Select
              id="pr-client"
              value={progressForm.userId}
              options={clients.filter((c) => c.clientId).map((c) => ({ value: c.clientId, label: `${c.name} (${c.email})` }))}
              onChange={(e) => setProgressForm((p) => ({ ...p, userId: e.target.value }))}
              required
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Consistency Score (0-100)" id="pr-cons">
              <Input type="number" min={0} max={100} id="pr-cons" value={progressForm.consistencyScore} onChange={(e) => setProgressForm((p) => ({ ...p, consistencyScore: e.target.value }))} />
            </FormField>
            <FormField label="Goal Completion % (0-100)" id="pr-goal">
              <Input type="number" min={0} max={100} id="pr-goal" value={progressForm.goalProgressPercent} onChange={(e) => setProgressForm((p) => ({ ...p, goalProgressPercent: e.target.value }))} />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Benchmark Lift / Exercise" id="pr-ex">
              <Input id="pr-ex" value={progressForm.exerciseName} onChange={(e) => setProgressForm((p) => ({ ...p, exerciseName: e.target.value }))} />
            </FormField>
            <FormField label="Recorded Result" id="pr-val">
              <Input id="pr-val" value={progressForm.exerciseValue} onChange={(e) => setProgressForm((p) => ({ ...p, exerciseValue: e.target.value }))} />
            </FormField>
          </div>
          <FormField label="Strength Milestones (one per line)" id="pr-mile">
            <Textarea id="pr-mile" rows={2} value={progressForm.strengthMilestonesText} onChange={(e) => setProgressForm((p) => ({ ...p, strengthMilestonesText: e.target.value }))} />
          </FormField>
          <FormField label="Trainer Feedback & Observations" id="pr-obs">
            <Textarea id="pr-obs" rows={2} value={progressForm.observations} onChange={(e) => setProgressForm((p) => ({ ...p, observations: e.target.value }))} />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setProgressOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Save Progress</Button>
          </div>
        </form>
      </Modal>
    </TrainerDashboardLayout>
  );
}
