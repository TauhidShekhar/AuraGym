import api from './api';

export const trainingService = {
  // Public
  async getCategories() {
    const res = await api.get('/api/training/public/categories');
    return res.data?.data ?? [];
  },
  async getTrainerProfile(slugOrId) {
    const res = await api.get(`/api/training/public/trainers/${slugOrId}`);
    return res.data?.data ?? null;
  },
  async getTrainerSlots(trainerId, date, durationMinutes) {
    const res = await api.get(`/api/training/public/trainers/${trainerId}/slots`, {
      params: { date, durationMinutes },
    });
    return res.data?.data ?? null;
  },
  async getPrograms(params = {}) {
    const res = await api.get('/api/training/public/programs', { params });
    return res.data?.data ?? [];
  },
  async getProgramDetails(slugOrId) {
    const res = await api.get(`/api/training/public/programs/${slugOrId}`);
    return res.data?.data ?? null;
  },
  async getPackages(params = {}) {
    const res = await api.get('/api/training/public/packages', { params });
    return res.data?.data ?? [];
  },
  async submitEnrollment(payload) {
    const res = await api.post('/api/training/public/enrollments', payload);
    return res.data;
  },

  // Member Personal Training
  async getMemberOverview() {
    const res = await api.get('/api/training/my/overview');
    return res.data?.data ?? null;
  },
  async bookMemberSession(payload) {
    const res = await api.post('/api/training/my/bookings', payload);
    return res.data;
  },
  async updateMemberBooking(id, payload) {
    const res = await api.patch(`/api/training/my/bookings/${id}`, payload);
    return res.data;
  },
  async createPTPaymentOrder(payload) {
    const res = await api.post('/api/training/my/payments/create-order', payload);
    return res.data;
  },
  async markMemberNotificationRead(id) {
    const res = await api.patch(`/api/training/my/notifications/${id}/read`);
    return res.data;
  },

  // Trainer Portal
  async getTrainerOverview() {
    const res = await api.get('/api/trainer-portal/overview');
    return res.data?.data ?? null;
  },
  async getTrainerSelfProfile() {
    const res = await api.get('/api/trainer-portal/profile');
    return res.data?.data ?? null;
  },
  async updateTrainerSelfProfile(payload) {
    const res = await api.patch('/api/trainer-portal/profile', payload);
    return res.data;
  },
  async getTrainerClients() {
    const res = await api.get('/api/trainer-portal/clients');
    return res.data?.data ?? [];
  },
  async getTrainerPrograms() {
    const res = await api.get('/api/trainer-portal/programs');
    return res.data?.data ?? [];
  },
  async getTrainerAvailability() {
    const res = await api.get('/api/trainer-portal/availability');
    return res.data?.data ?? null;
  },
  async updateTrainerAvailability(payload) {
    const res = await api.put('/api/trainer-portal/availability', payload);
    return res.data;
  },
  async getTrainerBookings(params = {}) {
    const res = await api.get('/api/trainer-portal/bookings', { params });
    return res.data?.data ?? [];
  },
  async updateTrainerBooking(id, payload) {
    const res = await api.patch(`/api/trainer-portal/bookings/${id}`, payload);
    return res.data;
  },
  async getTrainerAttendance(params = {}) {
    const res = await api.get('/api/trainer-portal/attendance', { params });
    return res.data?.data ?? [];
  },
  async markTrainerAttendance(payload) {
    const res = await api.post('/api/trainer-portal/attendance', payload);
    return res.data;
  },
  async getTrainerWorkouts(params = {}) {
    const res = await api.get('/api/trainer-portal/workouts', { params });
    return res.data?.data ?? [];
  },
  async createTrainerWorkout(payload) {
    const res = await api.post('/api/trainer-portal/workouts', payload);
    return res.data;
  },
  async updateTrainerWorkout(id, payload) {
    const res = await api.patch(`/api/trainer-portal/workouts/${id}`, payload);
    return res.data;
  },
  async getTrainerProgress(params = {}) {
    const res = await api.get('/api/trainer-portal/progress', { params });
    return res.data?.data ?? [];
  },
  async createTrainerProgress(payload) {
    const res = await api.post('/api/trainer-portal/progress', payload);
    return res.data;
  },
  async getTrainerNotifications() {
    const res = await api.get('/api/trainer-portal/notifications');
    return res.data?.data ?? { notifications: [], unreadCount: 0 };
  },
  async markTrainerNotificationRead(id) {
    const res = await api.patch(`/api/trainer-portal/notifications/${id}/read`);
    return res.data;
  },

  // Admin Training Management
  async adminGetCategories() {
    const res = await api.get('/api/admin/training/categories');
    return res.data?.data ?? [];
  },
  async adminCreateCategory(payload) {
    const res = await api.post('/api/admin/training/categories', payload);
    return res.data;
  },
  async adminUpdateCategory(id, payload) {
    const res = await api.put(`/api/admin/training/categories/${id}`, payload);
    return res.data;
  },
  async adminDeleteCategory(id) {
    const res = await api.delete(`/api/admin/training/categories/${id}`);
    return res.data;
  },
  async adminGetPrograms() {
    const res = await api.get('/api/admin/training/programs');
    return res.data?.data ?? [];
  },
  async adminCreateProgram(payload) {
    const res = await api.post('/api/admin/training/programs', payload);
    return res.data;
  },
  async adminUpdateProgram(id, payload) {
    const res = await api.put(`/api/admin/training/programs/${id}`, payload);
    return res.data;
  },
  async adminDeleteProgram(id) {
    const res = await api.delete(`/api/admin/training/programs/${id}`);
    return res.data;
  },
  async adminGetPackages() {
    const res = await api.get('/api/admin/training/packages');
    return res.data?.data ?? [];
  },
  async adminCreatePackage(payload) {
    const res = await api.post('/api/admin/training/packages', payload);
    return res.data;
  },
  async adminUpdatePackage(id, payload) {
    const res = await api.put(`/api/admin/training/packages/${id}`, payload);
    return res.data;
  },
  async adminDeletePackage(id) {
    const res = await api.delete(`/api/admin/training/packages/${id}`);
    return res.data;
  },
  async adminGetTrainerAvailability(trainerId) {
    const res = await api.get(`/api/admin/training/trainers/${trainerId}/availability`);
    return res.data?.data ?? null;
  },
  async adminUpdateTrainerAvailability(trainerId, payload) {
    const res = await api.put(`/api/admin/training/trainers/${trainerId}/availability`, payload);
    return res.data;
  },
  async adminGetEnrollments(params = {}) {
    const res = await api.get('/api/admin/training/enrollments', { params });
    return res.data?.data ?? [];
  },
  async adminUpdateEnrollment(id, payload) {
    const res = await api.patch(`/api/admin/training/enrollments/${id}`, payload);
    return res.data;
  },
  async adminGetBookings(params = {}) {
    const res = await api.get('/api/admin/training/bookings', { params });
    return res.data?.data ?? [];
  },
  async adminUpdateBooking(id, payload) {
    const res = await api.patch(`/api/admin/training/bookings/${id}`, payload);
    return res.data;
  },
  async adminExportBookingsCsv() {
    const res = await api.get('/api/admin/training/bookings/export', { responseType: 'blob' });
    return res.data;
  },
  async adminGetAttendance(params = {}) {
    const res = await api.get('/api/admin/training/attendance', { params });
    return res.data?.data ?? [];
  },
  async adminGetProgress(params = {}) {
    const res = await api.get('/api/admin/training/progress', { params });
    return res.data?.data ?? [];
  },
  async adminGetReports() {
    const res = await api.get('/api/admin/training/reports');
    return res.data?.data ?? null;
  },
};
