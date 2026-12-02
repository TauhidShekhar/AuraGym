import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Dumbbell, Instagram, Mail, MapPin, Phone, Youtube, Facebook } from 'lucide-react';
import Container from './Container';
import Modal from '../common/Modal';
import Button from '../common/Button';
import { useSettings } from '../../context/SettingsContext';

const QUICK_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'About Aura Gym', to: '/about' },
  { label: 'Training Programs', to: '/services' },
  { label: 'Trainers', to: '/trainers' },
  { label: 'Facility Gallery', to: '/gallery' },
  { label: 'FAQ', to: '/faq' },
];

const MEMBERSHIP_LINKS = [
  { label: 'Explore Plans', to: '/plans' },
  { label: 'Member Login', to: '/login' },
  { label: 'Register Account', to: '/register' },
  { label: 'Contact Concierge', to: '/contact' },
];

export default function Footer({ brandName, address, phone, email, hours }) {
  const { settings } = useSettings();
  const [legalModal, setLegalModal] = useState('');

  const resolvedBrand = brandName || settings.gymName || 'AURA GYM';
  const resolvedAddress = address || settings.address;
  const resolvedPhone = phone || settings.phone;
  const resolvedEmail = email || settings.email;
  const resolvedHours = hours || settings.openingHoursText;
  const footerText =
    settings.footerContent || `© ${new Date().getFullYear()} ${resolvedBrand}. All rights reserved.`;
  const instagramUrl = settings.socialLinks?.instagram;
  const youtubeUrl = settings.socialLinks?.youtube;
  const facebookUrl = settings.socialLinks?.facebook;

  return (
    <>
      <footer className="relative bg-surface-lowest border-t border-border-subtle pt-16 pb-8 text-text-secondary overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/60 to-transparent" />
        <Container>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-border-divider">
            <div className="lg:col-span-4">
              <Link to="/" className="inline-flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-white shadow-button-glow">
                  <Dumbbell className="h-4 w-4" />
                </span>
                <span className="font-display text-headline-sm font-extrabold uppercase tracking-wider text-text-primary">
                  {resolvedBrand}
                </span>
              </Link>
              <p className="mt-4 text-body-md leading-relaxed max-w-sm">
                Focused strength equipment, conditioning zones, experienced coaching, and transparent online memberships managed in one platform.
              </p>
              {(instagramUrl || youtubeUrl || facebookUrl) && (
                <div className="mt-5 flex items-center gap-2.5">
                  {instagramUrl && (
                    <a
                      href={instagramUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${resolvedBrand} Instagram`}
                      className="flex h-10 w-10 items-center justify-center rounded-lg border border-border-subtle bg-surface-card text-text-secondary hover:border-accent hover:text-text-primary transition-colors"
                    >
                      <Instagram className="h-4 w-4" />
                    </a>
                  )}
                  {youtubeUrl && (
                    <a
                      href={youtubeUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${resolvedBrand} YouTube`}
                      className="flex h-10 w-10 items-center justify-center rounded-lg border border-border-subtle bg-surface-card text-text-secondary hover:border-accent hover:text-text-primary transition-colors"
                    >
                      <Youtube className="h-4 w-4" />
                    </a>
                  )}
                  {facebookUrl && (
                    <a
                      href={facebookUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${resolvedBrand} Facebook`}
                      className="flex h-10 w-10 items-center justify-center rounded-lg border border-border-subtle bg-surface-card text-text-secondary hover:border-accent hover:text-text-primary transition-colors"
                    >
                      <Facebook className="h-4 w-4" />
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="lg:col-span-2">
              <h3 className="text-label-sm uppercase tracking-widest text-text-primary font-bold">Navigation</h3>
              <ul className="mt-4 space-y-2.5 text-body-md">
                {QUICK_LINKS.map((item) => (
                  <li key={item.to}>
                    <Link to={item.to} className="hover:text-text-primary transition-colors">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-3">
              <h3 className="text-label-sm uppercase tracking-widest text-text-primary font-bold">Memberships</h3>
              <ul className="mt-4 space-y-2.5 text-body-md">
                {MEMBERSHIP_LINKS.map((item) => (
                  <li key={item.to}>
                    <Link to={item.to} className="hover:text-text-primary transition-colors">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-3">
              <h3 className="text-label-sm uppercase tracking-widest text-text-primary font-bold">Facility & Concierge</h3>
              <ul className="mt-4 space-y-3 text-body-md">
                {resolvedAddress && (
                  <li className="flex items-start gap-2.5">
                    <MapPin className="h-4 w-4 text-accent shrink-0 mt-1" />
                    <span>{resolvedAddress}</span>
                  </li>
                )}
                {resolvedPhone && (
                  <li className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 text-accent shrink-0" />
                    <span className="tabular-nums">{resolvedPhone}</span>
                  </li>
                )}
                {resolvedEmail && (
                  <li className="flex items-center gap-2.5">
                    <Mail className="h-4 w-4 text-accent shrink-0" />
                    <span className="break-all">{resolvedEmail}</span>
                  </li>
                )}
                {resolvedHours && (
                  <li className="text-caption text-text-muted leading-relaxed pt-1 border-t border-border-divider">
                    {resolvedHours}
                  </li>
                )}
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-caption text-text-muted">
            <p className="text-center sm:text-left">{footerText}</p>
            <div className="flex flex-wrap items-center justify-center gap-5">
              <button
                type="button"
                onClick={() => setLegalModal('privacy')}
                className="hover:text-text-secondary transition-colors"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => setLegalModal('terms')}
                className="hover:text-text-secondary transition-colors"
              >
                Terms & Conditions
              </button>
              <Link to="/contact" className="hover:text-text-secondary transition-colors">
                Support
              </Link>
            </div>
          </div>
        </Container>
      </footer>

      <Modal
        isOpen={Boolean(legalModal)}
        onClose={() => setLegalModal('')}
        title={legalModal === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'}
        subtitle={`${resolvedBrand} — Platform & Membership Governance`}
        size="md"
        footer={
          <Button variant="secondary" onClick={() => setLegalModal('')}>
            Close
          </Button>
        }
      >
        {legalModal === 'privacy' ? (
          <div className="space-y-3 text-body-md text-text-secondary leading-relaxed">
            <p>
              {resolvedBrand} collects only the account, contact, and billing metadata necessary to manage your membership record, authenticate portal access via encrypted cookies, and verify Razorpay transactions.
            </p>
            <p>
              Payment card, UPI, and bank credentials are handled directly inside Razorpay Checkout and are never stored on {resolvedBrand} application servers.
            </p>
            <p>
              You may review your profile details and transaction archive anytime from your Member Dashboard, or contact {resolvedEmail || 'our concierge team'} for account inquiries.
            </p>
          </div>
        ) : (
          <div className="space-y-3 text-body-md text-text-secondary leading-relaxed">
            <p>
              Online memberships become Active only after server-side Razorpay signature verification or confirmed webhook reconciliation. Membership start and expiry dates follow calendar-month boundaries in the Asia/Kolkata timezone.
            </p>
            <p>
              Renewing an Active membership automatically queues the new term immediately after your current active expiry date without altering historical records.
            </p>
            <p>
              Full refunds reconciled via Razorpay mark the associated payment Refunded and cancel the linked membership term according to gym admission policy.
            </p>
          </div>
        )}
      </Modal>
    </>
  );
}
