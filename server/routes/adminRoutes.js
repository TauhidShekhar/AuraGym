import { Router } from 'express';
import {
  bulkActionAdminGallery,
  createAdminGallery,
  createAdminGalleryBulk,
  createAdminPlan,
  createAdminTrainer,
  deleteAdminGallery,
  deleteAdminMessage,
  deleteAdminPlan,
  deleteAdminTrainer,
  exportAdminMessagesCsv,
  exportAdminPaymentsCsv,
  getAdminAuditLogs,
  getAdminDashboard,
  getAdminGallery,
  getCloudinaryUploadSignature,
  getAdminMembershipById,
  getAdminMemberships,
  getAdminMessageById,
  getAdminMessages,
  getAdminPaymentById,
  getAdminPayments,
  getAdminPlans,
  getAdminRevenue,
  getAdminSettings,
  getAdminTrainers,
  getAdminUserById,
  getAdminUsers,
  replyAdminMessage,
  updateAdminGallery,
  updateAdminMessageStatus,
  updateAdminPlan,
  updateAdminPlanStatus,
  updateAdminSettings,
  updateAdminTrainer,
  updateAdminUser,
  updateAdminUserStatus,
} from '../controllers/adminController.js';
import {
  adminResetUserPassword,
  changeAdminMembershipPlan,
  createAdminMembership,
  createAdminStaff,
  createAdminUser,
  deleteAdminUser,
  exportAdminAuditLogsCsv,
  exportAdminMembershipsCsv,
  exportAdminUsersCsv,
  extendAdminMembership,
  getAdminEmailLogs,
  getAdminNotifications,
  getAdminReportsSummary,
  getAdminStaffList,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
  recordAdminManualPayment,
  refundAdminPayment,
  retryAdminEmailLog,
  retryAllFailedEmailLogs,
  sendAdminTestEmail,
  syncAdminPaymentStatus,
  updateAdminMembershipLifecycle,
  updateAdminStaffRole,
} from '../controllers/adminOperationsController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireAdminPanelAccess, requirePermission } from '../middleware/roleMiddleware.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validateMiddleware.js';
import {
  adminAuditLogsQuerySchema,
  adminEmailLogsQuerySchema,
  adminManualPaymentSchema,
  adminMembershipChangePlanSchema,
  adminMembershipCreateSchema,
  adminMembershipExtendSchema,
  adminMembershipsQuerySchema,
  adminMembershipStatusActionSchema,
  adminMessagesQuerySchema,
  adminPaymentRefundSchema,
  adminPaymentsQuerySchema,
  adminReportsQuerySchema,
  adminStaffCreateSchema,
  adminStaffUpdateSchema,
  adminTestEmailSchema,
  adminUserCreateSchema,
  adminUserPasswordResetSchema,
  adminUserStatusSchema,
  adminUsersQuerySchema,
  adminUserUpdateSchema,
  cloudinarySignatureBodySchema,
  galleryBodySchema,
  galleryBulkActionSchema,
  galleryBulkBodySchema,
  galleryUpdateSchema,
  membershipActionParamsSchema,
  messageReplySchema,
  messageStatusSchema,
  objectIdParamSchema,
  planBodySchema,
  planStatusSchema,
  planUpdateSchema,
  trainerBodySchema,
  trainerUpdateSchema,
  websiteSettingsUpdateSchema,
} from '../validators/apiValidators.js';

const router = Router();

router.use(requireAuth, requireAdminPanelAccess);

// Notifications
router.get('/notifications', requirePermission('notifications:manage'), getAdminNotifications);
router.patch('/notifications/read-all', requirePermission('notifications:manage'), markAllAdminNotificationsRead);
router.patch(
  '/notifications/:id/read',
  requirePermission('notifications:manage'),
  validateParams(objectIdParamSchema),
  markAdminNotificationRead
);

// Dashboard, Revenue & Reports
router.get('/dashboard', requirePermission('dashboard:view'), getAdminDashboard);
router.get('/revenue', requirePermission('dashboard:view', 'payments:manage', 'reports:view'), getAdminRevenue);
router.get('/reports', requirePermission('reports:view'), validateQuery(adminReportsQuerySchema), getAdminReportsSummary);

// Users / Members CRM
router.get('/users', requirePermission('members:manage'), validateQuery(adminUsersQuerySchema), getAdminUsers);
router.get('/users/export', requirePermission('members:manage', 'reports:view'), validateQuery(adminUsersQuerySchema), exportAdminUsersCsv);
router.post('/users', requirePermission('members:manage'), validateBody(adminUserCreateSchema), createAdminUser);
router.get('/users/:id', requirePermission('members:manage'), validateParams(objectIdParamSchema), getAdminUserById);
router.patch('/users/:id', requirePermission('members:manage'), validateParams(objectIdParamSchema), validateBody(adminUserUpdateSchema), updateAdminUser);
router.patch(
  '/users/:id/status',
  requirePermission('members:manage'),
  validateParams(objectIdParamSchema),
  validateBody(adminUserStatusSchema),
  updateAdminUserStatus
);
router.post(
  '/users/:id/reset-password',
  requirePermission('members:manage'),
  validateParams(objectIdParamSchema),
  validateBody(adminUserPasswordResetSchema),
  adminResetUserPassword
);
router.delete('/users/:id', requirePermission('members:manage'), validateParams(objectIdParamSchema), deleteAdminUser);

// Staff & RBAC Roles (Super Admin manages staff & permissions; Admin can view list)
router.get('/staff', requirePermission('staff:manage', 'messages:manage'), getAdminStaffList);
router.post('/staff', requirePermission('staff:manage'), validateBody(adminStaffCreateSchema), createAdminStaff);
router.patch('/staff/:id', requirePermission('staff:manage'), validateParams(objectIdParamSchema), validateBody(adminStaffUpdateSchema), updateAdminStaffRole);

// Plans
router.get('/plans', requirePermission('plans:manage', 'memberships:manage'), getAdminPlans);
router.post('/plans', requirePermission('plans:manage'), validateBody(planBodySchema), createAdminPlan);
router.put('/plans/:id', requirePermission('plans:manage'), validateParams(objectIdParamSchema), validateBody(planUpdateSchema), updateAdminPlan);
router.patch(
  '/plans/:id/status',
  requirePermission('plans:manage'),
  validateParams(objectIdParamSchema),
  validateBody(planStatusSchema),
  updateAdminPlanStatus
);
router.delete('/plans/:id', requirePermission('plans:manage'), validateParams(objectIdParamSchema), deleteAdminPlan);

// Memberships
router.get('/memberships', requirePermission('memberships:manage'), validateQuery(adminMembershipsQuerySchema), getAdminMemberships);
router.get('/memberships/export', requirePermission('memberships:manage', 'reports:view'), validateQuery(adminMembershipsQuerySchema), exportAdminMembershipsCsv);
router.post('/memberships', requirePermission('memberships:manage'), validateBody(adminMembershipCreateSchema), createAdminMembership);
router.get('/memberships/:id', requirePermission('memberships:manage'), validateParams(objectIdParamSchema), getAdminMembershipById);
router.patch(
  '/memberships/:id/extend',
  requirePermission('memberships:manage'),
  validateParams(objectIdParamSchema),
  validateBody(adminMembershipExtendSchema),
  extendAdminMembership
);
router.patch(
  '/memberships/:id/change-plan',
  requirePermission('memberships:manage'),
  validateParams(objectIdParamSchema),
  validateBody(adminMembershipChangePlanSchema),
  changeAdminMembershipPlan
);
router.patch(
  '/memberships/:id/:action',
  requirePermission('memberships:manage'),
  validateParams(membershipActionParamsSchema),
  validateBody(adminMembershipStatusActionSchema),
  updateAdminMembershipLifecycle
);

// Payments
router.get('/payments', requirePermission('payments:manage'), validateQuery(adminPaymentsQuerySchema), getAdminPayments);
router.get('/payments/export', requirePermission('payments:manage', 'reports:view'), validateQuery(adminPaymentsQuerySchema), exportAdminPaymentsCsv);
router.post('/payments/manual', requirePermission('payments:manage'), validateBody(adminManualPaymentSchema), recordAdminManualPayment);
router.get('/payments/:id', requirePermission('payments:manage'), validateParams(objectIdParamSchema), getAdminPaymentById);
router.post('/payments/:id/refund', requirePermission('payments:manage'), validateParams(objectIdParamSchema), validateBody(adminPaymentRefundSchema), refundAdminPayment);
router.post('/payments/:id/sync', requirePermission('payments:manage'), validateParams(objectIdParamSchema), syncAdminPaymentStatus);

// Trainers
router.get('/trainers', requirePermission('trainers:manage'), getAdminTrainers);
router.post('/trainers', requirePermission('trainers:manage'), validateBody(trainerBodySchema), createAdminTrainer);
router.put('/trainers/:id', requirePermission('trainers:manage'), validateParams(objectIdParamSchema), validateBody(trainerUpdateSchema), updateAdminTrainer);
router.delete('/trainers/:id', requirePermission('trainers:manage'), validateParams(objectIdParamSchema), deleteAdminTrainer);

// Gallery
router.get('/gallery', requirePermission('gallery:manage'), getAdminGallery);
router.post('/gallery/upload-signature', requirePermission('gallery:manage', 'cms:manage', 'trainers:manage'), validateBody(cloudinarySignatureBodySchema), getCloudinaryUploadSignature);
router.post('/gallery/bulk', requirePermission('gallery:manage'), validateBody(galleryBulkBodySchema), createAdminGalleryBulk);
router.post('/gallery/bulk-action', requirePermission('gallery:manage'), validateBody(galleryBulkActionSchema), bulkActionAdminGallery);
router.post('/gallery', requirePermission('gallery:manage'), validateBody(galleryBodySchema), createAdminGallery);
router.put('/gallery/:id', requirePermission('gallery:manage'), validateParams(objectIdParamSchema), validateBody(galleryUpdateSchema), updateAdminGallery);
router.delete('/gallery/:id', requirePermission('gallery:manage'), validateParams(objectIdParamSchema), deleteAdminGallery);

// Contact Messages / CRM
router.get('/messages', requirePermission('messages:manage'), validateQuery(adminMessagesQuerySchema), getAdminMessages);
router.get('/messages/export', requirePermission('messages:manage', 'reports:view'), validateQuery(adminMessagesQuerySchema), exportAdminMessagesCsv);
router.get('/messages/:id', requirePermission('messages:manage'), validateParams(objectIdParamSchema), getAdminMessageById);
router.patch(
  '/messages/:id',
  requirePermission('messages:manage'),
  validateParams(objectIdParamSchema),
  validateBody(messageStatusSchema),
  updateAdminMessageStatus
);
router.post(
  '/messages/:id/reply',
  requirePermission('messages:manage'),
  validateParams(objectIdParamSchema),
  validateBody(messageReplySchema),
  replyAdminMessage
);
router.delete('/messages/:id', requirePermission('messages:manage'), validateParams(objectIdParamSchema), deleteAdminMessage);

// Website Settings & CMS & Email Logs
router.get('/settings', requirePermission('settings:manage', 'cms:manage', 'email:manage'), getAdminSettings);
router.put('/settings', requirePermission('settings:manage', 'cms:manage', 'email:manage'), validateBody(websiteSettingsUpdateSchema), updateAdminSettings);
router.post('/settings/test-email', requirePermission('email:manage', 'settings:manage'), validateBody(adminTestEmailSchema), sendAdminTestEmail);
router.get('/email-logs', requirePermission('email:manage', 'settings:manage'), validateQuery(adminEmailLogsQuerySchema), getAdminEmailLogs);
router.post('/email-logs/retry-all', requirePermission('email:manage', 'settings:manage'), retryAllFailedEmailLogs);
router.post('/email-logs/:id/retry', requirePermission('email:manage', 'settings:manage'), validateParams(objectIdParamSchema), retryAdminEmailLog);

// Audit Logs
router.get('/audit-logs', requirePermission('audit:view'), validateQuery(adminAuditLogsQuerySchema), getAdminAuditLogs);
router.get('/audit-logs/export', requirePermission('audit:view', 'reports:view'), validateQuery(adminAuditLogsQuerySchema), exportAdminAuditLogsCsv);

export default router;
