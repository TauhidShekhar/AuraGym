import api from './api';

async function safeAdminGet(url, params = undefined) {
  try {
    const res = await api.get(url, { params });
    return { available: true, data: res.data?.data ?? null, meta: res.data?.meta ?? null };
  } catch (err) {
    if (err.response?.status === 501) {
      return { available: false, data: null, meta: null };
    }
    throw err;
  }
}

export const adminService = {
  // Dashboard, Revenue & Reports
  getDashboard(params) {
    return safeAdminGet('/api/admin/dashboard', params);
  },
  getRevenue(params) {
    return safeAdminGet('/api/admin/revenue', params);
  },
  getReports(params) {
    return safeAdminGet('/api/admin/reports', params);
  },

  // Notifications
  getNotifications() {
    return safeAdminGet('/api/admin/notifications');
  },
  async markNotificationRead(id) {
    const res = await api.patch(`/api/admin/notifications/${id}/read`);
    return res.data;
  },
  async markAllNotificationsRead() {
    const res = await api.patch('/api/admin/notifications/read-all');
    return res.data;
  },

  // Members CRM
  getUsers(params) {
    return safeAdminGet('/api/admin/users', params);
  },
  async createUser(payload) {
    const res = await api.post('/api/admin/users', payload);
    return res.data;
  },
  async exportUsersCsv(params) {
    const res = await api.get('/api/admin/users/export', { params, responseType: 'blob' });
    return res.data;
  },
  getUserById(id) {
    return safeAdminGet(`/api/admin/users/${id}`);
  },
  async updateUser(id, payload) {
    const res = await api.patch(`/api/admin/users/${id}`, payload);
    return res.data;
  },
  async updateUserStatus(id, isActive, suspensionReason = '') {
    const res = await api.patch(`/api/admin/users/${id}/status`, { isActive, suspensionReason });
    return res.data;
  },
  async resetUserPassword(id, payload) {
    const res = await api.post(`/api/admin/users/${id}/reset-password`, payload);
    return res.data;
  },
  async deleteUser(id) {
    const res = await api.delete(`/api/admin/users/${id}`);
    return res.data;
  },

  // Staff & RBAC
  getStaffList() {
    return safeAdminGet('/api/admin/staff');
  },
  async createStaff(payload) {
    const res = await api.post('/api/admin/staff', payload);
    return res.data;
  },
  async updateStaff(id, payload) {
    const res = await api.patch(`/api/admin/staff/${id}`, payload);
    return res.data;
  },

  // Memberships
  getMemberships(params) {
    return safeAdminGet('/api/admin/memberships', params);
  },
  async exportMembershipsCsv(params) {
    const res = await api.get('/api/admin/memberships/export', { params, responseType: 'blob' });
    return res.data;
  },
  async createManualMembership(payload) {
    const res = await api.post('/api/admin/memberships', payload);
    return res.data;
  },
  getMembershipById(id) {
    return safeAdminGet(`/api/admin/memberships/${id}`);
  },
  async extendMembership(id, payload) {
    const res = await api.patch(`/api/admin/memberships/${id}/extend`, payload);
    return res.data;
  },
  async changeMembershipPlan(id, payload) {
    const res = await api.patch(`/api/admin/memberships/${id}/change-plan`, payload);
    return res.data;
  },
  async updateMembershipLifecycle(id, action, reason = '') {
    const res = await api.patch(`/api/admin/memberships/${id}/${action}`, { reason });
    return res.data;
  },

  // Plans
  getPlans() {
    return safeAdminGet('/api/admin/plans');
  },
  async createPlan(payload) {
    const res = await api.post('/api/admin/plans', payload);
    return res.data;
  },
  async updatePlan(id, payload) {
    const res = await api.put(`/api/admin/plans/${id}`, payload);
    return res.data;
  },
  async updatePlanStatus(id, isActive) {
    const res = await api.patch(`/api/admin/plans/${id}/status`, { isActive });
    return res.data;
  },
  async deletePlan(id) {
    const res = await api.delete(`/api/admin/plans/${id}`);
    return res.data;
  },

  // Payments
  getPayments(params) {
    return safeAdminGet('/api/admin/payments', params);
  },
  async exportPaymentsCsv(params) {
    const res = await api.get('/api/admin/payments/export', {
      params,
      responseType: 'blob',
    });
    return res.data;
  },
  getPaymentById(id) {
    return safeAdminGet(`/api/admin/payments/${id}`);
  },
  async recordManualPayment(payload) {
    const res = await api.post('/api/admin/payments/manual', payload);
    return res.data;
  },
  async refundPayment(id, payload) {
    const res = await api.post(`/api/admin/payments/${id}/refund`, payload);
    return res.data;
  },
  async syncPaymentStatus(id) {
    const res = await api.post(`/api/admin/payments/${id}/sync`);
    return res.data;
  },

  // Trainers
  getTrainers() {
    return safeAdminGet('/api/admin/trainers');
  },
  async createTrainer(payload) {
    const res = await api.post('/api/admin/trainers', payload);
    return res.data;
  },
  async updateTrainer(id, payload) {
    const res = await api.put(`/api/admin/trainers/${id}`, payload);
    return res.data;
  },
  async deleteTrainer(id) {
    const res = await api.delete(`/api/admin/trainers/${id}`);
    return res.data;
  },

  // Gallery
  getGallery() {
    return safeAdminGet('/api/admin/gallery');
  },
  async getCloudinarySignature(folder = 'auragym/gallery', publicId = '') {
    const res = await api.post('/api/admin/gallery/upload-signature', { folder, publicId });
    return res.data;
  },
  async createGalleryItem(payload) {
    const res = await api.post('/api/admin/gallery', payload);
    return res.data;
  },
  async createGalleryBulk(items) {
    const res = await api.post('/api/admin/gallery/bulk', { items });
    return res.data;
  },
  async bulkGalleryAction(payload) {
    const res = await api.post('/api/admin/gallery/bulk-action', payload);
    return res.data;
  },
  async updateGalleryItem(id, payload) {
    const res = await api.put(`/api/admin/gallery/${id}`, payload);
    return res.data;
  },
  async deleteGalleryItem(id, { force = false } = {}) {
    const res = await api.delete(`/api/admin/gallery/${id}${force ? '?force=true' : ''}`);
    return res.data;
  },

  // Contact Messages / CRM
  getMessages(params) {
    return safeAdminGet('/api/admin/messages', params);
  },
  async exportMessagesCsv(params) {
    const res = await api.get('/api/admin/messages/export', { params, responseType: 'blob' });
    return res.data;
  },
  getMessageById(id) {
    return safeAdminGet(`/api/admin/messages/${id}`);
  },
  async updateMessage(id, payload) {
    const body = typeof payload === 'string' ? { status: payload } : payload;
    const res = await api.patch(`/api/admin/messages/${id}`, body);
    return res.data;
  },
  async updateMessageStatus(id, status) {
    const res = await api.patch(`/api/admin/messages/${id}`, { status });
    return res.data;
  },
  async replyToMessage(id, payload) {
    const res = await api.post(`/api/admin/messages/${id}/reply`, payload);
    return res.data;
  },
  async deleteMessage(id) {
    const res = await api.delete(`/api/admin/messages/${id}`);
    return res.data;
  },

  // Settings, SMTP & Email Logs
  getSettings() {
    return safeAdminGet('/api/admin/settings');
  },
  async updateSettings(payload) {
    const res = await api.put('/api/admin/settings', payload);
    return res.data;
  },
  async sendTestEmail(to) {
    const res = await api.post('/api/admin/settings/test-email', { to });
    return res.data;
  },
  getEmailLogs(params) {
    return safeAdminGet('/api/admin/email-logs', params);
  },
  async retryEmailLog(id) {
    const res = await api.post(`/api/admin/email-logs/${id}/retry`);
    return res.data;
  },
  async retryAllFailedEmails() {
    const res = await api.post('/api/admin/email-logs/retry-all');
    return res.data;
  },

  // Audit Logs
  getAuditLogs(params) {
    return safeAdminGet('/api/admin/audit-logs', params);
  },
  async exportAuditLogsCsv(params) {
    const res = await api.get('/api/admin/audit-logs/export', { params, responseType: 'blob' });
    return res.data;
  },
};
