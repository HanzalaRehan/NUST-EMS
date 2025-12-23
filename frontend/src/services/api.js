import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "/api";

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data) => api.post("/auth/register", data),
  login: (data) => api.post("/auth/login", data),
  getMe: () => api.get("/auth/me"),
  logout: () => api.post("/auth/logout"),
  updatePassword: (data) => api.put("/auth/password", data),
};

// User API
export const userAPI = {
  getProfile: () => api.get("/users/profile"),
  updateProfile: (data) => api.put("/users/profile", data),
  changePassword: (data) => api.put("/users/password", data),
  getSocieties: () => api.get("/users/societies"),
  searchUsers: (query) => api.get(`/users/search?q=${query}`),
  getUserById: (userId) => api.get(`/users/${userId}`),
};

// Society API
export const societyAPI = {
  getAll: (params = {}) => api.get("/societies", { params }),
  getById: (id) => api.get(`/societies/${id}`),
  create: (data) => api.post("/societies", data),
  update: (id, data) => api.put(`/societies/${id}`, data),
  delete: (id) => api.delete(`/societies/${id}`),
  join: (id) => api.post(`/societies/${id}/join`),
  leave: (id) => api.post(`/societies/${id}/leave`),
  getMembers: (id) => api.get(`/societies/${id}/members`),
  manageMember: (societyId, userId, action) =>
    api.put(`/societies/${societyId}/members/${userId}`, { action }),
  getChannels: (id) => api.get(`/societies/${id}/channels`),
  createChannel: (societyId, data) =>
    api.post(`/societies/${societyId}/channels`, data),
  searchMessages: (societyId, query) =>
    api.get(`/societies/${societyId}/messages/search`, {
      params: { q: query },
    }),
};

// Channel API
export const channelAPI = {
  getById: (id) => api.get(`/channels/${id}`),
  update: (id, data) => api.put(`/channels/${id}`, data),
  delete: (id) => api.delete(`/channels/${id}`),
  archive: (id) => api.put(`/channels/${id}/archive`),
  getMessages: (id, params = {}) =>
    api.get(`/channels/${id}/messages`, { params }),
  sendMessage: (id, data) => api.post(`/channels/${id}/messages`, data),
  // Channel access management
  requestAccess: (channelId, message = "") =>
    api.post(`/channels/${channelId}/request-access`, { message }),
  getAccessRequests: (channelId) =>
    api.get(`/channels/${channelId}/access-requests`),
  approveAccess: (channelId, userId) =>
    api.post(`/channels/${channelId}/approve-access/${userId}`),
  rejectAccess: (channelId, userId) =>
    api.post(`/channels/${channelId}/reject-access/${userId}`),
  revokeAccess: (channelId, userId) =>
    api.delete(`/channels/${channelId}/access/${userId}`),
};

// Message API
export const messageAPI = {
  getById: (id) => api.get(`/messages/${id}`),
  update: (id, data) => api.put(`/messages/${id}`, data),
  delete: (id) => api.delete(`/messages/${id}`),
  addReaction: (id, emoji) => api.post(`/messages/${id}/reactions`, { emoji }),
  removeReaction: (id, emoji) =>
    api.delete(`/messages/${id}/reactions/${emoji}`),
};

// Notification API
export const notificationAPI = {
  getAll: (params = {}) => api.get("/notifications", { params }),
  getCount: () => api.get("/notifications/count"),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put("/notifications/read-all"),
  delete: (id) => api.delete(`/notifications/${id}`),
  clearAll: () => api.delete("/notifications"),
};

// Event API
export const eventAPI = {
  getAll: (params = {}) => api.get("/events", { params }),
  getById: (id) => api.get(`/events/${id}`),
  create: (data) => api.post("/events", data),
  update: (id, data) => api.put(`/events/${id}`, data),
  delete: (id) => api.delete(`/events/${id}`),
  join: (id) => api.post(`/events/${id}/join`),
  leave: (id) => api.post(`/events/${id}/leave`),
};

export default api;
