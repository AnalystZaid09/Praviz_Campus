import axios from 'axios';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export function mediaUrl(path = '') {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

export const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('praviz_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  register: (payload) => api.post('/api/auth/register', payload).then((r) => r.data),
  login: (payload) => api.post('/api/auth/login', payload).then((r) => r.data),
  me: () => api.get('/api/auth/me').then((r) => r.data),
  updateMe: (payload) => api.patch('/api/auth/me', payload).then((r) => r.data),
  changePassword: (payload) => api.post('/api/auth/change-password', payload).then((r) => r.data),
};

export const coursesAPI = {
  list: (params) => api.get('/api/courses', { params }).then((r) => r.data),
  get: (id) => api.get(`/api/courses/${id}`).then((r) => r.data),
  content: (id) => api.get(`/api/courses/${id}/content`).then((r) => r.data),
  create: (payload) => api.post('/api/courses', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/api/courses/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/api/courses/${id}`).then((r) => r.data),
};

export const usersAPI = {
  roles: () => api.get('/api/users/roles').then((r) => r.data),
  list: () => api.get('/api/users').then((r) => r.data),
  updateRole: (userId, role) => api.patch(`/api/users/${userId}/role`, { role }).then((r) => r.data),
};

export const couponsAPI = {
  list: (includeInactive = false) =>
    api.get('/api/coupons', { params: { include_inactive: includeInactive } }).then((r) => r.data),
  validate: (payload) => api.post('/api/coupons/validate', payload).then((r) => r.data),
  upsert: (payload) => api.post('/api/coupons', payload).then((r) => r.data),
  remove: (code) => api.delete(`/api/coupons/${code}`).then((r) => r.data),
};

export const ordersAPI = {
  paymentConfig: () => api.get('/api/orders/payment-config').then((r) => r.data),
  createRazorpayOrder: (payload) =>
    api.post('/api/orders/razorpay/create-order', payload).then((r) => r.data),
  verifyRazorpayPayment: (payload) =>
    api.post('/api/orders/razorpay/verify', payload).then((r) => r.data),
  checkout: (payload) => api.post('/api/orders/checkout', payload).then((r) => r.data),
  list: () => api.get('/api/orders').then((r) => r.data),
  get: (orderId) => api.get(`/api/orders/${orderId}`).then((r) => r.data),
};

export const progressAPI = {
  get: () => api.get('/api/progress').then((r) => r.data),
  saveLesson: (payload) => api.post('/api/progress/lesson', payload).then((r) => r.data),
  awardXP: (payload) => api.post('/api/progress/xp', payload).then((r) => r.data),
  toggleRoadmap: (payload) => api.post('/api/progress/roadmap', payload).then((r) => r.data),
  toggleFlashcard: (payload) => api.post('/api/progress/flashcard', payload).then((r) => r.data),
  submitMcq: (payload) => api.post('/api/progress/mcq', payload).then((r) => r.data),
  leaderboard: () => api.get('/api/progress/leaderboard').then((r) => r.data),
};

export const certificatesAPI = {
  list: (certId = '') =>
    api.get('/api/certificates', { params: certId ? { cert_id: certId } : {} }).then((r) => r.data),
  mine: () => api.get('/api/certificates/mine').then((r) => r.data),
  issue: (payload) => api.post('/api/certificates/issue', payload).then((r) => r.data),
};

export const doubtsAPI = {
  list: () => api.get('/api/doubts').then((r) => r.data),
  create: (payload) => api.post('/api/doubts', payload).then((r) => r.data),
  upvote: (id) => api.post(`/api/doubts/${id}/upvote`).then((r) => r.data),
  reply: (id, payload) => api.post(`/api/doubts/${id}/reply`, payload).then((r) => r.data),
  togglePin: (id) => api.post(`/api/doubts/${id}/pin`).then((r) => r.data),
  remove: (id) => api.delete(`/api/doubts/${id}`).then((r) => r.data),
};

export const cmsAPI = {
  branding: () => api.get('/api/cms/branding').then((r) => r.data),
  updateBranding: (value) => api.put('/api/cms/branding', { value }).then((r) => r.data),
  events: () => api.get('/api/cms/events').then((r) => r.data),
  upsertEvent: (payload) => api.post('/api/cms/events', payload).then((r) => r.data),
  removeEvent: (id) => api.delete(`/api/cms/events/${id}`).then((r) => r.data),
  portfolio: () => api.get('/api/cms/portfolio').then((r) => r.data),
  upsertPortfolio: (payload) => api.post('/api/cms/portfolio', payload).then((r) => r.data),
  removePortfolio: (id) => api.delete(`/api/cms/portfolio/${id}`).then((r) => r.data),
  analytics: () => api.get('/api/cms/analytics/summary').then((r) => r.data),
  auditLog: () => api.get('/api/cms/audit-log').then((r) => r.data),
  testimonials: () => api.get('/api/cms/testimonials').then((r) => r.data),
  upsertTestimonial: (payload) => api.post('/api/cms/testimonials', payload).then((r) => r.data),
  removeTestimonial: (id) => api.delete(`/api/cms/testimonials/${id}`).then((r) => r.data),
};

export const resourcesAPI = {
  all: () => api.get('/api/resources').then((r) => r.data),
  byKey: (key) => api.get(`/api/resources/${key}`).then((r) => r.data),
  atsCheck: (payload) => api.post('/api/resources/ats-check', payload).then((r) => r.data),
  scamScan: (payload) => api.post('/api/resources/scam-scan', payload).then((r) => r.data),
  sqlCheck: (payload) => api.post('/api/resources/sql-check', payload).then((r) => r.data),
};

export const careerAPI = {
  listJobs: () => api.get('/api/career/jobs').then((r) => r.data),
  createJob: (payload) => api.post('/api/career/jobs', payload).then((r) => r.data),
  updateJob: (id, payload) => api.patch(`/api/career/jobs/${id}`, payload).then((r) => r.data),
  deleteJob: (id) => api.delete(`/api/career/jobs/${id}`).then((r) => r.data),

  getFocus: () => api.get('/api/career/focus').then((r) => r.data),
  logFocus: (payload) => api.post('/api/career/focus', payload).then((r) => r.data),
  deleteFocus: (id) => api.delete(`/api/career/focus/${id}`).then((r) => r.data),

  listStar: () => api.get('/api/career/star').then((r) => r.data),
  createStar: (payload) => api.post('/api/career/star', payload).then((r) => r.data),
  deleteStar: (id) => api.delete(`/api/career/star/${id}`).then((r) => r.data),

  getLinkedInAudit: () => api.get('/api/career/linkedin-audit').then((r) => r.data),
  runLinkedInAudit: (payload) => api.post('/api/career/linkedin-audit', payload).then((r) => r.data),

  compareOffers: (payload) => api.post('/api/career/compare-offers', payload).then((r) => r.data),
};

export const mediaAPI = {
  list: (category = 'all') =>
    api
      .get('/api/media', { params: category && category !== 'all' ? { category } : {} })
      .then((r) => r.data),
  upload: (file, title = '', category = 'general') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', title);
    formData.append('category', category);
    return api
      .post('/api/media/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
  remove: (id) => api.delete(`/api/media/${id}`).then((r) => r.data),
};

export const referralsAPI = {
  me: () => api.get('/api/referrals/me').then((r) => r.data),
  adminList: () => api.get('/api/referrals/admin').then((r) => r.data),
  updateStatus: (id, payload) =>
    api.patch(`/api/referrals/${id}/status`, payload).then((r) => r.data),
};

export const classesAPI = {
  list: () => api.get('/api/classes').then((r) => r.data),
  attendance: () => api.get('/api/classes/attendance').then((r) => r.data),
  join: (id) => api.get(`/api/classes/${id}/join`).then((r) => r.data),
  adminList: () => api.get('/api/classes/admin').then((r) => r.data),
  create: (payload) => api.post('/api/classes', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/api/classes/${id}`, payload).then((r) => r.data),
  notify: (id) => api.post(`/api/classes/${id}/notify`).then((r) => r.data),
  remove: (id) => api.delete(`/api/classes/${id}`).then((r) => r.data),
};

export const challengesAPI = {
  list: () => api.get('/api/challenges').then((r) => r.data),
  submit: (id, solution) => api.post(`/api/challenges/${id}/submit`, { solution }).then((r) => r.data),
  upsert: (payload) => api.post('/api/challenges', payload).then((r) => r.data),
  remove: (id) => api.delete(`/api/challenges/${id}`).then((r) => r.data),
};
