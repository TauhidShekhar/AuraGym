# AURA GYM — PRODUCT REQUIREMENTS DOCUMENT (PRD)

**Project Name:** Aura Gym  
**Product Type:** Full-Stack Gym Membership & Management Website  
**PRD Version:** 1.0  
**Date:** December 2026  
**Status:** Ready for Development

---

# 1. PROJECT OVERVIEW

Aura Gym is a premium, modern, full-stack gym website and membership management platform.

The platform will allow visitors to explore gym facilities, trainers, services and membership plans. Users will be able to create accounts, log in, purchase memberships online using Razorpay, view membership status, track expiry dates, access payment history and manage their profiles.

The platform will also include a secure admin dashboard where administrators can manage members, memberships, plans, pricing, payments, trainers, gallery, website content and contact messages.

The application must be responsive, secure, scalable, user-friendly and professionally designed.

---

# 2. PRODUCT VISION

Build a premium digital platform for Aura Gym that simplifies gym membership management, online membership purchases, member tracking, payment processing and gym administration.

## Primary Goals

- Create a professional digital brand for Aura Gym.
- Build a premium and modern gym website.
- Provide secure user authentication.
- Allow users to purchase gym memberships online.
- Integrate Razorpay payment gateway.
- Automate membership activation and expiry.
- Provide a personalized member dashboard.
- Provide a complete admin management dashboard.
- Make all pages responsive.
- Maintain secure and persistent database records.
- Build maintainable and scalable application architecture.

---

# 3. TECHNOLOGY STACK

## UI/UX Design
- Google Stitch

## AI Coding Agent
- Google Antigravity

## Frontend
- React.js
- Vite
- Tailwind CSS
- React Router
- Axios
- React Hook Form
- Zod
- Lucide React icons

## Backend
- Node.js
- Express.js
- REST APIs

## Database
- MongoDB Atlas
- Mongoose

## Authentication
- JWT
- bcrypt
- Secure authentication cookies or an appropriate secure token strategy

## Payment Gateway
- Razorpay

## Image Storage
- Cloudinary (optional, recommended for gym gallery and trainer images)

## Version Control
- Git
- GitHub

## Deployment
- Frontend: Vercel
- Backend: Render or Railway
- Database: MongoDB Atlas

Use stable, compatible package versions during implementation.

---

# 4. USER ROLES

The platform will support the following roles:

## 4.1 Guest / Visitor

A visitor who is not logged in.

Permissions:

- View the homepage.
- View About Us page.
- View gym facilities.
- View trainers.
- View gallery.
- View membership plans and prices.
- View contact details.
- Submit contact inquiries.
- Register an account.
- Login.

## 4.2 Registered Member

A logged-in user.

Permissions:

- View member dashboard.
- Update personal profile.
- Change password.
- Purchase membership.
- View current membership.
- View membership start date.
- View membership expiry date.
- View remaining membership days.
- View membership status.
- View previous memberships.
- View payment history.
- Download payment receipts.
- Renew membership.
- Logout.

Members must only be able to access their own personal, membership and payment data.

## 4.3 Administrator

Admin has access to the management dashboard.

Permissions:

- View dashboard analytics.
- Manage members.
- Search and filter users.
- View member profiles.
- View membership history.
- Manage membership plans.
- Update plan prices.
- Enable or disable plans.
- View payments.
- View revenue statistics.
- Manage trainers.
- Manage gallery.
- Manage contact messages.
- Manage website content.
- Manage website settings.

Admin role must never be assigned through public registration.

Admin accounts must be securely created using a seed script or a protected administrative process.

---

# 5. WEBSITE PAGES

## 5.1 Public Pages

- Home Page
- About Us
- Membership Plans
- Trainers
- Gallery / Facilities
- Contact Us
- Login
- Register
- Forgot Password
- Reset Password

## 5.2 Member Dashboard Pages

- Dashboard Overview
- My Membership
- Membership History
- Payment History
- My Profile
- Change Password
- Checkout
- Payment Success / Failure Result

## 5.3 Admin Dashboard Pages

- Admin Overview
- Members Management
- Member Details
- Membership Management
- Membership Plans Management
- Payments Management
- Trainers Management
- Gallery Management
- Contact Messages
- Website Content Management
- Website Settings

---

# 6. PUBLIC WEBSITE REQUIREMENTS

## 6.1 Home Page

Create a premium, modern and visually attractive homepage.

Sections:

1. Navigation bar
2. Hero section
3. Main headline and description
4. Join Now CTA
5. Explore Membership CTA
6. Gym introduction
7. Facilities and equipment highlights
8. Why Choose Aura Gym
9. Trainer section
10. Membership plan preview
11. Testimonials
12. Gallery preview
13. Contact/location section
14. Final CTA
15. Footer

Requirements:

- Display Aura Gym branding.
- Use premium fitness photography.
- CTA buttons must work.
- Membership CTA must navigate to membership page.
- Join Now CTA must navigate to registration or membership flow.
- All sections must be responsive.
- Content should be manageable from the admin dashboard where applicable.

## 6.2 About Us Page

Include:

- Gym introduction.
- Brand story.
- Mission and vision.
- Fitness philosophy.
- Facilities.
- Equipment.
- Gym environment.
- CTA for membership.

## 6.3 Membership Plans Page

Display three membership plans:

### Monthly Membership
- Duration: 1 calendar month

### Half-Yearly Membership
- Duration: 6 calendar months

### Yearly Membership
- Duration: 12 calendar months

Each plan must display:

- Plan name.
- Duration.
- Price.
- Benefits.
- CTA button.
- Popular plan label where applicable.
- Discount information if configured.

Membership prices must be configurable from the admin dashboard.

Initial placeholder prices for UI development:

- Monthly: ₹999
- Half-Yearly: ₹4,999
- Yearly: ₹8,999

These prices are examples only and must be configurable by the admin.

## 6.4 Trainers Page

Display trainer cards with:

- Trainer image.
- Name.
- Specialization.
- Experience.
- Short description.
- Optional social links.

Trainer information must be manageable from admin.

## 6.5 Gallery Page

Display:

- Gym interior.
- Equipment.
- Workout areas.
- Training activities.
- Facilities.

Gallery must support:

- Image upload.
- Caption.
- Display order.
- Publish/unpublish.
- Admin editing.
- Admin deletion.

## 6.6 Contact Page

Display:

- Gym address.
- Phone number.
- Email.
- Opening hours.
- Social media links.
- Location map (when address is configured).
- Contact form.

Contact form fields:

- Full Name
- Email
- Phone (optional)
- Subject
- Message

Requirements:

- Validate all required fields.
- Validate email and phone.
- Prevent spam submissions.
- Save inquiries in MongoDB.
- Show success and error messages.
- Admin can view and manage inquiries.
- Email notification can be added/configured.

---

# 7. AUTHENTICATION SYSTEM

## 7.1 Registration

Registration form fields:

- Full Name
- Email
- Phone Number
- Password
- Confirm Password
- Accept Terms and Privacy Policy

Requirements:

- Email must be unique.
- Password must meet security requirements.
- Password must be hashed using bcrypt.
- Input must be validated on frontend and backend.
- Duplicate registrations must be prevented.
- Role must not be user-selectable.
- New public registrations must receive the member role.
- Provide proper validation messages.
- Provide loading, success and error states.
- Optional email verification should be implemented for production.

## 7.2 Login

Requirements:

- Email and password login.
- Validate credentials.
- Secure authentication.
- Protected routes.
- Role-based access.
- Appropriate login persistence.
- Logout.
- Prevent unauthorized access.
- Rate-limit login attempts.
- Show validation and authentication errors.

## 7.3 Forgot Password

Requirements:

- User can request password reset.
- Generate a secure reset token.
- Token must expire.
- Send reset link by email.
- User can create a new password.
- Reset token must not be reusable.
- Password must be securely hashed.
- Provide appropriate feedback.

## 7.4 Authentication Security

- Use bcrypt password hashing.
- Never store plaintext passwords.
- Never expose JWT secrets.
- Use secure cookie/token configuration.
- Configure appropriate expiration.
- Protect authenticated APIs.
- Implement authorization middleware.
- Validate all incoming requests.
- Prevent unauthorized role changes.
- Implement rate limiting.
- Protect against brute-force attacks.

---

# 8. USER DASHBOARD

Create a premium, responsive member dashboard.

## Dashboard Overview

Display:

- Welcome message.
- Member name.
- Membership status.
- Current membership plan.
- Membership start date.
- Membership expiry date.
- Remaining membership days.
- Membership card.
- Renew Membership CTA.
- Recent payment.
- Payment history shortcut.
- Profile shortcut.

## My Membership Page

Display:

- Membership ID.
- Plan name.
- Amount paid.
- Start date.
- Expiry date.
- Membership status.
- Remaining days.
- Purchase date.
- Payment status.

## Membership History

Display previous membership records.

Each record must include:

- Plan.
- Duration.
- Start date.
- End date.
- Amount paid.
- Status.

## Payment History

Display:

- Transaction ID.
- Razorpay Order ID.
- Razorpay Payment ID.
- Membership plan.
- Amount.
- Payment date.
- Payment status.
- Payment method, when available.
- Receipt/download option.

## Profile

User can:

- View profile.
- Update name.
- Update phone.
- Update profile image (optional).
- Update email with verification if email changes.
- Change password.
- View account creation date.
- Logout.

Users must not be able to modify:

- Role.
- Payment status.
- Membership status.
- Membership expiry.
- Admin privileges.

All user data must persist after refreshing the website.

---

# 9. MEMBERSHIP MANAGEMENT SYSTEM

## 9.1 Membership Plans

The platform will have three primary membership plans:

1. Monthly — 1 month
2. Half-Yearly — 6 months
3. Yearly — 12 months

Admin can:

- Create plans.
- Update plans.
- Change pricing.
- Change benefits.
- Change duration where appropriate.
- Set popular plan.
- Activate/deactivate plans.

Disabled plans must not be available for new purchases.

Historical transactions must preserve the original plan details and amount paid.

## 9.2 Membership Lifecycle

Membership lifecycle:

Plan Selected
→ Payment Order Created
→ Payment Pending
→ Payment Verified
→ Membership Activated
→ Active Membership
→ Expiry
→ Expired
→ Renewal

## 9.3 Membership Statuses

- Pending
- Active
- Expired
- Cancelled

Membership status must be calculated and maintained using backend data and server time.

## 9.4 Membership Rules

- Membership is activated only after payment verification.
- Membership must have a unique membership ID.
- Membership must belong to a user.
- Membership must reference the purchased plan.
- Membership must store the original plan snapshot.
- Membership must store the amount paid.
- Membership must store start date and expiry date.
- Membership must store payment reference.
- Membership history must be preserved.
- Membership expiry must be handled accurately.
- Duplicate membership activation must be prevented.
- Pending payments must never activate membership.
- Membership activation must be idempotent.

## 9.5 Duration Calculation

Use calendar-based duration calculations.

- Monthly = 1 calendar month
- Half-Yearly = 6 calendar months
- Yearly = 12 calendar months

Timezone:

- Asia/Kolkata

Membership dates must be calculated by backend logic.

Expiry boundary must be clearly defined and consistent.

## 9.6 Renewal Policy

Proposed policy:

- If a user has an active membership and purchases another membership, the new membership begins after the existing membership expires.
- If the user has an expired membership, the new membership begins after successful payment according to the membership activation policy.
- Membership records must not overwrite existing memberships.
- Each purchase must create a proper transaction record.
- Membership renewal must be handled consistently.

---

# 10. RAZORPAY PAYMENT INTEGRATION

## 10.1 Payment Flow

1. User selects a membership plan.
2. Frontend sends plan ID to backend.
3. Backend validates the user.
4. Backend retrieves the selected plan from MongoDB.
5. Backend retrieves the actual price from the database.
6. Backend creates a Razorpay order.
7. Backend stores a payment/order record.
8. Frontend opens Razorpay Checkout.
9. User completes payment.
10. Frontend receives payment response.
11. Frontend sends payment details to backend.
12. Backend verifies Razorpay payment signature.
13. Backend verifies order, amount, currency and user.
14. Backend records verified payment.
15. Backend activates membership.
16. User dashboard updates.
17. Webhook is used for payment event reconciliation and confirmation.

## 10.2 Payment Requirements

- Razorpay Test Mode must be implemented first.
- Backend must create Razorpay orders.
- Frontend must never calculate final trusted payment amounts.
- Payment amount must be retrieved from MongoDB.
- Payment signature must be verified on backend.
- Razorpay webhook signature must be verified.
- Payment records must be stored in MongoDB.
- Payment history must be available to members.
- Payment history must be available to admin.
- Payment status must be tracked.
- Membership activation must happen only after verified payment.
- Duplicate webhook processing must be prevented.
- Duplicate payment verification must not create duplicate memberships.
- Failed payments must not activate membership.
- Payment records must preserve transaction details.
- Refunds must be tracked where supported.
- Payment receipts should be available.
- Payment processing must be idempotent.

## 10.3 Payment Statuses

- Created
- Pending
- Paid
- Failed
- Refunded
- Partially Refunded

## 10.4 Payment Security

- Razorpay Key ID can be exposed to frontend as required.
- Razorpay Key Secret must remain backend-only.
- Webhook secret must remain backend-only.
- Never trust frontend payment success.
- Verify Razorpay signatures server-side.
- Validate payment amount.
- Validate order ID.
- Validate user ownership.
- Validate selected plan.
- Use HTTPS in production.
- Protect against duplicate processing.
- Keep payment audit records.

---

# 11. ADMIN DASHBOARD

Create a separate, protected admin dashboard.

## 11.1 Dashboard Overview

Display:

- Total registered users.
- Total members.
- Active memberships.
- Expired memberships.
- Pending memberships.
- Successful payments.
- Failed payments.
- Total revenue.
- Recent members.
- Recent payments.
- Membership plan distribution.
- Monthly revenue chart.
- Membership status chart.

All dashboard analytics must be derived from database data, not hardcoded values.

## 11.2 Members Management

Admin can:

- View all members.
- Search by name.
- Search by email.
- Search by phone.
- Filter by membership status.
- Filter by plan.
- Filter by date.
- View member details.
- View member profile.
- View membership history.
- View payment history.
- View current membership.
- Update permitted member information.
- Deactivate accounts where appropriate.

Use pagination for large member lists.

## 11.3 Membership Plans Management

Admin can:

- Create membership plans.
- Edit plans.
- Update plan name.
- Update duration.
- Update price.
- Update benefits.
- Add promotional labels.
- Mark popular plan.
- Activate plans.
- Deactivate plans.
- View plan purchase history.

Plan price changes must not alter previous payment records.

## 11.4 Payment Management

Admin can:

- View all payments.
- Search by user.
- Search by order ID.
- Search by payment ID.
- Filter by payment status.
- Filter by date.
- View payment amount.
- View membership plan.
- View user details.
- View payment transaction details.
- View refunds where applicable.
- Export payment data to CSV.

## 11.5 Trainer Management

Admin can:

- Add trainers.
- Edit trainers.
- Delete or deactivate trainers.
- Upload trainer images.
- Add name.
- Add specialization.
- Add experience.
- Add description.
- Add social links.
- Publish/unpublish trainer profiles.

## 11.6 Gallery Management

Admin can:

- Upload images.
- Add captions.
- Edit captions.
- Delete images.
- Set display order.
- Publish/unpublish images.

## 11.7 Contact Messages

Admin can:

- View all contact submissions.
- View sender name.
- View email.
- View phone.
- View subject.
- View message.
- Mark messages as read.
- Mark messages as resolved.
- Delete spam messages.

## 11.8 Website Content Management

Admin should be able to manage website content without modifying source code.

Manage:

- Hero title.
- Hero subtitle.
- Hero images.
- CTA text.
- About content.
- Facilities.
- Trainers.
- Gallery.
- Testimonials.
- Contact details.
- Address.
- Phone.
- Email.
- Opening hours.
- Social links.
- Footer content.

All changes must persist in MongoDB and remain after page refresh.

---

# 12. DATABASE STRUCTURE

Use MongoDB Atlas and Mongoose.

Create separate models/collections for:

- Users
- MembershipPlans
- Memberships
- Payments
- Trainers
- Gallery
- ContactMessages
- WebsiteSettings
- PasswordResetTokens (if required)
- WebhookEvents (for idempotency)
- AuditLogs (for sensitive administrative actions)

## 12.1 User Model

Fields:

- name
- email
- phone
- passwordHash
- role: member/admin
- profileImage
- isEmailVerified
- isActive
- createdAt
- updatedAt

Requirements:

- Unique email index.
- Password must be hashed.
- Never store plaintext password.
- Role must be protected.

## 12.2 Membership Plan Model

Fields:

- name
- slug
- durationMonths
- price
- currency
- benefits
- isPopular
- isActive
- createdAt
- updatedAt

## 12.3 Membership Model

Fields:

- membershipId
- userId
- planId
- planSnapshot
- amountPaid
- currency
- startDate
- endDate
- status
- paymentId
- createdAt
- updatedAt

## 12.4 Payment Model

Fields:

- userId
- membershipId
- planId
- planSnapshot
- amount
- currency
- razorpayOrderId
- razorpayPaymentId
- paymentStatus
- paymentMethod
- verifiedAt
- refundDetails
- createdAt
- updatedAt

## 12.5 Trainer Model

Fields:

- name
- image
- specialization
- experienceYears
- description
- socialLinks
- isActive
- createdAt
- updatedAt

## 12.6 Gallery Model

Fields:

- imageUrl
- caption
- displayOrder
- isPublished
- createdAt
- updatedAt

## 12.7 Contact Message Model

Fields:

- name
- email
- phone
- subject
- message
- status
- createdAt
- updatedAt

Contact status:

- New
- Read
- Resolved

## 12.8 Website Settings Model

Fields:

- gymName
- logo
- heroTitle
- heroSubtitle
- address
- phone
- email
- openingHours
- socialLinks
- footerContent
- updatedAt

---

# 13. API REQUIREMENTS

All APIs must use a consistent JSON response format.

Implement centralized error handling, validation and appropriate HTTP status codes.

## 13.1 Authentication APIs

POST /api/auth/register
POST /api/auth/login
POST /api/auth/logout
GET /api/auth/me
POST /api/auth/forgot-password
POST /api/auth/reset-password
POST /api/auth/verify-email

## 13.2 Membership Plans APIs

GET /api/plans
GET /api/plans/:id

Admin:

POST /api/admin/plans
PUT /api/admin/plans/:id
PATCH /api/admin/plans/:id/status
DELETE /api/admin/plans/:id

## 13.3 Membership APIs

GET /api/memberships/my
GET /api/memberships/history

Admin:

GET /api/admin/memberships
GET /api/admin/memberships/:id

## 13.4 Payment APIs

POST /api/payments/create-order
POST /api/payments/verify
POST /api/payments/webhook
GET /api/payments/my-history

Admin:

GET /api/admin/payments
GET /api/admin/payments/:id

## 13.5 Admin APIs

GET /api/admin/dashboard
GET /api/admin/users
GET /api/admin/users/:id
PATCH /api/admin/users/:id
PATCH /api/admin/users/:id/status
GET /api/admin/revenue

## 13.6 Trainers APIs

GET /api/trainers

Admin:

GET /api/admin/trainers
POST /api/admin/trainers
PUT /api/admin/trainers/:id
DELETE /api/admin/trainers/:id

## 13.7 Gallery APIs

GET /api/gallery

Admin:

GET /api/admin/gallery
POST /api/admin/gallery
PUT /api/admin/gallery/:id
DELETE /api/admin/gallery/:id

## 13.8 Contact APIs

POST /api/contact

Admin:

GET /api/admin/messages
GET /api/admin/messages/:id
PATCH /api/admin/messages/:id
DELETE /api/admin/messages/:id

## 13.9 Website Settings APIs

GET /api/settings/public

Admin:

GET /api/admin/settings
PUT /api/admin/settings

---

# 14. UI/UX DESIGN REQUIREMENTS

## 14.1 Brand Identity

Brand: Aura Gym

Design style:

- Premium.
- Modern.
- Powerful.
- Minimal.
- Professional.
- Fitness-oriented.

## 14.2 Color Palette

Primary Background: #101010
Secondary Background: #1B1B1B
Accent Red: #E53935
Primary Text: #FFFFFF
Secondary Text: #A1A1A1

Typography:

- Inter
- Manrope

## 14.3 Design Guidelines

- Premium dark fitness theme.
- Strong visual hierarchy.
- Clean spacing.
- Bold typography.
- Fitness photography.
- Modern cards.
- Consistent buttons.
- Consistent forms.
- Smooth and subtle animations.
- Responsive navigation.
- Professional dashboard layouts.
- Accessible contrast.
- Avoid clutter.
- Avoid excessive animations.
- Avoid generic template appearance.
- Use reusable components.
- Maintain a consistent design system.

## 14.4 Responsive Design

Support:

- Small Mobile: 320px–375px
- Mobile: 376px–767px
- Tablet: 768px–1023px
- Laptop: 1024px–1439px
- Desktop: 1440px and above

Requirements:

- No horizontal overflow.
- Mobile-friendly navigation.
- Responsive pricing cards.
- Responsive dashboard navigation.
- Responsive tables.
- Responsive forms.
- Responsive images.
- Touch-friendly buttons.
- Proper spacing on all screen sizes.

---

# 15. NON-FUNCTIONAL REQUIREMENTS

## 15.1 Security

- HTTPS in production.
- bcrypt password hashing.
- Secure authentication.
- JWT expiration.
- Secure cookie strategy where applicable.
- Role-based authorization.
- Input validation.
- Input sanitization.
- Rate limiting.
- CORS configuration.
- Protection against injection attacks.
- Protection against brute-force login attempts.
- Secure payment verification.
- Razorpay webhook signature verification.
- Secrets stored in environment variables.
- Never expose MongoDB credentials.
- Never expose Razorpay secret.
- Never expose JWT secret.
- Users must only access their own data.
- Admin APIs must be protected.
- Audit sensitive admin operations.
- Do not store card credentials.

## 15.2 Performance

- Optimize images.
- Lazy-load noncritical images.
- Paginate member and payment records.
- Use database indexes.
- Avoid unnecessary API requests.
- Avoid unnecessary React re-renders.
- Optimize API responses.
- Use production builds.
- Keep dependencies reasonable.

## 15.3 Reliability

- Centralized error handling.
- Persistent database storage.
- No data loss after refresh.
- Payment idempotency.
- Membership activation idempotency.
- Webhook retry handling.
- Proper database connection handling.
- Logging for important events.
- Production backup strategy.

## 15.4 Accessibility

- Semantic HTML.
- Accessible contrast.
- Keyboard navigation.
- Form labels.
- Focus states.
- Alt text.
- Accessible validation messages.
- Screen-reader-friendly controls.

## 15.5 SEO

Public pages must support:

- Page titles.
- Meta descriptions.
- Canonical URLs.
- Open Graph metadata.
- Sitemap.
- Robots.txt.
- Image alt text.
- Structured data where applicable.
- Optimized page performance.
- Semantic HTML.

User and admin dashboards must not be indexed by search engines.

---

# 16. FRONTEND PROJECT STRUCTURE

Recommended structure:

client/

src/

- assets/
- components/
  - common/
  - layout/
  - forms/
  - membership/
  - dashboard/
  - admin/
- layouts/
- pages/
  - public/
  - auth/
  - user/
  - admin/
- routes/
- services/
- hooks/
- context/
- utils/
- validations/
- App.jsx
- main.jsx

Use reusable components.

Keep API calls in service files.

Keep authentication state centralized.

Use protected routes for member pages.

Use admin-protected routes for admin pages.

Use proper loading, error, success and empty states.

---

# 17. BACKEND PROJECT STRUCTURE

Recommended structure:

server/

- config/
- controllers/
- middleware/
- models/
- routes/
- services/
- validators/
- utils/
- jobs/
- webhooks/
- server.js
- app.js

Responsibilities:

Controllers:
- Handle request and response.

Services:
- Business logic.
- Membership calculations.
- Payment processing.
- Membership activation.

Models:
- MongoDB schemas.

Middleware:
- Authentication.
- Authorization.
- Validation.
- Rate limiting.
- Error handling.

Routes:
- API endpoint definitions.

Validators:
- Request validation schemas.

Config:
- Database.
- Environment.
- Razorpay configuration.

---

# 18. ENVIRONMENT VARIABLES

Backend .env example:

PORT=5000
NODE_ENV=development

MONGODB_URI=your_mongodb_connection_string

JWT_SECRET=your_secure_random_secret
JWT_EXPIRES_IN=1d

CLIENT_URL=http://localhost:5173

RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret

Optional:

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

EMAIL_HOST=
EMAIL_PORT=
EMAIL_USER=
EMAIL_PASSWORD=
EMAIL_FROM=

Requirements:

- Never commit .env.
- Add .env to .gitignore.
- Use .env.example without real secrets.
- Never expose secret keys to frontend.
- Validate required environment variables on startup.

---

# 19. ADMIN SECURITY

- Admin routes must require authentication.
- Admin routes must require admin role.
- Public registration must always create member accounts.
- Admin role cannot be assigned through frontend.
- Admin account must be provisioned securely.
- Admin changes must be logged where appropriate.
- Sensitive actions must be protected.
- Admin dashboard must not be accessible to regular members.
- Backend authorization must be implemented, not just frontend route hiding.

---

# 20. TESTING REQUIREMENTS

## Authentication Testing

- Registration works.
- Duplicate email is prevented.
- Password is hashed.
- Login works.
- Incorrect password is handled.
- Logout works.
- Forgot password works.
- Reset password works.
- Protected routes work.
- Admin routes are protected.
- Unauthorized users cannot access other users' data.

## Membership Testing

- Monthly plan purchase works.
- Half-yearly plan purchase works.
- Yearly plan purchase works.
- Start date is correct.
- Expiry date is correct.
- Active membership status is correct.
- Expired membership status is correct.
- Renewal policy works.
- Membership history is preserved.
- Duplicate activation is prevented.

## Payment Testing

- Razorpay test mode works.
- Order creation works.
- Checkout opens.
- Successful payment works.
- Failed payment works.
- Signature verification works.
- Webhook verification works.
- Duplicate webhook is handled.
- Payment history is accurate.
- Payment amount is validated.
- Membership activates only after verification.
- No duplicate memberships are created.

## Admin Testing

- Admin dashboard loads.
- Dashboard analytics are correct.
- Members list works.
- Member search works.
- Member filters work.
- Plan creation works.
- Plan updates work.
- Price updates work.
- Plan deactivation works.
- Payments management works.
- Trainer management works.
- Gallery management works.
- Contact message management works.
- Admin changes persist after refresh.

## UI Testing

- Mobile responsive.
- Tablet responsive.
- Desktop responsive.
- No horizontal overflow.
- All buttons work.
- All navigation works.
- Forms validate correctly.
- Loading states work.
- Error states work.
- Empty states work.
- UI matches approved Stitch design.

---

# 21. ACCEPTANCE CRITERIA

The project is considered ready for launch when:

## Public Website

- All public pages are implemented.
- Navigation works.
- Website is responsive.
- Membership plans display database data.
- Contact form works.
- Contact submissions persist.
- Public SEO metadata is configured.

## Authentication

- User registration works.
- User login works.
- Logout works.
- Password recovery works.
- Protected routes work.
- Admin authorization works.
- Security checks pass.

## Membership

- Users can purchase all membership plans.
- Membership is activated only after verified payment.
- Membership dates are correct.
- Membership status is correct.
- Membership expiry works.
- Renewal works.
- History is preserved.

## Payment

- Razorpay test integration works.
- Backend order creation works.
- Payment signature verification works.
- Webhook verification works.
- Payment records persist.
- Failed payment does not activate membership.
- Duplicate processing is prevented.
- Payment history works.

## Admin

- Admin dashboard works.
- Analytics are real database data.
- Members management works.
- Plans management works.
- Pricing updates work.
- Payment management works.
- Trainers management works.
- Gallery management works.
- Contact messages management works.
- Website content management works.

## Deployment

- Frontend is deployed.
- Backend is deployed.
- MongoDB production connection works.
- Environment variables are configured.
- CORS is configured.
- HTTPS is enabled.
- Razorpay webhook is configured.
- Production testing is completed.

---

# 22. DEVELOPMENT PHASES

## Phase 1 — UI/UX Design

Tool: Google Stitch

Design:

- Homepage.
- About.
- Membership.
- Trainers.
- Gallery.
- Contact.
- Login.
- Register.
- Forgot Password.
- User Dashboard.
- Membership Dashboard.
- Payment History.
- Admin Dashboard.
- Admin Members.
- Admin Plans.
- Admin Payments.
- Admin Settings.

Deliverable:

- Complete desktop UI.
- Complete mobile UI.
- Consistent design system.
- Approved design references.

## Phase 2 — Project Setup

- Initialize React + Vite frontend.
- Initialize Express backend.
- Create folder structures.
- Install required dependencies.
- Configure Tailwind.
- Configure environment variables.
- Configure Git.
- Create GitHub repository.
- Configure basic API connection.

Deliverable:

- Running frontend.
- Running backend.
- Working development environment.

## Phase 3 — Frontend Development

- Design system.
- Navbar.
- Footer.
- Homepage.
- About.
- Membership.
- Trainers.
- Gallery.
- Contact.
- Login.
- Register.
- Forgot password.
- User dashboard.
- Admin dashboard.
- Responsive layouts.

Deliverable:

- Complete frontend UI.

## Phase 4 — Database Setup

- MongoDB Atlas setup.
- Mongoose connection.
- User model.
- Membership plan model.
- Membership model.
- Payment model.
- Trainer model.
- Gallery model.
- Contact model.
- Settings model.
- Seed initial membership plans.
- Create secure admin provisioning process.

Deliverable:

- Database connected and models implemented.

## Phase 5 — Authentication

- Registration API.
- Login API.
- Logout.
- Current user API.
- Password hashing.
- Authentication middleware.
- Authorization middleware.
- Protected frontend routes.
- Admin routes.
- Password recovery.
- Email verification if included.

Deliverable:

- Complete authentication system.

## Phase 6 — Membership System

- Membership plans API.
- Plan selection.
- Membership purchase preparation.
- Membership duration calculations.
- Membership activation.
- Membership expiry.
- Renewal policy.
- Membership history.
- Dashboard integration.

Deliverable:

- Working membership logic.

## Phase 7 — Razorpay Payment Integration

- Razorpay Test Mode.
- Backend order creation.
- Frontend checkout.
- Signature verification.
- Webhook integration.
- Webhook signature verification.
- Payment records.
- Payment history.
- Membership activation.
- Idempotency.
- Failure handling.

Deliverable:

- Secure working payment system.

## Phase 8 — Admin Dashboard

- Admin overview.
- Analytics.
- Member management.
- Plan management.
- Payment management.
- Trainer management.
- Gallery management.
- Contact message management.
- Website content.
- Settings.

Deliverable:

- Complete admin system.

## Phase 9 — Testing and QA

- Functional testing.
- Authentication testing.
- Membership testing.
- Payment testing.
- Admin testing.
- Security testing.
- Responsive testing.
- Error handling.
- Bug fixing.

Deliverable:

- Production-ready application.

## Phase 10 — Deployment

- GitHub.
- Vercel frontend.
- Render backend.
- MongoDB Atlas production configuration.
- Environment variables.
- CORS.
- Razorpay production setup.
- Webhook configuration.
- Domain configuration if available.
- Final production testing.

Deliverable:

- Live Aura Gym website.

---

# 23. RISKS AND MITIGATION

## Fake Payment Success
Mitigation:
- Verify payment signatures on backend.
- Implement webhook verification.
- Never trust frontend success response.

## Duplicate Membership Activation
Mitigation:
- Idempotent payment verification.
- Unique payment references.
- Duplicate webhook protection.

## User Data Exposure
Mitigation:
- Authentication.
- Authorization.
- Ownership checks.
- Protected APIs.

## Admin Access Misuse
Mitigation:
- Role-based access.
- Secure admin provisioning.
- Audit sensitive actions.

## Incorrect Membership Expiry
Mitigation:
- Centralized backend date calculations.
- Calendar-based duration.
- Correct timezone handling.

## Price Manipulation
Mitigation:
- Retrieve prices from database.
- Never trust frontend amount.

## Data Loss
Mitigation:
- Persistent MongoDB storage.
- Database backups.
- Proper error handling.

## AI Coding Errors
Mitigation:
- Work phase-by-phase.
- Review changes.
- Test every phase.
- Commit stable versions to Git.
- Do not implement entire project in one prompt.

---

# 24. FUTURE FEATURES

Not required for initial MVP:

- QR gym check-in.
- Attendance tracking.
- Workout plans.
- Diet plans.
- Personal trainer booking.
- Appointment scheduling.
- Push notifications.
- WhatsApp notifications.
- Referral system.
- Coupons.
- Membership pause/freeze.
- Multiple branches.
- Trainer dashboards.
- Fitness progress tracking.
- Mobile application.

---

# 25. IMPORTANT DEVELOPMENT RULES FOR AI CODING AGENT

The AI coding agent must follow these rules:

1. Read and understand this PRD before starting development.
2. Use this PRD as the main project requirement document.
3. Do not change project requirements without asking.
4. Follow the approved Google Stitch design.
5. Work phase-by-phase.
6. Do not build the entire project in one prompt.
7. Complete one phase and test it before moving to the next.
8. Use reusable React components.
9. Maintain clean and scalable architecture.
10. Separate frontend, backend, database, API and business logic.
11. Use environment variables for all secrets.
12. Never expose secret keys in frontend.
13. Never fake payment success.
14. Never bypass backend validation.
15. Do not hardcode dynamic user or payment data.
16. Use MongoDB for persistent data.
17. All admin/user changes must persist after refresh.
18. Implement loading, success, error and empty states.
19. Ensure mobile, tablet and desktop responsiveness.
20. Review existing files before modifying them.
21. Do not delete existing working code without approval.
22. Avoid unnecessary dependencies.
23. Follow consistent naming conventions.
24. Write maintainable and readable code.
25. Explain files created and commands required.
26. Test each implemented feature.
27. Keep Git commits/checkpoints after major phases.
28. Never store plaintext passwords.
29. Never activate memberships without verified payments.
30. Never allow public users to become admins.
31. Use server-side authorization for sensitive routes.
32. Fix bugs before proceeding to the next development phase.
33. Keep project documentation updated.
34. Use realistic seed data only for development.
35. Remove development/test secrets and debug code before production.

---

# 26. PROJECT DECISIONS

Project Name: Aura Gym

Brand Style:
Premium, Modern, Dark Fitness Theme

Primary Colors:

- Background: #101010
- Secondary Background: #1B1B1B
- Accent: #E53935
- Primary Text: #FFFFFF
- Secondary Text: #A1A1A1

Membership Plans:

- 1 Month
- 6 Months
- 1 Year

Currency:
INR (₹)

Timezone:
Asia/Kolkata

Authentication:
JWT + bcrypt

Payment:
Razorpay

Database:
MongoDB Atlas

Frontend:
React.js + Vite

Backend:
Node.js + Express.js

Deployment:
Vercel + Render + MongoDB Atlas

UI Design:
Google Stitch

AI Development:
Google Antigravity

---

# 27. FINAL PRODUCT DEFINITION

Aura Gym is a complete full-stack gym membership management platform with:

- Premium responsive website.
- User authentication.
- User profiles.
- Membership plans.
- Online membership purchases.
- Razorpay payment integration.
- Payment verification.
- Membership activation.
- Membership expiry management.
- Membership renewal.
- User dashboard.
- Payment history.
- Admin dashboard.
- Members management.
- Membership plans management.
- Payment management.
- Trainer management.
- Gallery management.
- Contact management.
- Website content management.
- Secure backend.
- MongoDB persistence.
- Production deployment.

The final application must be functional, secure, responsive, professionally designed, database-driven and production-ready.

END OF PRD
