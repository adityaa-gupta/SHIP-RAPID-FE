'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@/types/auth';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  setAuth: (user: User, accessToken: string) => void;
  setUser: (user: User) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,

      setAuth: (user, accessToken) => {
        // Keep the standalone key that the axios interceptor reads.
        // Never overwrite it with a falsy token — that would corrupt the session
        // (e.g. storing the string "null" and sending `Bearer null`).
        if (typeof window !== 'undefined' && accessToken) {
          localStorage.setItem('accessToken', accessToken);
        }
        set((state) => ({ user, accessToken: accessToken || state.accessToken }));
      },

      // Update only the user (profile save / getMe refresh) without touching the
      // token — localStorage.accessToken stays the source of truth.
      setUser: (user) => set({ user }),

      clearAuth: () => {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('accessToken');
        }
        set({ user: null, accessToken: null });
      },
    }),
    {
      name: 'auth-store',
      // accessToken is not persisted here — the standalone localStorage.accessToken key
      // is the source of truth (written by setAuth and updated by the axios interceptor on refresh)
      partialize: (state) => ({ user: state.user }),
    },
  ),
);
