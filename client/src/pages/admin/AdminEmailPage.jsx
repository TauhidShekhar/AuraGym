import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  FileCode2,
  Lock,
  Mail,
  RefreshCw,
  Save,
  Send,
  Settings,
  XCircle,
} from 'lucide-react';
import AdminDashboardLayout from '../../layouts/AdminDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import PageHeader from '../../components/layout/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Alert from '../../components/common/Alert';
import Skeleton from '../../components/common/Skeleton';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import FilterBar from '../../components/admin/FilterBar';
import Pagination from '../../components/admin/Pagination';
import FormField from '../../components/forms/FormField';
import Input from '../../components/forms/Input';
import Textarea from '../../components/forms/Textarea';
import Checkbox from '../../components/forms/Checkbox';
import { adminService } from '../../services/adminService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useToast } from '../../context/ToastContext';
import { formatDateTimeIST } from '../../utils/formatters';
import { cn } from '../../utils/cn';

const TABS = [
  { id: 'smtp', label: 'SMTP & Test Email', icon: Settings },
  { id: 'toggles', label: 'Recipients & Alerts', icon: Mail },
  { id: 'templates', label: 'Email Templates', icon: FileCode2 },
  { id: 'logs', label: 'Delivery Logs', icon: RefreshCw },
];

const DEFAULT_TEMPLATES = [
  {
    key: 'contact_alert',
    label: 'Admin Inquiry Alert ({{name}}, {{email}}, {{phone}}, {{subject}}, {{message}}, {{formType}})',
    subject: '[Aura Gym Inquiry] {{subject}}',
    textBody: 'New {{formType}} submission from {{name}} ({{email}}, {{phone}}):\n\n{{message}}',
    htmlBody: '',
    isEnabled: true,
  },
  {
    key: 'inquiry_autoreply',
    label: 'Customer Inquiry Auto-Reply ({{name}}, {{subject}}, {{gymName}}, {{formType}})',
    subject: 'We received your inquiry — {{gymName}}',
    textBody: 'Hi {{name}},\n\nThank you for contacting {{gymName}}. Our team received your inquiry ("{{subject}}") and will follow up shortly.',
    htmlBody: '',
    isEnabled: true,
  },
  {
    key: 'payment_receipt',
    label: 'Payment Confirmation Receipt ({{name}}, {{planName}}, {{amount}}, {{orderId}}, {{paymentId}})',
    subject: 'Aura Gym Payment Receipt — {{planName}}',
    textBody: 'Hi {{name}},\n\nYour payment of INR {{amount}} for {{planName}} is confirmed.\nOrder ID: {{orderId}}\nPayment ID: {{paymentId}}',
    htmlBody: '',
    isEnabled: true,
  },
  {
    key: 'membership_activation',
    label: 'Membership Activation ({{name}}, {{membershipId}}, {{planName}}, {{startDate}}, {{endDate}})',
    subject: 'Aura Gym Membership Activated — {{planName}}',
    textBody: 'Hi {{name}},\n\nYour {{planName}} ({{membershipId}}) is active from {{startDate}} to {{endDate}}.',
    htmlBody: '',
    isEnabled: true,
  },
  {
    key: 'payment_failed',
    label: 'Payment Failed Alert ({{name}}, {{planName}}, {{amount}}, {{orderId}}, {{reason}})',
    subject: 'Aura Gym Payment Attempt Incomplete — {{planName}}',
    textBody: 'Hi {{name}},\n\nYour payment attempt of INR {{amount}} for {{planName}} ({{orderId}}) was not completed ({{reason}}).',
    htmlBody: '',
    isEnabled: true,
  },
  {
    key: 'refund_processed',
    label: 'Refund Confirmation ({{name}}, {{planName}}, {{refundAmount}}, {{totalAmount}}, {{refundId}}, {{orderId}}, {{membershipNote}})',
    subject: 'Aura Gym Refund Processed — {{planName}}',
    textBody: 'Hi {{name}},\n\nA refund of INR {{refundAmount}} (original: INR {{totalAmount}}) for {{planName}} has been processed.\n{{membershipNote}}',
    htmlBody: '',
    isEnabled: true,
  },
  {
    key: 'expiry_reminder',
    label: 'Expiry Reminder ({{name}}, {{planName}}, {{endDate}}, {{daysRemaining}})',
    subject: 'Aura Gym Membership Expiring in {{daysRemaining}} Day(s)',
    textBody: 'Hi {{name}},\n\nYour {{planName}} membership expires on {{endDate}} ({{daysRemaining}} day(s) remaining).',
    htmlBody: '',
    isEnabled: true,
  },
  {
    key: 'verification',
    label: 'Email Verification ({{name}}, {{verifyUrl}})',
    subject: 'Verify your Aura Gym email address',
    textBody: 'Hi {{name}},\n\nVerify your Aura Gym account here: {{verifyUrl}}',
    htmlBody: '',
    isEnabled: true,
  },
  {
    key: 'password_reset',
    label: 'Password Reset ({{name}}, {{resetUrl}})',
    subject: 'Aura Gym Password Reset Request',
    textBody: 'Hi {{name}},\n\nReset your password using this single-use link: {{resetUrl}}',
    htmlBody: '',
    isEnabled: true,
  },
];

const LOG_STATUS_FILTERS = [
  { value: '', label: 'All Logs' },
  { value: 'sent', label: 'Sent' },
  { value: 'failed', label: 'Failed' },
];

export default function AdminEmailPage() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('smtp');
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [retryingId, setRetryingId] = useState('');
  const [retryingAll, setRetryingAll] = useState(false);
  const [notice, setNotice] = useState(null);
  const [testEmailTo, setTestEmailTo] = useState('');

  // Delivery logs query state
  const [logSearch, setLogSearch] = useState('');
  const [logStatus, setLogStatus] = useState('');
  const [logPage, setLogPage] = useState(1);

  const settingsQuery = useAsyncData(adminService.getSettings, null);
  const logsQuery = useAsyncData(
    () =>
      adminService.getEmailLogs({
        page: logPage,
        limit: 15,
        status: logStatus || undefined,
        search: logSearch || undefined,
      }),
    null,
    [logPage, logStatus, logSearch, activeTab]
  );

  const [smtpForm, setSmtpForm] = useState({
    enabled: false,
    host: '',
    port: 587,
    secure: false,
    user: '',
    password: '',
    fromName: 'Aura Gym',
    fromEmail: '',
    replyTo: '',
    hasPassword: false,
  });

  const [notifForm, setNotifForm] = useState({
    contactRecipientEmail: '',
    additionalRecipientEmailsText: '',
    sendContactAlerts: true,
    sendInquiryAutoReply: true,
    sendWelcomeEmails: true,
    sendPasswordResetEmails: true,
    sendPaymentConfirmations: true,
    sendPaymentFailedAlerts: true,
    sendRefundAlerts: true,
    sendExpiryReminders: true,
    sendCancellationAlerts: true,
    sendAccountStatusAlerts: true,
    templates: DEFAULT_TEMPLATES,
  });

  useEffect(() => {
    const d = settingsQuery.data;
    if (!d) return;

    const smtp = d.smtpSettings || {};
    setSmtpForm({
      enabled: Boolean(smtp.enabled),
      host: smtp.host || '',
      port: smtp.port || 587,
      secure: Boolean(smtp.secure),
      user: smtp.user || '',
      password: '',
      fromName: smtp.fromName || d.gymName || 'Aura Gym',
      fromEmail: smtp.fromEmail || '',
      replyTo: smtp.replyTo || '',
      hasPassword: Boolean(smtp.hasPassword),
    });

    const ns = d.notificationSettings || {};
    const savedTemplates = Array.isArray(ns.templates) ? ns.templates : [];
    const mergedTemplates = DEFAULT_TEMPLATES.map((def) => {
      const override = savedTemplates.find((t) => t.key === def.key);
      return override
        ? {
            key: def.key,
            label: def.label,
            subject: override.subject || def.subject,
            textBody: override.textBody || def.textBody,
            htmlBody: override.htmlBody || '',
            isEnabled: override.isEnabled !== false,
          }
        : def;
    });

    setNotifForm({
      contactRecipientEmail: ns.contactRecipientEmail || d.email || '',
      additionalRecipientEmailsText: Array.isArray(ns.additionalRecipientEmails)
        ? ns.additionalRecipientEmails.join(', ')
        : '',
      sendContactAlerts: ns.sendContactAlerts !== false,
      sendInquiryAutoReply: ns.sendInquiryAutoReply !== false,
      sendWelcomeEmails: ns.sendWelcomeEmails !== false,
      sendPasswordResetEmails: ns.sendPasswordResetEmails !== false,
      sendPaymentConfirmations: ns.sendPaymentConfirmations !== false,
      sendPaymentFailedAlerts: ns.sendPaymentFailedAlerts !== false,
      sendRefundAlerts: ns.sendRefundAlerts !== false,
      sendExpiryReminders: ns.sendExpiryReminders !== false,
      sendCancellationAlerts: ns.sendCancellationAlerts !== false,
      sendAccountStatusAlerts: ns.sendAccountStatusAlerts !== false,
      templates: mergedTemplates,
    });

    if (!testEmailTo && (ns.contactRecipientEmail || d.email)) {
      setTestEmailTo(ns.contactRecipientEmail || d.email);
    }
  }, [settingsQuery.data]);

  const handleSaveSmtp = async (e) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const smtpPayload = {
        enabled: Boolean(smtpForm.enabled),
        host: smtpForm.host.trim(),
        port: Number(smtpForm.port) || 587,
        secure: Boolean(smtpForm.secure),
        user: smtpForm.user.trim(),
        fromName: smtpForm.fromName.trim(),
        fromEmail: smtpForm.fromEmail.trim(),
        replyTo: smtpForm.replyTo.trim(),
      };
      if (smtpForm.password.trim()) {
        smtpPayload.password = smtpForm.password.trim();
      }
      await adminService.updateSettings({ smtpSettings: smtpPayload });
      setSmtpForm((prev) => ({ ...prev, password: '', hasPassword: prev.hasPassword || Boolean(smtpPayload.password) }));
      showToast('SMTP configuration saved cleanly.', 'success');
      setNotice({ type: 'success', message: 'SMTP settings saved to MongoDB with AES-256-GCM encrypted credentials.' });
      settingsQuery.reload();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to save SMTP settings.';
      showToast(msg, 'error');
      setNotice({ type: 'error', message: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleSendTestEmail = async (e) => {
    e.preventDefault();
    if (!testEmailTo.trim()) {
      showToast('Enter a recipient email address for the test email.', 'error');
      return;
    }
    setTesting(true);
    setNotice(null);
    try {
      const res = await adminService.sendTestEmail(testEmailTo.trim());
      showToast(res.message || 'Test email dispatched!', 'success');
      setNotice({ type: 'success', message: res.message || `Test email sent to ${testEmailTo.trim()}.` });
      logsQuery.reload();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'SMTP test delivery failed.';
      showToast(msg, 'error');
      setNotice({ type: 'error', message: msg });
    } finally {
      setTesting(false);
    }
  };

  const handleSaveNotifications = async (e) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const additionalRecipientEmails = notifForm.additionalRecipientEmailsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        notificationSettings: {
          contactRecipientEmail: notifForm.contactRecipientEmail.trim(),
          additionalRecipientEmails,
          sendContactAlerts: Boolean(notifForm.sendContactAlerts),
          sendInquiryAutoReply: Boolean(notifForm.sendInquiryAutoReply),
          sendWelcomeEmails: Boolean(notifForm.sendWelcomeEmails),
          sendPasswordResetEmails: Boolean(notifForm.sendPasswordResetEmails),
          sendPaymentConfirmations: Boolean(notifForm.sendPaymentConfirmations),
          sendPaymentFailedAlerts: Boolean(notifForm.sendPaymentFailedAlerts),
          sendRefundAlerts: Boolean(notifForm.sendRefundAlerts),
          sendExpiryReminders: Boolean(notifForm.sendExpiryReminders),
          sendCancellationAlerts: Boolean(notifForm.sendCancellationAlerts),
          sendAccountStatusAlerts: Boolean(notifForm.sendAccountStatusAlerts),
          templates: notifForm.templates.map((t) => ({
            key: t.key,
            label: t.label,
            subject: t.subject.trim(),
            textBody: t.textBody,
            htmlBody: t.htmlBody,
            isEnabled: Boolean(t.isEnabled),
          })),
        },
      };
      await adminService.updateSettings(payload);
      showToast('Notification rules and email templates saved.', 'success');
      setNotice({ type: 'success', message: 'Notification preferences and templates updated.' });
      settingsQuery.reload();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Unable to save notification settings.';
      showToast(msg, 'error');
      setNotice({ type: 'error', message: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleRetryLog = async (id) => {
    setRetryingId(id);
    try {
      const res = await adminService.retryEmailLog(id);
      showToast(res.message || 'Email retry processed.', res.data?.delivered ? 'success' : 'error');
      logsQuery.reload();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to retry email log.', 'error');
    } finally {
      setRetryingId('');
    }
  };

  const handleRetryAllFailed = async () => {
    setRetryingAll(true);
    try {
      const res = await adminService.retryAllFailedEmails();
      showToast(res.message || 'Batch email retry executed.', 'success');
      logsQuery.reload();
    } catch (err) {
      showToast(err.response?.data?.message || 'Batch retry failed.', 'error');
    } finally {
      setRetryingAll(false);
    }
  };

  const updateTemplateField = (index, key, value) => {
    setNotifForm((prev) => ({
      ...prev,
      templates: prev.templates.map((item, idx) => (idx === index ? { ...item, [key]: value } : item)),
    }));
  };

  const smtpPublicStatus = settingsQuery.data?.smtpPublicStatus;
  const emailLogs = Array.isArray(logsQuery.data?.logs) ? logsQuery.data.logs : [];
  const logStats = logsQuery.data?.stats || { total: 0, sentCount: 0, failedCount: 0 };
  const logTotalPages = logsQuery.data?.totalPages || 1;

  return (
    <AdminDashboardLayout>
      <SeoHead title="Email & SMTP Center" description="Manage SMTP, templates, alerts, and delivery logs" path="/admin/email-notifications" noIndex />

      <div className="space-y-6">
        <PageHeader
          eyebrow="Messaging Engine"
          title="Email, SMTP & Notifications"
          subtitle="Configure encrypted database SMTP credentials, customize automated transactional email templates, and inspect or retry delivery logs."
          breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Email & SMTP' }]}
        />

        {/* Tab Bar */}
        <div className="flex flex-wrap gap-2 border-b border-border-subtle pb-3">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setNotice(null);
                }}
                className={cn(
                  'inline-flex items-center gap-2 px-4 py-2 rounded-lg text-label-md transition-colors',
                  activeTab === tab.id
                    ? 'bg-accent text-white shadow-sm'
                    : 'bg-surface-card border border-border-subtle text-text-secondary hover:text-text-primary'
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                {tab.id === 'logs' && logStats.failedCount > 0 && (
                  <Badge variant="danger">{logStats.failedCount}</Badge>
                )}
              </button>
            );
          })}
        </div>

        {notice && (
          <Alert
            variant={notice.type === 'error' ? 'error' : 'success'}
            message={notice.message}
            onClose={() => setNotice(null)}
          />
        )}

        {settingsQuery.loading && activeTab !== 'logs' ? (
          <Skeleton className="h-80 w-full" variant="card" />
        ) : settingsQuery.error && activeTab !== 'logs' ? (
          <ErrorState title="Unable to Load Email Settings" message={settingsQuery.error} onRetry={settingsQuery.reload} />
        ) : null}

        {/* TAB 1: SMTP & TEST EMAIL */}
        {activeTab === 'smtp' && !settingsQuery.loading && !settingsQuery.error && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={handleSaveSmtp} className="lg:col-span-8 space-y-6">
              <Card padding="lg" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-headline-sm text-text-primary">SMTP Server Credentials</h2>
                    <p className="text-caption text-text-muted">
                      Database SMTP overrides server .env credentials when enabled. Passwords are AES-256-GCM encrypted before storage.
                    </p>
                  </div>
                  <Badge variant={smtpPublicStatus?.configured ? 'success' : 'warning'}>
                    {smtpPublicStatus?.configured
                      ? `Active (${smtpPublicStatus.source === 'database' ? 'Database SMTP' : 'Env Fallback'})`
                      : 'Not Configured'}
                  </Badge>
                </div>

                <Checkbox
                  label="Enable custom database SMTP configuration"
                  description="When checked, outgoing emails use the host and credentials entered below instead of server environment defaults."
                  checked={smtpForm.enabled}
                  onChange={(e) => setSmtpForm((p) => ({ ...p, enabled: e.target.checked }))}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField label="SMTP Host" id="smtp-host">
                    <Input
                      id="smtp-host"
                      placeholder="smtp.gmail.com"
                      value={smtpForm.host}
                      onChange={(e) => setSmtpForm((p) => ({ ...p, host: e.target.value }))}
                    />
                  </FormField>
                  <FormField label="SMTP Port" id="smtp-port">
                    <Input
                      id="smtp-port"
                      type="number"
                      min="1"
                      max="65535"
                      value={smtpForm.port}
                      onChange={(e) => setSmtpForm((p) => ({ ...p, port: e.target.value }))}
                    />
                  </FormField>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField label="SMTP Username / Login Email" id="smtp-user">
                    <Input
                      id="smtp-user"
                      value={smtpForm.user}
                      onChange={(e) => setSmtpForm((p) => ({ ...p, user: e.target.value }))}
                    />
                  </FormField>
                  <FormField
                    label="SMTP Password / App Password"
                    id="smtp-pass"
                    helperText={
                      smtpForm.hasPassword
                        ? 'An encrypted password is saved. Leave blank to keep it unchanged.'
                        : 'Enter SMTP password or app-specific token.'
                    }
                  >
                    <Input
                      id="smtp-pass"
                      type="password"
                      placeholder={smtpForm.hasPassword ? '•••••••••••• (saved)' : 'Enter SMTP password'}
                      value={smtpForm.password}
                      onChange={(e) => setSmtpForm((p) => ({ ...p, password: e.target.value }))}
                    />
                  </FormField>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField label="Sender Display Name" id="smtp-from-name">
                    <Input
                      id="smtp-from-name"
                      value={smtpForm.fromName}
                      onChange={(e) => setSmtpForm((p) => ({ ...p, fromName: e.target.value }))}
                    />
                  </FormField>
                  <FormField label="From Email Address" id="smtp-from-email">
                    <Input
                      id="smtp-from-email"
                      type="email"
                      value={smtpForm.fromEmail}
                      onChange={(e) => setSmtpForm((p) => ({ ...p, fromEmail: e.target.value }))}
                    />
                  </FormField>
                  <FormField label="Reply-To Email" id="smtp-reply-to">
                    <Input
                      id="smtp-reply-to"
                      type="email"
                      value={smtpForm.replyTo}
                      onChange={(e) => setSmtpForm((p) => ({ ...p, replyTo: e.target.value }))}
                    />
                  </FormField>
                </div>

                <Checkbox
                  label="Use implicit SSL/TLS (port 465)"
                  checked={smtpForm.secure}
                  onChange={(e) => setSmtpForm((p) => ({ ...p, secure: e.target.checked }))}
                />

                <div className="flex justify-end pt-2">
                  <Button type="submit" variant="primary" loading={saving} leftIcon={<Save className="h-4 w-4" />}>
                    Save SMTP Configuration
                  </Button>
                </div>
              </Card>
            </form>

            <div className="lg:col-span-4 space-y-6">
              <Card padding="lg" className="space-y-4">
                <div className="flex items-center gap-2 text-text-primary">
                  <Send className="h-4 w-4 text-accent" />
                  <h2 className="font-display text-headline-sm">Send Test Email</h2>
                </div>
                <p className="text-caption text-text-secondary">
                  Verify live SMTP handshaking and inbox delivery before sending transactional alerts to members.
                </p>
                <form onSubmit={handleSendTestEmail} className="space-y-4">
                  <FormField label="Test Recipient Email" id="test-email-to" required>
                    <Input
                      id="test-email-to"
                      type="email"
                      placeholder="you@auragym.com"
                      value={testEmailTo}
                      onChange={(e) => setTestEmailTo(e.target.value)}
                    />
                  </FormField>
                  <Button
                    type="submit"
                    variant="secondary"
                    fullWidth
                    loading={testing}
                    leftIcon={<Send className="h-4 w-4" />}
                  >
                    Verify & Send Test Email
                  </Button>
                </form>
              </Card>

              <Card padding="md" className="space-y-2 bg-surface-secondary">
                <div className="flex items-center gap-2 text-label-md text-text-primary">
                  <Lock className="h-4 w-4 text-status-success" />
                  <span>Resilience Guarantee</span>
                </div>
                <p className="text-caption text-text-secondary">
                  Every public contact, membership inquiry, and trainer booking form is persisted directly in MongoDB first—even if SMTP is disabled or temporarily unreachable. Failed emails enter the automatic retry queue.
                </p>
              </Card>
            </div>
          </div>
        )}

        {/* TAB 2: ALERT TOGGLES */}
        {activeTab === 'toggles' && !settingsQuery.loading && !settingsQuery.error && (
          <form onSubmit={handleSaveNotifications} className="space-y-6">
            <Card padding="lg" className="space-y-5">
              <h2 className="font-display text-headline-sm text-text-primary">Routing & Automated Alert Triggers</h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField label="Primary Admin Alert Recipient Email" id="notif-primary">
                  <Input
                    id="notif-primary"
                    type="email"
                    value={notifForm.contactRecipientEmail}
                    onChange={(e) => setNotifForm((p) => ({ ...p, contactRecipientEmail: e.target.value }))}
                  />
                </FormField>
                <FormField
                  label="Additional CC Recipients (comma-separated)"
                  id="notif-cc"
                  helperText="Extra staff emails copied on incoming lead/inquiry alerts."
                >
                  <Input
                    id="notif-cc"
                    placeholder="manager@auragym.com, coach@auragym.com"
                    value={notifForm.additionalRecipientEmailsText}
                    onChange={(e) => setNotifForm((p) => ({ ...p, additionalRecipientEmailsText: e.target.value }))}
                  />
                </FormField>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <Checkbox
                  label="Send Admin alerts for Contact & Inquiry forms"
                  checked={notifForm.sendContactAlerts}
                  onChange={(e) => setNotifForm((p) => ({ ...p, sendContactAlerts: e.target.checked }))}
                />
                <Checkbox
                  label="Send Inquiry Auto-Reply confirmation to visitor"
                  checked={notifForm.sendInquiryAutoReply}
                  onChange={(e) => setNotifForm((p) => ({ ...p, sendInquiryAutoReply: e.target.checked }))}
                />
                <Checkbox
                  label="Send Welcome / Verification emails on new signup"
                  checked={notifForm.sendWelcomeEmails}
                  onChange={(e) => setNotifForm((p) => ({ ...p, sendWelcomeEmails: e.target.checked }))}
                />
                <Checkbox
                  label="Send Password Reset emails"
                  checked={notifForm.sendPasswordResetEmails}
                  onChange={(e) => setNotifForm((p) => ({ ...p, sendPasswordResetEmails: e.target.checked }))}
                />
                <Checkbox
                  label="Send Payment Confirmation receipts"
                  checked={notifForm.sendPaymentConfirmations}
                  onChange={(e) => setNotifForm((p) => ({ ...p, sendPaymentConfirmations: e.target.checked }))}
                />
                <Checkbox
                  label="Send Payment Failure notifications"
                  checked={notifForm.sendPaymentFailedAlerts}
                  onChange={(e) => setNotifForm((p) => ({ ...p, sendPaymentFailedAlerts: e.target.checked }))}
                />
                <Checkbox
                  label="Send Refund confirmation emails"
                  checked={notifForm.sendRefundAlerts}
                  onChange={(e) => setNotifForm((p) => ({ ...p, sendRefundAlerts: e.target.checked }))}
                />
                <Checkbox
                  label="Send Membership Expiry reminders"
                  checked={notifForm.sendExpiryReminders}
                  onChange={(e) => setNotifForm((p) => ({ ...p, sendExpiryReminders: e.target.checked }))}
                />
                <Checkbox
                  label="Send Membership Cancellation notifications"
                  checked={notifForm.sendCancellationAlerts}
                  onChange={(e) => setNotifForm((p) => ({ ...p, sendCancellationAlerts: e.target.checked }))}
                />
                <Checkbox
                  label="Send Account Activation / Suspension alerts"
                  checked={notifForm.sendAccountStatusAlerts}
                  onChange={(e) => setNotifForm((p) => ({ ...p, sendAccountStatusAlerts: e.target.checked }))}
                />
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" variant="primary" loading={saving} leftIcon={<Save className="h-4 w-4" />}>
                  Save Alert Settings
                </Button>
              </div>
            </Card>
          </form>
        )}

        {/* TAB 3: EMAIL TEMPLATES */}
        {activeTab === 'templates' && !settingsQuery.loading && !settingsQuery.error && (
          <form onSubmit={handleSaveNotifications} className="space-y-4">
            {notifForm.templates.map((tpl, index) => (
              <Card key={tpl.key} padding="lg" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <Badge variant="neutral" className="font-mono text-caption">{tpl.key}</Badge>
                    <p className="text-caption text-text-secondary mt-1">{tpl.label}</p>
                  </div>
                  <Checkbox
                    label="Template Enabled"
                    checked={tpl.isEnabled}
                    onChange={(e) => updateTemplateField(index, 'isEnabled', e.target.checked)}
                  />
                </div>
                <FormField label="Email Subject" id={`tpl-subj-${tpl.key}`}>
                  <Input
                    id={`tpl-subj-${tpl.key}`}
                    value={tpl.subject}
                    onChange={(e) => updateTemplateField(index, 'subject', e.target.value)}
                  />
                </FormField>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <FormField label="Plain Text Body" id={`tpl-text-${tpl.key}`}>
                    <Textarea
                      id={`tpl-text-${tpl.key}`}
                      rows={4}
                      value={tpl.textBody}
                      onChange={(e) => updateTemplateField(index, 'textBody', e.target.value)}
                    />
                  </FormField>
                  <FormField label="Optional Custom HTML Body" id={`tpl-html-${tpl.key}`}>
                    <Textarea
                      id={`tpl-html-${tpl.key}`}
                      rows={4}
                      placeholder="Leave blank to use safe plain-text HTML wrapper"
                      value={tpl.htmlBody}
                      onChange={(e) => updateTemplateField(index, 'htmlBody', e.target.value)}
                    />
                  </FormField>
                </div>
              </Card>
            ))}

            <div className="flex justify-end">
              <Button type="submit" variant="primary" loading={saving} leftIcon={<Save className="h-4 w-4" />}>
                Save All Templates
              </Button>
            </div>
          </form>
        )}

        {/* TAB 4: DELIVERY LOGS */}
        {activeTab === 'logs' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <Badge variant="success">Sent: {logStats.sentCount}</Badge>
                <Badge variant={logStats.failedCount > 0 ? 'danger' : 'neutral'}>
                  Failed: {logStats.failedCount}
                </Badge>
              </div>
              <Button
                variant="secondary"
                size="sm"
                loading={retryingAll}
                disabled={logStats.failedCount === 0}
                leftIcon={<RefreshCw className="h-4 w-4" />}
                onClick={handleRetryAllFailed}
              >
                Retry Due Failed Emails
              </Button>
            </div>

            <FilterBar
              searchValue={logSearch}
              onSearchChange={(val) => {
                setLogSearch(val);
                setLogPage(1);
              }}
              searchPlaceholder="Search recipient email, subject, or template..."
              chips={LOG_STATUS_FILTERS}
              activeChip={logStatus}
              onChipChange={(val) => {
                setLogStatus(val);
                setLogPage(1);
              }}
              onReset={
                logSearch || logStatus
                  ? () => {
                      setLogSearch('');
                      setLogStatus('');
                      setLogPage(1);
                    }
                  : null
              }
            />

            {logsQuery.error ? (
              <ErrorState title="Unable to Load Email Logs" message={logsQuery.error} onRetry={logsQuery.reload} />
            ) : logsQuery.loading ? (
              <Skeleton className="h-72 w-full" variant="card" />
            ) : emailLogs.length === 0 ? (
              <EmptyState
                icon={<Mail className="h-7 w-7 text-text-muted" />}
                title="No Email Logs Found"
                description="Sent and failed transactional email records will appear here."
              />
            ) : (
              <Card padding="none" className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-border-subtle bg-surface-secondary text-label-sm uppercase tracking-wider text-text-muted">
                        <th className="py-3.5 px-4">Timestamp (IST)</th>
                        <th className="py-3.5 px-4">Recipient</th>
                        <th className="py-3.5 px-4">Template</th>
                        <th className="py-3.5 px-4">Subject</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-divider text-body-md">
                      {emailLogs.map((log) => (
                        <tr key={log._id} className="hover:bg-surface-elevated/40">
                          <td className="py-3.5 px-4 text-caption text-text-secondary whitespace-nowrap">
                            {formatDateTimeIST(log.createdAt)}
                          </td>
                          <td className="py-3.5 px-4 text-text-primary">{log.to}</td>
                          <td className="py-3.5 px-4">
                            <Badge variant="neutral" className="font-mono text-caption">{log.templateKey || 'custom'}</Badge>
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="text-text-primary truncate max-w-xs">{log.subject}</p>
                            {log.lastError && (
                              <p className="text-caption text-status-error truncate max-w-xs">{log.lastError}</p>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            {log.status === 'sent' ? (
                              <span className="inline-flex items-center gap-1 text-caption text-status-success font-semibold">
                                <CheckCircle2 className="h-3.5 w-3.5" /> Sent ({log.attempts})
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-caption text-status-error font-semibold">
                                <XCircle className="h-3.5 w-3.5" /> Failed ({log.attempts})
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {log.status !== 'sent' && (
                              <Button
                                size="sm"
                                variant="secondary"
                                loading={retryingId === log._id}
                                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                                onClick={() => handleRetryLog(log._id)}
                              >
                                Retry
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="p-4 border-t border-border-divider">
                  <Pagination
                    currentPage={logPage}
                    totalPages={logTotalPages}
                    totalItems={logsQuery.data?.total ?? emailLogs.length}
                    pageSize={15}
                    onPageChange={setLogPage}
                  />
                </div>
              </Card>
            )}
          </div>
        )}
      </div>
    </AdminDashboardLayout>
  );
}
