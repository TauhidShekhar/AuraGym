import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, Lock, Mail, MousePointerClick, RotateCcw, Save, Settings } from 'lucide-react';
import AdminDashboardLayout from '../../layouts/AdminDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import PageHeader from '../../components/layout/PageHeader';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Alert from '../../components/common/Alert';
import Skeleton from '../../components/common/Skeleton';
import ErrorState from '../../components/common/ErrorState';
import FloatingActionButtons from '../../components/common/FloatingActionButtons';
import FormField from '../../components/forms/FormField';
import Input from '../../components/forms/Input';
import Select from '../../components/forms/Select';
import Textarea from '../../components/forms/Textarea';
import Checkbox from '../../components/forms/Checkbox';
import { adminService } from '../../services/adminService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { broadcastLiveContentUpdate, useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { SITE_SETTINGS_PLACEHOLDER } from '../../data/publicData';
import {
  DEFAULT_FLOATING_ACTIONS,
  buildTelUrl,
  buildWhatsAppUrl,
  validatePhoneNumberInput,
} from '../../utils/contactLinks';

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
  const [floatingErrors, setFloatingErrors] = useState({});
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
    floatingActions: { ...DEFAULT_FLOATING_ACTIONS },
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
        floatingActions: {
          ...DEFAULT_FLOATING_ACTIONS,
          ...(d.floatingActions || {}),
        },
      });
    }
  }, [settingsQuery.data]);

  const updateFloatingField = (key, value) => {
    setFormState((prev) => ({
      ...prev,
      floatingActions: {
        ...prev.floatingActions,
        [key]: value,
      },
    }));
    if (floatingErrors[key]) {
      setFloatingErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const handleResetFloatingDefaults = () => {
    setFormState((prev) => ({
      ...prev,
      floatingActions: { ...DEFAULT_FLOATING_ACTIONS },
    }));
    setFloatingErrors({});
    showToast({
      title: 'Floating actions reset',
      message: 'Defaults restored in editor. Click Save All Settings to publish.',
      variant: 'info',
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setNotice(null);

    const fa = formState.floatingActions || DEFAULT_FLOATING_ACTIONS;
    const nextFloatingErrors = {};
    const waCheck = validatePhoneNumberInput(fa.whatsappNumber);
    if (!waCheck.valid) nextFloatingErrors.whatsappNumber = waCheck.error;
    const callCheck = validatePhoneNumberInput(fa.callNumber);
    if (!callCheck.valid) nextFloatingErrors.callNumber = callCheck.error;

    if (Object.keys(nextFloatingErrors).length > 0) {
      setFloatingErrors(nextFloatingErrors);
      setNotice({
        variant: 'error',
        title: 'Invalid Phone Format',
        message: 'Please fix the highlighted WhatsApp or Call phone number format before saving.',
      });
      return;
    }

    setFloatingErrors({});
    setSaving(true);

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
      floatingActions: {
        enabled: Boolean(fa.enabled),
        showOnPublic: Boolean(fa.showOnPublic),
        desktopVisible: Boolean(fa.desktopVisible),
        mobileVisible: Boolean(fa.mobileVisible),
        scrollThreshold: Math.min(2000, Math.max(50, Number(fa.scrollThreshold) || 300)),
        backToTopEnabled: Boolean(fa.backToTopEnabled),
        backToTopStyle: fa.backToTopStyle || 'dark',
        whatsappEnabled: Boolean(fa.whatsappEnabled),
        whatsappNumber: String(fa.whatsappNumber || '').trim(),
        whatsappMessage: String(fa.whatsappMessage || '').trim(),
        callEnabled: Boolean(fa.callEnabled),
        callNumber: String(fa.callNumber || '').trim(),
        position: fa.position === 'left' ? 'left' : 'right',
        bottomOffset: Math.min(120, Math.max(8, Number(fa.bottomOffset) || 20)),
        buttonSize: Math.min(64, Math.max(44, Number(fa.buttonSize) || 48)),
        buttonGap: Math.min(28, Math.max(6, Number(fa.buttonGap) || 12)),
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

            <Card padding="lg" className="space-y-6" data-testid="admin-floating-actions-card">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border-divider">
                <div className="flex items-center gap-2.5">
                  <MousePointerClick className="h-5 w-5 text-accent" />
                  <div>
                    <h2 className="font-display text-headline-sm text-text-primary">
                      Floating Action Buttons
                    </h2>
                    <p className="text-caption text-text-secondary">
                      Control public Back to Top, WhatsApp Chat, and Call Now floating shortcuts.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={formState.floatingActions.enabled ? 'success' : 'danger'}>
                    {formState.floatingActions.enabled ? 'Widget Active' : 'Widget Disabled'}
                  </Badge>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    id="fab-reset-btn"
                    onClick={handleResetFloatingDefaults}
                    leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                  >
                    Reset to Defaults
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <div className="xl:col-span-2 space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-border-subtle bg-canvas/50 p-4">
                    <Checkbox
                      id="fab-enabled"
                      label="Enable Floating Action System"
                      description="Master switch for all three floating buttons."
                      checked={formState.floatingActions.enabled}
                      onChange={(e) => updateFloatingField('enabled', e.target.checked)}
                    />
                    <Checkbox
                      id="fab-public"
                      label="Show on Public Website"
                      description="Visible only on public pages (hidden in auth & dashboards)."
                      checked={formState.floatingActions.showOnPublic}
                      onChange={(e) => updateFloatingField('showOnPublic', e.target.checked)}
                    />
                    <Checkbox
                      id="fab-desktop"
                      label="Show on Desktop & Tablet"
                      checked={formState.floatingActions.desktopVisible}
                      onChange={(e) => updateFloatingField('desktopVisible', e.target.checked)}
                    />
                    <Checkbox
                      id="fab-mobile"
                      label="Show on Mobile Devices"
                      checked={formState.floatingActions.mobileVisible}
                      onChange={(e) => updateFloatingField('mobileVisible', e.target.checked)}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 rounded-xl border border-border-subtle bg-canvas/50 p-4">
                    <div className="md:col-span-3">
                      <Checkbox
                        id="fab-btt-enabled"
                        label="Enable Back to Top Button"
                        description="Smoothly scrolls back to the top once visitor passes the threshold."
                        checked={formState.floatingActions.backToTopEnabled}
                        onChange={(e) => updateFloatingField('backToTopEnabled', e.target.checked)}
                      />
                    </div>
                    <FormField label="Scroll Threshold (px)" htmlFor="fab-threshold">
                      <Input
                        id="fab-threshold"
                        type="number"
                        min={50}
                        max={2000}
                        value={formState.floatingActions.scrollThreshold}
                        onChange={(e) => updateFloatingField('scrollThreshold', e.target.value)}
                      />
                    </FormField>
                    <FormField label="Back to Top Appearance" htmlFor="fab-btt-style">
                      <Select
                        id="fab-btt-style"
                        value={formState.floatingActions.backToTopStyle}
                        onChange={(e) => updateFloatingField('backToTopStyle', e.target.value)}
                        options={[
                          { value: 'dark', label: 'Dark Gym Surface' },
                          { value: 'accent', label: 'Aura Red Accent' },
                          { value: 'glass', label: 'Frosted Dark Glass' },
                        ]}
                      />
                    </FormField>
                    <FormField label="Widget Corner Position" htmlFor="fab-position">
                      <Select
                        id="fab-position"
                        value={formState.floatingActions.position}
                        onChange={(e) => updateFloatingField('position', e.target.value)}
                        options={[
                          { value: 'right', label: 'Bottom Right' },
                          { value: 'left', label: 'Bottom Left' },
                        ]}
                      />
                    </FormField>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-xl border border-border-subtle bg-canvas/50 p-4">
                    <div className="space-y-3">
                      <Checkbox
                        id="fab-wa-enabled"
                        label="Enable WhatsApp Chat Button"
                        description="Opens WhatsApp with a pre-filled inquiry message."
                        checked={formState.floatingActions.whatsappEnabled}
                        onChange={(e) => updateFloatingField('whatsappEnabled', e.target.checked)}
                      />
                      <FormField
                        label="WhatsApp Number (Override)"
                        htmlFor="fab-wa-number"
                        error={floatingErrors.whatsappNumber}
                        hint="Optional override. Falls back to Global Social WhatsApp if blank."
                      >
                        <Input
                          id="fab-wa-number"
                          placeholder="+91 98000 00000"
                          error={Boolean(floatingErrors.whatsappNumber)}
                          value={formState.floatingActions.whatsappNumber}
                          onChange={(e) => updateFloatingField('whatsappNumber', e.target.value)}
                        />
                      </FormField>
                      <FormField
                        label="Default Pre-filled WhatsApp Message"
                        htmlFor="fab-wa-message"
                      >
                        <Textarea
                          id="fab-wa-message"
                          rows={2}
                          value={formState.floatingActions.whatsappMessage}
                          onChange={(e) => updateFloatingField('whatsappMessage', e.target.value)}
                          placeholder="Hello Aura Gym! I would like to know more about your membership plans and training programs."
                        />
                      </FormField>
                    </div>

                    <div className="space-y-3">
                      <Checkbox
                        id="fab-call-enabled"
                        label="Enable Call Now Button"
                        description="Triggers direct tel: dialer call to your front desk."
                        checked={formState.floatingActions.callEnabled}
                        onChange={(e) => updateFloatingField('callEnabled', e.target.checked)}
                      />
                      <FormField
                        label="Call Phone Number (Override)"
                        htmlFor="fab-call-number"
                        error={floatingErrors.callNumber}
                        hint="Optional override. Falls back to Global Gym Phone if blank."
                      >
                        <Input
                          id="fab-call-number"
                          placeholder="+91 98000 00000"
                          error={Boolean(floatingErrors.callNumber)}
                          value={formState.floatingActions.callNumber}
                          onChange={(e) => updateFloatingField('callNumber', e.target.value)}
                        />
                      </FormField>
                      <div className="grid grid-cols-3 gap-2.5 pt-1">
                        <FormField label="Bottom (px)" htmlFor="fab-bottom-offset">
                          <Input
                            id="fab-bottom-offset"
                            type="number"
                            min={8}
                            max={120}
                            value={formState.floatingActions.bottomOffset}
                            onChange={(e) => updateFloatingField('bottomOffset', e.target.value)}
                          />
                        </FormField>
                        <FormField label="Size (px)" htmlFor="fab-button-size">
                          <Input
                            id="fab-button-size"
                            type="number"
                            min={44}
                            max={64}
                            value={formState.floatingActions.buttonSize}
                            onChange={(e) => updateFloatingField('buttonSize', e.target.value)}
                          />
                        </FormField>
                        <FormField label="Gap (px)" htmlFor="fab-button-gap">
                          <Input
                            id="fab-button-gap"
                            type="number"
                            min={6}
                            max={28}
                            value={formState.floatingActions.buttonGap}
                            onChange={(e) => updateFloatingField('buttonGap', e.target.value)}
                          />
                        </FormField>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border-subtle bg-[#121212] p-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                        Live Widget Preview
                      </span>
                      <Badge variant="neutral">
                        {formState.floatingActions.position === 'left' ? 'Bottom Left' : 'Bottom Right'}
                      </Badge>
                    </div>
                    <div className="relative h-64 w-full overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-[#181818] via-[#101010] to-[#1B1B1B] p-4">
                      <div className="space-y-2 opacity-45">
                        <div className="h-3 w-28 rounded bg-white/15" />
                        <div className="h-2.5 w-44 rounded bg-white/10" />
                        <div className="h-2.5 w-36 rounded bg-white/10" />
                      </div>
                      <div
                        className={`absolute bottom-4 ${
                          formState.floatingActions.position === 'left' ? 'left-4' : 'right-4'
                        }`}
                      >
                        <FloatingActionButtons
                          previewMode
                          previewConfig={{
                            ...formState.floatingActions,
                            whatsappNumber:
                              formState.floatingActions.whatsappNumber?.trim() ||
                              formState.whatsapp?.trim() ||
                              '',
                            callNumber:
                              formState.floatingActions.callNumber?.trim() ||
                              formState.phone?.trim() ||
                              '',
                          }}
                        />
                      </div>
                      {!formState.floatingActions.enabled && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-xs font-medium text-text-secondary">
                          Floating Actions Disabled
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5 rounded-lg border border-white/10 bg-canvas/80 p-3 text-[11px] text-text-secondary">
                    <div className="truncate">
                      <span className="font-semibold text-text-primary">WhatsApp link: </span>
                      {buildWhatsAppUrl(
                        formState.floatingActions.whatsappNumber || formState.whatsapp,
                        formState.floatingActions.whatsappMessage
                      ) || 'Not configured'}
                    </div>
                    <div className="truncate">
                      <span className="font-semibold text-text-primary">Call link: </span>
                      {buildTelUrl(formState.floatingActions.callNumber || formState.phone) ||
                        'Not configured'}
                    </div>
                  </div>

                  <Button
                    type="submit"
                    id="fab-save-btn"
                    variant="primary"
                    loading={saving}
                    leftIcon={<Save className="h-4 w-4" />}
                    className="w-full"
                  >
                    Save Floating Action Settings
                  </Button>
                </div>
              </div>
            </Card>
          </form>
        )}
      </div>
    </AdminDashboardLayout>
  );
}
