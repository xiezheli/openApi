import axios from 'axios';

const api = axios.create({
  baseURL: process.env.API_BASE_URL || 'http://localhost:3001',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: (email: string, password: string) =>
    api.post('/api/auth/login', { email, password }),
  register: (email: string, password: string, name?: string) =>
    api.post('/api/auth/register', { email, password, name }),
};

export const userApi = {
  getMe: () => api.get('/api/users/me'),
  getUsers: () => api.get('/api/users'),
  updateUser: (id: string, data: any) => api.patch(`/api/users/${id}`, data),
  deleteUser: (id: string) => api.delete(`/api/users/${id}`),
};

export const providerApi = {
  getProviders: () => api.get('/api/providers'),
  createProvider: (data: any) => api.post('/api/providers', data),
  updateProvider: (id: string, data: any) => api.patch(`/api/providers/${id}`, data),
  deleteProvider: (id: string) => api.delete(`/api/providers/${id}`),
  addModel: (providerId: string, name: string) =>
    api.post(`/api/providers/${providerId}/models`, { name }),
  deleteModel: (providerId: string, modelId: string) =>
    api.delete(`/api/providers/${providerId}/models/${modelId}`),
};

export const apiKeyApi = {
  getKeys: () => api.get('/api/keys'),
  createKey: (name?: string, expiresAt?: string) =>
    api.post('/api/keys', { name, expiresAt }),
  deleteKey: (id: string) => api.delete(`/api/keys/${id}`),
  toggleKey: (id: string) => api.patch(`/api/keys/${id}/toggle`),
};

export const usageApi = {
  getLogs: (params?: any) => api.get('/api/usage', { params }),
  getStats: (params?: any) => api.get('/api/usage/stats', { params }),
};

export default api;
