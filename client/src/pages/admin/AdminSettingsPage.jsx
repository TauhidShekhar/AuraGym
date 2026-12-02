import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, Lock, Mail, Save, Settings } from 'lucide-react';
import AdminDashboardLayout from '../../layouts/AdminDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import PageHeader from '../../components/layout/PageHeader';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Alert from '../../components/common/Alert';
import Skeleton from '../../components/common/Skeleton';
import ErrorState from '../../components/common/ErrorState';
import FormField from '../../components/forms/FormField';
import Input from '../../components/forms/Input';
import Textarea from '../../components/forms/Textarea';
import Checkbox from '../../components/forms/Checkbox';
import { adminService } from '../../services/adminService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { broadcastLiveContentUpdate, useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { SITE_SETTINGS_PLACEHOLDER } from '../../data/publicData';

export default function AdminSettingsPage() {
  const settingsQuery = useAsyncData(adminService.getSettings, null);
  const { reloadSettings } = useSettings();
  const { showToast } = useToast();

  const razorpayKeyId = import.meta.env.VITE_RAZORPAY_KEY_ID || '';
  const razorpayMode = razorpayKeyId.startsWith('rzp_live_')
    ? 'Live Mode'
    : razorpayKeyId.startsWith('rzp_test_')
    ? 'Test Mode'
    : 'Unconfigured';

  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const [formState, setFormState] = useState({
    gymName: SITE_SETTINGS_PLACEHOLDER.gymName,
    phone: SITE_SETTINGS_PLACEHOLDER.phone,
    email: SITE_SETTINGS_PLACEHOLDER.email,
    address: SITE_SETTINGS_PLACEHOLDER.address,
    openingHours: 'Mon–Sat: 05:00 AM – 11:00 PM | Sun: 06:00 AM – 09:00 PM',
    instagram: SITE_SETTINGS_PLACEHOLDER.socialLinks.instagram,
    youtube: SITE_SETTINGS_PLACEHOLDER.socialLinks.youtube,
    facebook: '',
    whatsapp: '',
    twitter: '',
    contactHeading: '',
    contactSubtitle: '',
    contactMapLink: '',
    contactRecipientEmail: SITE_SETTINGS_PLACEHOLDER.email,
    sendContactAlerts: true,
    sendPaymentConfirmations: true,
    sendExpiryReminders: true,
    emailVerificationRequired: false,
    allowSelfRegistration: true,
    sessionTimeoutLabel: '24h',
  });

  useEffect(() => {
    const d = settingsQuery.data;
    if (d) {
      setFormState({
        gymName: d.gymName || SITE_SETTINGS_PLACEHOLDER.gymName,
        phone: d.phone || SITE_SETTINGS_PLACEHOLDER.phone,
        email: d.email || SITE_SETTINGS_PLACEHOLDER.email,
        address: d.address || SITE_SETTINGS_PLACEHOLDER.address,
        openingHours: d.openingHours || 'Mon–Sat: 05:00 AM – 11:00 PM | Sun: 06:00 AM – 09:00 PM',
        instagram: d.socialLinks?.instagram || '',
        youtube: d.socialLinks?.youtube || '',
        facebook: d.socialLinks?.facebook || '',
        whatsapp: d.socialLinks?.whatsapp || '',
        twitter: d.socialLinks?.twitter || '',
        contactHeading: d.contactPage?.heading || '',
        contactSubtitle: d.contactPage?.subtitle || '',
        contactMapLink: d.contactPage?.mapLink || '',
        contactRecipientEmail: d.notificationSettings?.contactRecipientEmail || d.email || '',
        sendContactAlerts: d.notificationSettings?.sendContactAlerts !== false,
        sendPaymentConfirmations: d.notificationSettings?.sendPaymentConfirmations !== false,
        sendExpiryReminders: d.notificationSettings?.sendExpiryReminders !== false,
        emailVerificationRequired: Boolean(d.securitySettings?.emailVerificationRequired),
        allowSelfRegistration: d.securitySettings?.allowSelfRegistration !== false,
        sessionTimeoutLabel: d.securitySettings?.sessionTimeoutLabel || '24h',
      });
    }
  }, [settingsQuery.data]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);

    const payload = {
      gymName: formState.gymName.trim(),
      phone: formState.phone.trim(),
      email: formState.email.trim(),
      address: formState.address.trim(),
      openingHours: formState.openingHours.trim(),
      socialLinks: {
        instagram: formState.instagram.trim(),
        youtube: formState.youtube.trim(),
        facebook: formState.facebook.trim(),
        whatsapp: formState.whatsapp.trim(),
        twitter: formState.twitter.trim(),
      },
      contactPage: {
        heading: formState.contactHeading.trim(),
        subtitle: formState.contactSubtitle.trim(),
        mapLink: formState.contactMapLink.trim(),
      },
      notificationSettings: {
        contactRecipientEmail: formState.contactRecipientEmail.trim(),
        sendContactAlerts: Boolean(formState.sendContactAlerts),
        sendPaymentConfirmations: Boolean(formState.sendPaymentConfirmations),
        sendExpiryReminders: Boolean(formState.sendExpiryReminders),
      },
      securitySettings: {
        emailVerificationRequired: Boolean(formState.emailVerificationRequired),
        allowSelfRegistration: Boolean(formState.allowSelfRegistration),
        sessionTimeoutLabel: formState.sessionTimeoutLabel.trim() || '24h',
      },
    };

    try {
      await adminService.updateSettings(payload);
      await Promise.all([settingsQuery.reload(), reloadSettings()]);
      broadcastLiveContentUpdate();
      setNotice({
        variant: 'success',
        title: 'Settings Saved',
        message: 'Website contact details, social links, and email notification preferences persisted to MongoDB.',
      });
      showToast({ title: 'Settings updated', message: 'Configuration saved.', variant: 'success' });
    } catch (err) {
      setNotice({
        variant: 'error',
        title: 'Save Failed',
        message: err.response?.data?.message || 'Unable to save website settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminDashboardLayout>
      <SeoHead title="Website & Notification Settings" description="Configure Aura Gym global settings" path="/admin/settings" noIndex />

      <div className="space-y-6">
        <PageHeader
          eyebrow="Configuration"
          title="Website & Email Settings"
          subtitle="Manage gym contact details, opening hours, social links, and email notification preferences."
          breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Settings' }]}
        />

        {notice && (
          <Alert
            variant={notice.variant}
            title={notice.title}
            message={notice.message}
            onDismiss={() => setNotice(null)}
          />
        )}

        {settingsQuery.error ? (
          <ErrorState title="Unable to Load Settings" message={settingsQuery.error} onRetry={settingsQuery.reload} />
        ) : settingsQuery.loading ? (
          <Skeleton className="h-96 w-full" variant="card" />
        ) : (
          <form onSubmit={handleSave} className="space-y-6">
            <Card padding="lg" className="space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-border-divider">
                <Settings className="h-5 w-5 text-accent" />
                <h2 className="font-display text-headline-sm text-text-primary">Gym Contact & Hours</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Gym Name" htmlFor="set-name">
                  <Input
                    id="set-name"
                    value={formState.gymName}
                    onChange={(e) => setFormState((s) => ({ ...s, gymName: e.target.value }))}
                  />
                </FormField>
                <FormField label="Support Phone" htmlFor="set-phone">
                  <Input
                    id="set-phone"
                    value={formState.phone}
                    onChange={(e) => setFormState((s) => ({ ...s, phone: e.target.value }))}
                  />
                </FormField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Public Email" htmlFor="set-email">
                  <Input
                    id="set-email"
                    type="email"
                    value={formState.email}
                    onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
                  />
                </FormField>
                <FormField label="Gym Address" htmlFor="set-address">
                  <Input
                    id="set-address"
                    value={formState.address}
                    onChange={(e) => setFormState((s) => ({ ...s, address: e.target.value }))}
                  />
                </FormField>
              </div>

              <FormField label="Opening Hours" htmlFor="set-hours" hint="Separate weekday/weekend ranges with '|'">
                <Input
                  id="set-hours"
                  value={formState.openingHours}
                  onChange={(e) => setFormState((s) => ({ ...s, openingHours: e.target.value }))}
                />
              </FormField>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <FormField label="Instagram URL" htmlFor="set-ig">
                  <Input
                    id="set-ig"
                    value={formState.instagram}
                    onChange={(e) => setFormState((s) => ({ ...s, instagram: e.target.value }))}
                  />
                </FormField>
                <FormField label="YouTube URL" htmlFor="set-yt">
                  <Input
                    id="set-yt"
                    value={formState.youtube}
                    onChange={(e) => setFormState((s) => ({ ...s, youtube: e.target.value }))}
                  />
                </FormField>
                <FormField label="Facebook URL" htmlFor="set-fb">
                  <Input
                    id="set-fb"
                    value={formState.facebook}
                    onChange={(e) => setFormState((s) => ({ ...s, facebook: e.target.value }))}
                  />
                </FormField>
                <FormField label="WhatsApp Contact / URL" htmlFor="set-wa">
                  <Input
                    id="set-wa"
                    placeholder="https://wa.me/91..."
                    value={formState.whatsapp}
                    onChange={(e) => setFormState((s) => ({ ...s, whatsapp: e.target.value }))}
                  />
                </FormField>
                <FormField label="X / Twitter URL" htmlFor="set-tw">
                  <Input
                    id="set-tw"
                    value={formState.twitter}
                    onChange={(e) => setFormState((s) => ({ ...s, twitter: e.target.value }))}
                  />
                </FormField>
                <FormField label="Google Maps Embed / Directions Link" htmlFor="set-map">
                  <Input
                    id="set-map"
                    value={formState.contactMapLink}
                    onChange={(e) => setFormState((s) => ({ ...s, contactMapLink: e.target.value }))}
                  />
                </FormField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border-divider">
                <FormField label="Contact Page Heading" htmlFor="set-c-heading">
                  <Input
                    id="set-c-heading"
                    value={formState.contactHeading}
                    onChange={(e) => setFormState((s) => ({ ...s, contactHeading: e.target.value }))}
                    placeholder="Get In Touch"
                  />
                </FormField>
                <FormField label="Contact Page Subtitle" htmlFor="set-c-sub">
                  <Textarea
                    id="set-c-sub"
                    rows={2}
                    value={formState.contactSubtitle}
                    onChange={(e) => setFormState((s) => ({ ...s, contactSubtitle: e.target.value }))}
                  />
                </FormField>
              </div>
            </Card>

            <Card padding="lg" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border-divider">
                <div className="flex items-center gap-2">
                  <Mail className="h-5 w-5 text-accent" />
                  <h2 className="font-display text-headline-sm text-text-primary">Quick Email Notification Toggles</h2>
                </div>
                <Link to="/admin/email-notifications" className="text-caption font-semibold text-accent hover:text-accent-hover">
                  Open Full SMTP, Templates & Email Logs →
                </Link>
              </div>

              <FormField
                label="Contact Inquiry Notification Recipient"
                htmlFor="set-notify-email"
                hint="Manage encrypted SMTP credentials and all 9 email templates in Email & SMTP Center."
              >
                <Input
                  id="set-notify-email"
                  type="email"
                  value={formState.contactRecipientEmail}
                  onChange={(e) => setFormState((s) => ({ ...s, contactRecipientEmail: e.target.value }))}
                />
              </FormField>

              <div className="space-y-3 pt-1">
                <Checkbox
                  id="notif-contact"
                  label="Send email alerts for new Contact Us inquiries"
                  checked={formState.sendContactAlerts}
                  onChange={(e) => setFormState((s) => ({ ...s, sendContactAlerts: e.target.checked }))}
                />
                <Checkbox
                  id="notif-payment"
                  label="Send payment receipt & membership activation emails"
                  checked={formState.sendPaymentConfirmations}
                  onChange={(e) => setFormState((s) => ({ ...s, sendPaymentConfirmations: e.target.checked }))}
                />
                <Checkbox
                  id="notif-expiry"
                  label="Send upcoming membership expiry reminders (Asia/Kolkata)"
                  checked={formState.sendExpiryReminders}
                  onChange={(e) => setFormState((s) => ({ ...s, sendExpiryReminders: e.target.checked }))}
                />
              </div>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card padding="lg" className="space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-border-divider">
                  <Lock className="h-5 w-5 text-accent" />
                  <h2 className="font-display text-headline-sm text-text-primary">Registration & Security Policy</h2>
                </div>
                <Checkbox
                  id="sec-self-reg"
                  label="Allow new public member registration"
                  description="Disable to restrict new accounts to Admin-created members only."
                  checked={formState.allowSelfRegistration}
                  onChange={(e) => setFormState((s) => ({ ...s, allowSelfRegistration: e.target.checked }))}
                />
                <Checkbox
                  id="sec-verify"
                  label="Require email verification flag"
                  checked={formState.emailVerificationRequired}
                  onChange={(e) => setFormState((s) => ({ ...s, emailVerificationRequired: e.target.checked }))}
                />
                <FormField label="Session Timeout Policy Label" htmlFor="sec-timeout">
                  <Input
                    id="sec-timeout"
                    value={formState.sessionTimeoutLabel}
                    onChange={(e) => setFormState((s) => ({ ...s, sessionTimeoutLabel: e.target.value }))}
                    placeholder="24h"
                  />
                </FormField>
              </Card>

              <Card padding="lg" className="space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-border-divider">
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5 text-accent" />
                    <h2 className="font-display text-headline-sm text-text-primary">Razorpay Gateway Status</h2>
                  </div>
                  <Badge variant={razorpayMode === 'Live Mode' ? 'success' : razorpayMode === 'Test Mode' ? 'warning' : 'danger'}>
                    {razorpayMode}
                  </Badge>
                </div>
                <p className="text-caption text-text-secondary">
                  Gateway credentials are securely isolated in server and client environment files (`VITE_RAZORPAY_KEY_ID` + server `RAZORPAY_KEY_SECRET` & webhook secret) and never exposed in MongoDB responses.
                </p>
                {razorpayKeyId && (
                  <p className="font-mono text-caption text-text-muted">
                    Public Key ID: {razorpayKeyId}
                  </p>
                )}
                <div className="pt-2">
                  <Button type="submit" variant="primary" loading={saving} leftIcon={<Save className="h-4 w-4" />}>
                    Save All Settings
                  </Button>
                </div>
              </Card>
            </div>
          </form>
        )}
      </div>
    </AdminDashboardLayout>
  );
}
