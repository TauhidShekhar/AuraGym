import { Suspense, lazy, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import HomePage from '../pages/public/HomePage';
import MemberRoute from './MemberRoute';
import AdminRoute from './AdminRoute';
import GuestRoute from './GuestRoute';
import TrainerRoute from './TrainerRoute';
import Spinner from '../components/common/Spinner';

const AboutPage = lazy(() => import('../pages/public/AboutPage'));
const ServicesPage = lazy(() => import('../pages/public/ServicesPage'));
const PlansPage = lazy(() => import('../pages/public/PlansPage'));
const TrainersPage = lazy(() => import('../pages/public/TrainersPage'));
const TrainerProfilePage = lazy(() => import('../pages/public/TrainerProfilePage'));
const TrainingProgramsPage = lazy(() => import('../pages/public/TrainingProgramsPage'));
const GalleryPage = lazy(() => import('../pages/public/GalleryPage'));
const ContactPage = lazy(() => import('../pages/public/ContactPage'));
const FaqPage = lazy(() => import('../pages/public/FaqPage'));
const NotFoundPage = lazy(() => import('../pages/public/NotFoundPage'));
const DesignSystemPreview = lazy(() => import('../pages/public/DesignSystemPreview'));

const LoginPage = lazy(() => import('../pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('../pages/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('../pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('../pages/auth/ResetPasswordPage'));
const VerifyEmailPage = lazy(() => import('../pages/auth/VerifyEmailPage'));

const MemberDashboardPage = lazy(() => import('../pages/user/MemberDashboardPage'));
const MyMembershipPage = lazy(() => import('../pages/user/MyMembershipPage'));
const MemberPersonalTrainingPage = lazy(() => import('../pages/user/MemberPersonalTrainingPage'));
const MembershipHistoryPage = lazy(() => import('../pages/user/MembershipHistoryPage'));
const PaymentHistoryPage = lazy(() => import('../pages/user/PaymentHistoryPage'));
const MemberProfilePage = lazy(() => import('../pages/user/MemberProfilePage'));
const AccountSettingsPage = lazy(() => import('../pages/user/AccountSettingsPage'));
const CheckoutPage = lazy(() => import('../pages/user/CheckoutPage'));
const PaymentSuccessPage = lazy(() => import('../pages/user/PaymentSuccessPage'));
const PaymentFailedPage = lazy(() => import('../pages/user/PaymentFailedPage'));

const TrainerDashboardPage = lazy(() => import('../pages/trainer/TrainerDashboardPage'));

const AdminOverviewPage = lazy(() => import('../pages/admin/AdminOverviewPage'));
const AdminMembersPage = lazy(() => import('../pages/admin/AdminMembersPage'));
const AdminMemberDetailsPage = lazy(() => import('../pages/admin/AdminMemberDetailsPage'));
const AdminMembershipsPage = lazy(() => import('../pages/admin/AdminMembershipsPage'));
const AdminPlansPage = lazy(() => import('../pages/admin/AdminPlansPage'));
const AdminPaymentsPage = lazy(() => import('../pages/admin/AdminPaymentsPage'));
const AdminTrainersPage = lazy(() => import('../pages/admin/AdminTrainersPage'));
const AdminGalleryPage = lazy(() => import('../pages/admin/AdminGalleryPage'));
const AdminMessagesPage = lazy(() => import('../pages/admin/AdminMessagesPage'));
const AdminContentPage = lazy(() => import('../pages/admin/AdminContentPage'));
const AdminAuditLogsPage = lazy(() => import('../pages/admin/AdminAuditLogsPage'));
const AdminSettingsPage = lazy(() => import('../pages/admin/AdminSettingsPage'));
const AdminEmailPage = lazy(() => import('../pages/admin/AdminEmailPage'));
const AdminReportsPage = lazy(() => import('../pages/admin/AdminReportsPage'));
const AdminStaffPage = lazy(() => import('../pages/admin/AdminStaffPage'));

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) return;
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

function RouteFallback() {
  return (
    <div className="min-h-screen bg-canvas flex flex-col items-center justify-center gap-3 px-4">
      <Spinner size="lg" />
      <p className="text-label-sm uppercase tracking-[0.2em] text-text-muted">Loading Aura Gym...</p>
    </div>
  );
}

export default function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          {/* Public Pages */}
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/plans" element={<PlansPage />} />
          <Route path="/trainers" element={<TrainersPage />} />
          <Route path="/trainers/:slug" element={<TrainerProfilePage />} />
          <Route path="/training-programs" element={<TrainingProgramsPage />} />
          <Route path="/gallery" element={<GalleryPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/faq" element={<FaqPage />} />

          {/* Guest-only Auth Pages */}
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
          </Route>

          {/* Email Verification */}
          <Route path="/verify-email/:token" element={<VerifyEmailPage />} />

          {/* Protected Member Portal */}
          <Route element={<MemberRoute />}>
            <Route path="/dashboard" element={<MemberDashboardPage />} />
            <Route path="/dashboard/membership" element={<MyMembershipPage />} />
            <Route path="/dashboard/personal-training" element={<MemberPersonalTrainingPage />} />
            <Route path="/dashboard/history" element={<MembershipHistoryPage />} />
            <Route path="/dashboard/payments" element={<PaymentHistoryPage />} />
            <Route path="/dashboard/profile" element={<MemberProfilePage />} />
            <Route path="/dashboard/security" element={<AccountSettingsPage />} />
            <Route path="/checkout/:planSlug" element={<CheckoutPage />} />
            <Route path="/payment/success" element={<PaymentSuccessPage />} />
            <Route path="/payment/failed" element={<PaymentFailedPage />} />
          </Route>

          {/* Protected Trainer Portal */}
          <Route element={<TrainerRoute />}>
            <Route path="/trainer/dashboard" element={<TrainerDashboardPage />} />
            <Route path="/trainer/dashboard/:section" element={<TrainerDashboardPage />} />
          </Route>

          {/* Protected Admin Portal */}
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminOverviewPage />} />
            <Route path="/admin/reports" element={<AdminRoute requiredPermission="reports:view"><AdminReportsPage /></AdminRoute>} />
            <Route path="/admin/members" element={<AdminRoute requiredPermission="members:manage"><AdminMembersPage /></AdminRoute>} />
            <Route path="/admin/members/:id" element={<AdminRoute requiredPermission="members:manage"><AdminMemberDetailsPage /></AdminRoute>} />
            <Route path="/admin/memberships" element={<AdminRoute requiredPermission="memberships:manage"><AdminMembershipsPage /></AdminRoute>} />
            <Route path="/admin/plans" element={<AdminRoute requiredPermission="plans:manage"><AdminPlansPage /></AdminRoute>} />
            <Route path="/admin/payments" element={<AdminRoute requiredPermission="payments:manage"><AdminPaymentsPage /></AdminRoute>} />
            <Route path="/admin/trainers" element={<AdminRoute requiredPermission="trainers:manage"><AdminTrainersPage /></AdminRoute>} />
            <Route path="/admin/gallery" element={<AdminRoute requiredPermission="gallery:manage"><AdminGalleryPage /></AdminRoute>} />
            <Route path="/admin/messages" element={<AdminRoute requiredPermission="messages:manage"><AdminMessagesPage /></AdminRoute>} />
            <Route path="/admin/content" element={<AdminRoute requiredPermission="cms:manage"><AdminContentPage /></AdminRoute>} />
            <Route path="/admin/email-notifications" element={<AdminRoute requiredPermission="email:manage"><AdminEmailPage /></AdminRoute>} />
            <Route path="/admin/staff" element={<AdminRoute requiredPermission="staff:manage"><AdminStaffPage /></AdminRoute>} />
            <Route path="/admin/audit-logs" element={<AdminRoute requiredPermission="audit:view"><AdminAuditLogsPage /></AdminRoute>} />
            <Route path="/admin/settings" element={<AdminRoute requiredPermission="settings:manage"><AdminSettingsPage /></AdminRoute>} />
          </Route>

          {import.meta.env.DEV && <Route path="/design-system" element={<DesignSystemPreview />} />}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </>
  );
}
