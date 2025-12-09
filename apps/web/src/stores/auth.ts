import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, SubscriptionTier } from '@fplapp/types';
import { api } from '../lib/api';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  
  // Actions
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
  checkAuth: () => Promise<void>;
  updateTier: (tier: SubscriptionTier) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      
      login: async (email: string, password: string) => {
        const response = await api.post('/api/auth/login', { email, password });
        const { user, token } = response.data;
        
        set({
          user,
          token,
          isAuthenticated: true,
          isLoading: false,
        });
        
        // Set token in API client
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      },
      
      register: async (email: string, password: string, name: string) => {
        const response = await api.post('/api/auth/register', { email, password, name });
        const { user, token } = response.data;
        
        set({
          user,
          token,
          isAuthenticated: true,
          isLoading: false,
        });
        
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      },
      
      logout: () => {
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
        });
        
        delete api.defaults.headers.common['Authorization'];
      },
      
      checkAuth: async () => {
        const { token } = get();
        
        if (!token) {
          set({ isLoading: false });
          return;
        }
        
        try {
          api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
          const response = await api.get('/api/auth/me');
          
          set({
            user: response.data,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch {
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
          });
          delete api.defaults.headers.common['Authorization'];
        }
      },
      
      updateTier: (tier: SubscriptionTier) => {
        const { user } = get();
        if (user) {
          set({
            user: { ...user, subscriptionTier: tier },
          });
        }
      },
    }),
    {
      name: 'fpl-auth',
      partialize: (state) => ({ token: state.token }),
    }
  )
);
