# Aura Gym — Implementation Plan

> **Status:** Draft — Pending User Approval  
> **Source of Truth:** [PRD.md](./PRD.md) & [Google Stitch Design System](./design-preference/stitch_aura_gym_ui_ux_platform/aura_gym/DESIGN.md)  
> **Rule:** Execute phase-by-phase. Complete and test each phase before moving to the next.

---

## 1. Architecture & Stack Summary

- **Frontend:** React.js + Vite, Tailwind CSS, React Router, Axios, React Hook Form, Zod, Lucide React
- **Backend:** Node.js, Express.js (REST APIs, Zod validation, centralized error handling, rate limiting, CSRF protection)
- **Database:** MongoDB Atlas + Mongoose (11 collections per PRD Section 12 with strict indexes & immutable snapshots)
- **Auth & Security:** `bcrypt` password hashing, JWT in `httpOnly` cookies, CSRF protection, strict CORS with credentials, rate-limited auth/contact routes, role-based middleware (`member` / `admin`), audit logs
- **Payments:** Razorpay (Test Mode → Production), server-side order creation from DB prices, HMAC signature verification, raw-body webhook reconciliation, idempotency, and refund event tracking
- **Notifications:** Nodemailer / SMTP email service (configurable via `.env` & Admin settings) for verification, password resets, contact inquiries, payment confirmations, membership activations, and expiry reminders
- **Timezone & Currency:** `Asia/Kolkata` (calendar-month duration calculations), `INR (₹)`

---

## 2. Design System Alignment (PRD + Stitch)

| Token | Value | Usage |
|---|---|---|
| Canvas / Primary Background | `#101010` | App root background |
| Surface 1 / Secondary Background | `#181818` / `#1B1B1B` | Cards, sections, panels |
| Surface 2 (Elevated) | `#1F1F1F` | Hover states, active drawers |
| Surface 3 (Overlay) | `#252525` | Modals, dropdowns |
| Accent Red (Primary Action) | `#E53935` (`#FF4545` hover) | CTAs, active badges, focus glow |
| Text Primary / Secondary / Muted | `#FFFFFF` / `#A1A1A1` / `#777777` | Headlines, body, metadata |
| Border Subtle | `#303030` | 1px hair-line card & input dividers |
| Typography | `Manrope` (Headings) / `Inter` (UI & Body) | Tabular nums for prices, metrics, dates |
| Icons | `lucide-react` | Replace Stitch Material Symbols uniformly |

### Key Stitch Design Fixes During Implementation
1. **Admin Sidebar & KPI Fix:** Replace Member Portal sidebar links in Stitch Admin screens with real Admin navigation, add responsive mobile drawer (`< 1024px`), and fix horizontal clipping on large INR KPI figures (`₹4,82,500`).
2. **MVP Scope Alignment:** Replace Future-Phase widgets in Stitch Member Dashboard (QR turnstile, gate check-ins, biometrics, freeze term, trainer booking) with MVP PRD modules (Active Membership Card, Remaining Days, Payment History summary, Profile & Renewal CTAs).
3. **Responsive Coverage:** Add mobile navigation & drawer layouts across all pages (320px–1440px+), since all 12 Stitch screen exports are desktop-only.
4. **Asset Reliability:** Replace external `lh3.googleusercontent.com` image URLs with local optimized assets / Cloudinary URLs.

---

## 3. Complete UI & Page Inventory (Verified Against Stitch Exports)

### A. Stitch Export Folder Mapping (`13/13` Folders Verified)
| Stitch Export Folder | Assets Present | Mapped Target | Status |
|---|---|---|---|
| `aura_gym` | `DESIGN.md` | Design tokens, typography & component specs | Baseline System |
| `aura_gym_home` | `code.html`, `screen.png` | `/` (Home Page) | Existing Design |
| `aura_gym_membership_plans` | `code.html`, `screen.png` | `/plans` (Membership Plans) | Existing Design |
| `aura_gym_member_login` | `code.html`, `screen.png` | `/login` (Login) | Existing Design |
| `aura_gym_create_account` | `code.html`, `screen.png` | `/register` (Register) | Existing Design |
| `aura_gym_password_recovery` | `code.html`, `screen.png` | `/forgot-password` (Forgot Password) | Existing Design |
| `aura_gym_membership_checkout` | `code.html`, `screen.png` | `/checkout/:planSlug` (Checkout) | Existing Design |
| `aura_gym_payment_success` | `code.html`, `screen.png` | `/payment/success` (Payment Success) | Existing Design |
| `aura_gym_payment_failed` | `code.html`, `screen.png` | `/payment/failed` (Payment Failed) | Existing Design |
| `aura_gym_member_dashboard` | `code.html`, `screen.png` | `/dashboard` (Member Overview) | Existing Design *(adapt to MVP)* |
| `aura_gym_admin_dashboard` | `code.html`, `screen.png` | `/admin` (Admin Overview) | Existing Design *(fix nav/KPI)* |
| `aura_gym_members_management` | `code.html`, `screen.png` | `/admin/members` & Dossier Drawer | Existing Design |
| `aura_gym_payments_management` | `code.html`, `screen.png` | `/admin/payments` (Payments Mgmt) | Existing Design |

### B. Complete Implementation Pages & Missing Design Status

#### 1. Public Pages
- `/` — **Home** *(Stitch: `aura_gym_home`)*
- `/about` — **About Us** *(New UI — Missing in Stitch)*
- `/services` — **Services & Training Protocols** *(New UI — Missing in Stitch; linked in Stitch Home navbar)*
- `/plans` — **Membership Plans** *(Stitch: `aura_gym_membership_plans`)*
- `/trainers` — **Trainers** *(New UI — Missing in Stitch)*
- `/gallery` — **Gallery / Facilities** *(New UI — Missing in Stitch)*
- `/contact` — **Contact Us** *(New UI — Missing in Stitch)*
- `/faq` — **Frequently Asked Questions** *(New UI — Missing in Stitch; linked in Stitch Home navbar)*

#### 2. Authentication Pages
- `/login` — **Login** *(Stitch: `aura_gym_member_login`)*
- `/register` — **Register** *(Stitch: `aura_gym_create_account`)*
- `/forgot-password` — **Forgot Password** *(Stitch: `aura_gym_password_recovery`)*
- `/reset-password/:token` — **Reset Password** *(New UI — Missing in Stitch)*
- `/verify-email/:token` — **Verify Email** *(New UI — Missing in Stitch)*

#### 3. Checkout & Payment Result Pages *(Member Protected)*
- `/checkout/:planSlug` — **Checkout** *(Stitch: `aura_gym_membership_checkout`)*
- `/payment/success` — **Payment Success** *(Stitch: `aura_gym_payment_success`)*
- `/payment/failed` — **Payment Failed** *(Stitch: `aura_gym_payment_failed`)*

#### 4. Member Dashboard Pages *(Member Protected, `noindex`)*
- `/dashboard` — **Dashboard Overview** *(Stitch: `aura_gym_member_dashboard` adapted to MVP)*
- `/dashboard/membership` — **My Membership** *(New UI — Missing in Stitch)*
- `/dashboard/history` — **Membership History** *(New UI — Missing in Stitch)*
- `/dashboard/payments` — **Payment History & Receipts** *(New UI — Missing in Stitch)*
- `/dashboard/profile` — **My Profile** *(New UI — Missing in Stitch)*
- `/dashboard/security` — **Change Password** *(New UI — Missing in Stitch)*

#### 5. Admin Dashboard Pages *(Admin Protected, `noindex`)*
- `/admin` — **Admin Overview** *(Stitch: `aura_gym_admin_dashboard`)*
- `/admin/members` — **Members Management** *(Stitch: `aura_gym_members_management`)*
- `/admin/members/:id` — **Member Details** *(Expanded Stitch Dossier — New full-page view)*
- `/admin/memberships` — **Memberships Management** *(New UI — Missing in Stitch)*
- `/admin/plans` — **Membership Plans Management** *(New UI — Missing in Stitch)*
- `/admin/payments` — **Payments Management + CSV Export** *(Stitch: `aura_gym_payments_management`)*
- `/admin/trainers` — **Trainers Management** *(New UI — Missing in Stitch)*
- `/admin/gallery` — **Gallery Management** *(New UI — Missing in Stitch)*
- `/admin/messages` — **Contact Messages** *(New UI — Missing in Stitch)*
- `/admin/content` — **Website Content Management** *(New UI — Missing in Stitch)*
- `/admin/settings` — **Website Settings & Email Notifications** *(New UI — Missing in Stitch)*

### C. Required UI States & Error Handling Standards
Every interactive page and data view must implement consistent, reusable state handling:
1. **API Loading:** Skeleton placeholders for cards/tables/charts and disabled button spinners during mutations (preventing duplicate submissions).
2. **API Failure:** Inline `ErrorBanner` with retry callback + non-intrusive toast notifications; never silently fail or break layout.
3. **Unauthorized Access (`403` / Role Mismatch):** Dedicated `Unauthorized` fallback / safe role-based redirect (`member` accessing `/admin/*` → `/dashboard`; `guest` accessing protected route → `/login?redirect=...`).
4. **Session Expiry (`401`):** Axios response interceptor clears client auth context, displays "Your session has expired. Please sign in again", and preserves the return URL.
5. **Empty Lists:** Dedicated `EmptyState` component with icon, explanation, and primary action (e.g., no memberships → "Browse Plans", no search matches → "Clear Filters").
6. **Form Validation:** React Hook Form + Zod client validation with field-level errors, plus backend `400`/`422` error mapping directly onto form fields.
7. **Payment Verification Pending:** Dedicated pending/reconciling UI state after Razorpay Checkout completion or modal close—polls verification/payment status safely so users see real-time confirmation without premature success or duplicate payment attempts.

---

## 4. Standardized Statuses, Refund Scope & Email Notifications

### A. Consistent Status Enums (Frontend, Backend, Mongoose & Admin)
- **Payment Statuses (`paymentStatus`):**
  - `Created` — Razorpay order initialized on backend, checkout not yet completed.
  - `Pending` — Checkout submitted/awaiting signature verification or webhook confirmation.
  - `Paid` — Signature or webhook verified; membership activated.
  - `Failed` — Payment attempt failed, declined, or signature verification rejected.
  - `Refunded` — Full refund confirmed via Razorpay webhook (`Partially Refunded` also supported in schema enum per PRD 10.3 if a partial refund webhook arrives).
- **Membership Statuses (`status`):**
  - `Pending` — Order created, awaiting verified payment (never grants active access).
  - `Active` — Verified payment; current server time (`Asia/Kolkata`) is within `[startDate, endDate]`.
  - `Expired` — Current server time is past `endDate`.
  - `Cancelled` — Membership cancelled/revoked (e.g., following a verified full refund or admin cancellation).
- **Contact Message Statuses (`status`):** `New`, `Read`, `Resolved`.

### B. Refund Functionality Scope (Clarified)
- **MVP Scope (Tracking & Reconciliation Only):**
  - Store `refundDetails` (`refundId`, `amount`, `status`, `reason`, `refundedAt`) on `Payment` per PRD 12.4.
  - Listen for Razorpay refund webhooks (`refund.created`, `refund.processed`) via `POST /api/payments/webhook` (idempotent via `WebhookEvents`).
  - On verified full refund, update `Payment.paymentStatus` to `Refunded`, transition the linked `Membership.status` to `Cancelled`, and record an `AuditLog` entry.
  - Display refund details in Admin Payments Management and Member Payment History.
- **Future Scope (Out of MVP):**
  - Admin-initiated refunds directly from the Aura Gym dashboard via Razorpay Refunds API (PRD Section 13.4 defines read-only admin payment endpoints without a refund initiation route; refunds are initiated in the Razorpay Dashboard and synced via webhook).

### C. Email Notification Requirements
Implemented via `server/services/emailService.js` using configurable SMTP credentials (`EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASSWORD`, `EMAIL_FROM`) and notification settings in `WebsiteSettings`:
1. **Email Verification:** Sent on registration (optional/configurable enforcement for production) and when a member updates their email address.
2. **Forgot & Reset Password Emails:** Sent with a short-lived, single-use reset link + security notice.
3. **Contact Form Notifications:** Confirmation/admin alert sent to configured gym notification email when a visitor submits `/contact` (non-blocking if SMTP is unconfigured in dev).
4. **Successful Payment Notification:** Email receipt summary (Transaction ID, Razorpay Payment/Order ID, amount in `₹`, plan name, date).
5. **Membership Activation Notification:** Welcome/renewal confirmation with `membershipId`, plan snapshot, `startDate`, and `endDate` (`Asia/Kolkata`).
6. **Membership Expiry Reminders:** Scheduled daily job (`server/jobs/expiryJob.js`) checking memberships expiring soon (e.g., 7 days and 1 day remaining in `Asia/Kolkata`) and emailing renewal reminders (deduplicated so a member isn't emailed twice for the same threshold).
7. **Configurable Notification Settings:** Admin can configure contact notification recipient email and toggle optional notification channels in `/admin/settings`.

---

## 5. Authentication & Security Architecture

1. **Secure `httpOnly` Cookie Strategy:**
   - Issue signed JWT (`JWT_EXPIRES_IN=1d`) in `httpOnly: true`, `secure: NODE_ENV === 'production'`, `sameSite: NODE_ENV === 'production' ? 'none' : 'lax'`, `path: '/'`.
   - Clear cookie cleanly on `POST /api/auth/logout`.
2. **CSRF Protection for Cookie Auth:**
   - Enforce `Origin` / `Referer` validation against `CLIENT_URL` plus double-submit CSRF token cookie + `X-CSRF-Token` header (or custom anti-CSRF request header verified on all state-changing routes `POST`, `PUT`, `PATCH`, `DELETE`, excluding `POST /api/payments/webhook` which is authenticated via Razorpay HMAC signature).
3. **CORS Credentials Configuration:**
   - Strict origin allowlist (`CLIENT_URL`), `credentials: true`, explicit allowed headers (`Content-Type`, `X-CSRF-Token`), and `app.set('trust proxy', 1)` in production.
4. **Rate Limiting & Brute-Force Protection:**
   - Dedicated `express-rate-limit` policies on `POST /api/auth/login`, `POST /api/auth/register`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, and `POST /api/contact`.
5. **Password Reset Token Security:**
   - Generate 32-byte cryptographically random token (`crypto.randomBytes(32).toString('hex')`); store only its SHA-256 hash in `PasswordResetTokens` with a short expiry (e.g., 15–30 minutes) and `usedAt` timestamp.
   - Single-use enforcement: reject expired or already-used tokens, mark used atomically on reset, and return generic non-enumerating responses from `/forgot-password`.
6. **Authorization & Ownership Guards:**
   - `authMiddleware` verifies JWT and confirms `user.isActive === true` in MongoDB.
   - `roleMiddleware('admin')` enforces admin-only access server-side on all `/api/admin/*` routes.
   - Member endpoints scope all queries strictly to `req.user._id`.

---

## 6. Verified PRD Database Models & API Endpoints

### A. Mongoose Models (`11` Collections — PRD Section 12)
1. **`Users`**: `name`, `email` (unique), `phone`, `passwordHash`, `role` (`member`/`admin`), `profileImage`, `isEmailVerified`, `isActive`, timestamps.
2. **`MembershipPlans`**: `name`, `slug` (unique), `durationMonths`, `price`, `currency`, `benefits`, `isPopular`, `isActive`, timestamps *(plus optional promotional label/discount text per PRD 6.3/11.3)*.
3. **`Memberships`**: `membershipId` (unique), `userId`, `planId`, `planSnapshot`, `amountPaid`, `currency`, `startDate`, `endDate`, `status` (`Pending`/`Active`/`Expired`/`Cancelled`), `paymentId`, timestamps.
4. **`Payments`**: `userId`, `membershipId`, `planId`, `planSnapshot`, `amount`, `currency`, `razorpayOrderId` (unique), `razorpayPaymentId` (unique sparse), `paymentStatus` (`Created`/`Pending`/`Paid`/`Failed`/`Refunded`/`Partially Refunded`), `paymentMethod`, `verifiedAt`, `refundDetails`, timestamps.
5. **`Trainers`**: `name`, `image`, `specialization`, `experienceYears`, `description`, `socialLinks`, `isActive`, timestamps.
6. **`Gallery`**: `imageUrl`, `caption`, `displayOrder`, `isPublished`, timestamps.
7. **`ContactMessages`**: `name`, `email`, `phone`, `subject`, `message`, `status` (`New`/`Read`/`Resolved`), timestamps.
8. **`WebsiteSettings`**: `gymName`, `logo`, `heroTitle`, `heroSubtitle`, `address`, `phone`, `email`, `openingHours`, `socialLinks`, `footerContent`, `updatedAt` *(extended cleanly per PRD 11.8 for heroImages, ctaText, aboutContent, facilities, testimonials, faqItems, and email notification preferences)*.
9. **`PasswordResetTokens`**: `userId`, `tokenHash`, `expiresAt`, `usedAt`, `createdAt` (TTL index).
10. **`WebhookEvents`**: `eventId` (unique), `eventType`, `payloadHash`, `processedAt`, `status`.
11. **`AuditLogs`**: `actorId`, `action`, `targetType`, `targetId`, `changes`, `ipAddress`, `createdAt`.

### B. REST API Endpoints (PRD Section 13)
- **Health (Infra):** `GET /api/health`
- **Auth (PRD 13.1):** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `POST /api/auth/verify-email` *(plus `GET /api/auth/csrf-token` for CSRF setup, and `PATCH /api/auth/profile` & `PATCH /api/auth/change-password` required by PRD Section 8)*
- **Plans (PRD 13.2):** `GET /api/plans`, `GET /api/plans/:id`, Admin: `POST /api/admin/plans`, `PUT /api/admin/plans/:id`, `PATCH /api/admin/plans/:id/status`, `DELETE /api/admin/plans/:id`
- **Memberships (PRD 13.3):** `GET /api/memberships/my`, `GET /api/memberships/history`, Admin: `GET /api/admin/memberships`, `GET /api/admin/memberships/:id`
- **Payments (PRD 13.4):** `POST /api/payments/create-order`, `POST /api/payments/verify`, `POST /api/payments/webhook`, `GET /api/payments/my-history`, Admin: `GET /api/admin/payments`, `GET /api/admin/payments/:id`
- **Admin Core (PRD 13.5):** `GET /api/admin/dashboard`, `GET /api/admin/users`, `GET /api/admin/users/:id`, `PATCH /api/admin/users/:id`, `PATCH /api/admin/users/:id/status`, `GET /api/admin/revenue`
- **Trainers (PRD 13.6):** `GET /api/trainers`, Admin: `GET /api/admin/trainers`, `POST /api/admin/trainers`, `PUT /api/admin/trainers/:id`, `DELETE /api/admin/trainers/:id`
- **Gallery (PRD 13.7):** `GET /api/gallery`, Admin: `GET /api/admin/gallery`, `POST /api/admin/gallery`, `PUT /api/admin/gallery/:id`, `DELETE /api/admin/gallery/:id`
- **Contact (PRD 13.8):** `POST /api/contact`, Admin: `GET /api/admin/messages`, `GET /api/admin/messages/:id`, `PATCH /api/admin/messages/:id`, `DELETE /api/admin/messages/:id`
- **Website Settings (PRD 13.9):** `GET /api/settings/public`, Admin: `GET /api/admin/settings`, `PUT /api/admin/settings`

---

## 7. Target Project Structure

```text
AuraGym/
├── PRD.md
├── IMPLEMENTATION_PLAN.md
├── design-preference/
├── .gitignore
├── client/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── .env.example
│   ├── public/ (robots.txt, sitemap.xml)
│   └── src/
│       ├── assets/
│       ├── components/ (common, layout, forms, membership, dashboard, admin)
│       ├── layouts/ (PublicLayout, AuthLayout, MemberLayout, AdminLayout)
│       ├── pages/ (public, auth, user, admin)
│       ├── routes/ (AppRoutes, ProtectedRoute, AdminRoute)
│       ├── context/ (AuthContext, SettingsContext, ToastContext)
│       ├── hooks/
│       ├── services/
│       ├── utils/
│       ├── validations/
│       ├── App.jsx
│       └── main.jsx
└── server/
    ├── package.json
    ├── .env.example
    ├── server.js
    ├── app.js
    ├── config/ (env.js, db.js, razorpay.js, cloudinary.js)
    ├── models/ (11 Mongoose models)
    ├── controllers/
    ├── services/ (membershipService.js, paymentService.js, emailService.js, auditService.js)
    ├── routes/
    ├── middleware/ (authMiddleware.js, roleMiddleware.js, csrfMiddleware.js, validateMiddleware.js, rateLimiter.js, errorMiddleware.js)
    ├── validators/
    ├── webhooks/
    ├── jobs/ (expiryJob.js)
    ├── scripts/ (seedAdmin.js, seedPlans.js, seedSettings.js)
    └── utils/
```

---

## 8. Phase-Wise Implementation Roadmap

### Phase 1 — Project Setup
- [ ] Create root `.gitignore` and initialize Git checkpoints.
- [ ] Scaffold `client/` with Vite + React + Tailwind CSS + React Router + Axios + React Hook Form + Zod + Lucide React.
- [ ] Scaffold `server/` with Express + Mongoose + dotenv + cors + helmet + express-rate-limit + cookie-parser + bcrypt + jsonwebtoken + razorpay + nodemailer + zod.
- [ ] Create `client/.env.example` and `server/.env.example` + startup env validator (`server/config/env.js`).
- [ ] Verify dev servers boot cleanly (`GET /api/health` + Vite app).

### Phase 2 — Design System & Reusable Components
- [ ] Configure Tailwind theme (`#101010`, `#181818`/`#1B1B1B`, `#1F1F1F`, `#252525`, `#303030`, `#E53935`, `Manrope`, `Inter`).
- [ ] Build reusable `common/` components: `Button`, `Card`, `Input`, `Textarea`, `Select`, `Checkbox`, `Badge`, `Modal`, `Drawer`, `DataTable`, `Pagination`, `SearchFilterBar`, `Loader`/`Skeleton`, `EmptyState`, `ErrorBanner`, `UnauthorizedState`, `Toast`.
- [ ] Build layouts: `PublicLayout` (`Navbar` with `/services` & `/faq` + mobile menu + `Footer`), `AuthLayout`, `MemberLayout` (responsive drawer sidebar), `AdminLayout` (responsive drawer sidebar).

### Phase 3 — Public Website Frontend
- [ ] Implement Home (`/`) matching `aura_gym_home` layout & responsive breakpoints.
- [ ] Implement Membership Plans (`/plans`) matching `aura_gym_membership_plans` with comparison table.
- [ ] Implement About Us (`/about`), Services (`/services`), Trainers (`/trainers`), Gallery (`/gallery`), Contact (`/contact`), and FAQ (`/faq`) with Zod form validation & all UI states.
- [ ] Add `SeoHead` metadata (`title`, `description`, Open Graph, canonical) + semantic HTML.

### Phase 4 — Authentication (Frontend & Security Flows)
- [ ] Implement `AuthContext` (`user`, `loading`, `login`, `register`, `logout`, `refreshMe`) and Axios CSRF + `401` session-expiry interceptors.
- [ ] Build Login, Register, Forgot Password, Reset Password, and Verify Email pages with RHF + Zod.
- [ ] Build `ProtectedRoute` and `AdminRoute` with loading, unauthorized, and redirect handling.

### Phase 5 — Member Dashboard Frontend
- [ ] Build Overview (`/dashboard`) with active membership card, remaining days ring, recent payment, and quick actions (removing Stitch future-phase telemetry).
- [ ] Build My Membership (`/dashboard/membership`), Membership History (`/dashboard/history`), Payment History (`/dashboard/payments`) with printable receipt modal.
- [ ] Build My Profile (`/dashboard/profile`) and Change Password (`/dashboard/security`).
- [ ] Build Checkout (`/checkout/:planSlug`), Payment Verification Pending state, Payment Success (`/payment/success`), and Payment Failed (`/payment/failed`).

### Phase 6 — Admin Dashboard Frontend
- [ ] Build Admin Overview (`/admin`) with non-clipping responsive KPI cards, monthly revenue chart, plan distribution chart, recent members/payments, and unread messages summary.
- [ ] Build Members Management (`/admin/members`) + Member Details (`/admin/members/:id`).
- [ ] Build Memberships Management (`/admin/memberships`) and Membership Plans Management (`/admin/plans`).
- [ ] Build Payments Management (`/admin/payments`) with search, status filters (including `Refunded`), refund details view, and CSV export.
- [ ] Build Trainers (`/admin/trainers`), Gallery (`/admin/gallery`), Contact Messages (`/admin/messages`), Content (`/admin/content`), and Settings (`/admin/settings` including notification email configuration).

### Phase 7 — Backend APIs, Auth Security & Email Service
- [ ] Build centralized `ApiError`, `ApiResponse`, `asyncHandler`, and `errorMiddleware`.
- [ ] Implement `authMiddleware`, `roleMiddleware('admin')`, `csrfMiddleware`, CORS credentials config, Zod `validateMiddleware`, and route-specific `rateLimiter`s.
- [ ] Implement `emailService.js` for verification, password reset, contact notifications, payment confirmation, activation, and expiry reminders.
- [ ] Implement all REST routes per PRD Section 13 + profile/password endpoints for PRD Section 8.

### Phase 8 — MongoDB Integration & Seeding
- [ ] Connect MongoDB Atlas (`server/config/db.js`).
- [ ] Implement all 11 Mongoose models with indexes and standardized status enums.
- [ ] Write idempotent seed scripts (`seedPlans.js` for ₹999 / ₹4,999 / ₹8,999, `seedAdmin.js`, `seedSettings.js`).
- [ ] Wire all Public, Member, and Admin frontend services to live MongoDB-backed APIs.

### Phase 9 — Membership Business Logic & Expiry Jobs
- [ ] Implement `Asia/Kolkata` calendar-month end-date calculation (clamping month-end dates like Jan 31 safely).
- [ ] Implement renewal queuing: new purchases start after the user's latest `Active` membership `endDate`.
- [ ] Implement `planSnapshot` preservation, server-side status calculation, and `expiryJob.js` (marking `Expired` memberships + sending deduplicated expiry reminder emails).

### Phase 10 — Razorpay Payment Integration
- [ ] Implement `POST /api/payments/create-order` (fetches trusted price from MongoDB `MembershipPlan`, sets `Created`/`Pending` records).
- [ ] Integrate Razorpay Checkout script on frontend `/checkout/:planSlug` with verification-pending handling.
- [ ] Implement `POST /api/payments/verify` (HMAC-SHA256 verification, ownership check, atomic/idempotent activation, confirmation emails).
- [ ] Mount raw-body `POST /api/payments/webhook` before `express.json()` with `WebhookEvent` deduplication, payment capture reconciliation, and refund tracking (`Refunded` + `Cancelled` + `AuditLog`).

### Phase 11 — Testing, Security Hardening & QA
- [ ] Test Auth (register, email verification, duplicate email, login rate limit, CSRF protection, `httpOnly` cookies, session expiry, reset token single-use/expiry, RBAC isolation).
- [ ] Test Membership lifecycle (1/6/12 month IST math, renewal chaining, expiry job, no duplicate activation).
- [ ] Test Razorpay (Test Mode order, success, failure, pending verification, signature tampering rejection, duplicate webhook & refund webhook handling).
- [ ] Test Admin CRUD persistence across page reloads, audit logs, email notifications & CSV export.
- [ ] Audit all 7 UI states and responsive layouts (320px, 375px, 768px, 1024px, 1440px+) for zero horizontal overflow.

### Phase 12 — Production Deployment
- [ ] Configure MongoDB Atlas network/user rules & production URI.
- [ ] Deploy Backend to Render/Railway (`trust proxy`, `sameSite: 'none'`, `secure: true` cookies, production CORS & SMTP).
- [ ] Deploy Frontend to Vercel with `VITE_API_URL` and `VITE_RAZORPAY_KEY_ID`.
- [ ] Configure live Razorpay Webhook URL & verify end-to-end production flow.

---

## 9. Critical Edge Cases & Guardrails

1. **Webhook Raw Body Order:** Register `express.raw({ type: 'application/json' })` for `/api/payments/webhook` *before* `express.json()`.
2. **Idempotency (`/verify` vs. `/webhook`):** Use atomic conditional updates (`paymentStatus !== 'Paid'`) + unique `razorpayPaymentId` / `WebhookEvent.eventId` index to guarantee a payment never creates two memberships.
3. **Zero Trust on Client Inputs:** Ignore `role`, `amount`, `price`, `status`, `startDate`, and `endDate` if sent by the client.
4. **Inactive Account Handling:** `authMiddleware` must verify `user.isActive === true` on every authenticated request.
5. **Immutable Snapshots:** Always copy `planSnapshot` (`name`, `durationMonths`, `price`, `currency`, `benefits`) onto both `Membership` and `Payment` at purchase time.
