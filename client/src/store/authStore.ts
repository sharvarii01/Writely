import { create } from 'zustand';
import type { User } from '@/types';
import { authService } from '@/services/endpoints';

interface AuthState {
  user: User | null;
  isInitialized: boolean;
  isLoading: boolean;
  setUser: (user: User | null) => void;
  fetchMe: () => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isInitialized: false,
  isLoading: false,
  setUser: (user) => set({ user }),
  fetchMe: async () => {
    set({ isLoading: true });
    try {
      const data = await authService.me();
      set({ user: data.user, isInitialized: true, isLoading: false });
    } catch {
      set({ user: null, isInitialized: true, isLoading: false });
    }
  },
  logout: async () => {
    try {
      await authService.logout();
    } finally {
      set({ user: null });
    }
  },
}));
