import api, { clearCsrfCache } from './api';

export const authService = {
  async register(payload) {
    const res = await api.post('/api/auth/register', payload);
    return res.data;
  },

  async login(payload) {
    const res = await api.post('/api/auth/login', payload);
    return res.data;
  },

  async logout() {
    const res = await api.post('/api/auth/logout');
    clearCsrfCache();
    return res.data;
  },

  async getSession() {
    const res = await api.get('/api/auth/session');
    return res.data;
  },

  async getMe() {
    const res = await api.get('/api/auth/me');
    return res.data;
  },

  async forgotPassword(payload) {
    const res = await api.post('/api/auth/forgot-password', payload);
    return res.data;
  },

  async resetPassword(payload) {
    const res = await api.post('/api/auth/reset-password', payload);
    return res.data;
  },

  async verifyEmail(payload) {
    const res = await api.post('/api/auth/verify-email', payload);
    return res.data;
  },

  async resendVerification(payload = {}) {
    const res = await api.post('/api/auth/resend-verification', payload);
    return res.data;
  },

  async updateProfile(payload) {
    const res = await api.patch('/api/auth/profile', payload);
    return res.data;
  },

  async changePassword(payload) {
    const res = await api.patch('/api/auth/change-password', payload);
    return res.data;
  },
};
