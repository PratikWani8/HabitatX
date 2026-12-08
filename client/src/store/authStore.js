import { create } from 'zustand';
import { api } from '../services/api';

export const useAuthStore = create((set, get) => ({
  user: null,
  token: localStorage.getItem('habitatx_token') || null,
  isAuthenticated: Boolean(localStorage.getItem('habitatx_token')),
  isLoading: false,
  initialized: false,
  error: null,

  clearError: () => set({ error: null }),

  initialize: async () => {
    const token = localStorage.getItem('habitatx_token');
    if (!token) {
      set({ user: null, token: null, isAuthenticated: false, initialized: true });
      return;
    }
    try {
      set({ isLoading: true });
      const res = await api.get('/auth/me');
      set({
        user: res.data.data.user,
        token,
        isAuthenticated: true,
        isLoading: false,
        initialized: true,
      });
    } catch {
      localStorage.removeItem('habitatx_token');
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
        initialized: true,
      });
    }
  },

  register: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.post('/auth/register', payload);
      const { user, token } = res.data.data;
      localStorage.setItem('habitatx_token', token);
      set({ user, token, isAuthenticated: true, isLoading: false, initialized: true });
      return { success: true, user };
    } catch (err) {
      const message =
        err.response?.data?.details?.[0]?.message ||
        err.response?.data?.message ||
        'Registration failed';
      set({ isLoading: false, error: message });
      return { success: false, message };
    }
  },

  login: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.post('/auth/login', payload);
      const { user, token } = res.data.data;
      localStorage.setItem('habitatx_token', token);
      set({ user, token, isAuthenticated: true, isLoading: false, initialized: true });
      return { success: true, user };
    } catch (err) {
      const message =
        err.response?.data?.details?.[0]?.message ||
        err.response?.data?.message ||
        'Invalid credentials';
      set({ isLoading: false, error: message });
      return { success: false, message };
    }
  },

  updateProfile: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.put('/auth/profile', payload);
      set({ user: res.data.data.user, isLoading: false });
      return { success: true, user: res.data.data.user };
    } catch (err) {
      const message = err.response?.data?.message || 'Failed to update profile';
      set({ isLoading: false, error: message });
      return { success: false, message };
    }
  },

  logout: async () => {
    try {
      if (get().token) {
        await api.post('/auth/logout').catch(() => {});
      }
    } finally {
      localStorage.removeItem('habitatx_token');
      set({ user: null, token: null, isAuthenticated: false, error: null });
    }
  },
}));
