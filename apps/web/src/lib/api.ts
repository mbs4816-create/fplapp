import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid - clear auth and redirect
      localStorage.removeItem('fpl-auth');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// API helper functions
export const playersApi = {
  getAll: (params?: { position?: string; team?: number; minPrice?: number; maxPrice?: number }) =>
    api.get('/api/players', { params }),
  getById: (id: number) => api.get(`/api/players/${id}`),
  getTopPicks: (gameweek: number, limit?: number) =>
    api.get('/api/expected-points/top', { params: { gameweek, limit } }),
};

export const fixturesApi = {
  getAll: (gameweek?: number) => api.get('/api/fixtures', { params: { gameweek } }),
  getDifficultyMatrix: (teamId: number, weeks?: number) =>
    api.get(`/api/fixtures/difficulty-matrix/${teamId}`, { params: { weeks } }),
};

export const teamsApi = {
  getAll: () => api.get('/api/teams'),
  getById: (id: number) => api.get(`/api/teams/${id}`),
};

export const userApi = {
  getSquads: () => api.get('/api/user/squads'),
  createSquad: (data: { name: string; players: number[] }) =>
    api.post('/api/user/squads', data),
  updateSquad: (id: number, data: { name?: string; players?: number[] }) =>
    api.put(`/api/user/squads/${id}`, data),
  deleteSquad: (id: number) => api.delete(`/api/user/squads/${id}`),
};

export const plannerApi = {
  getPlans: () => api.get('/api/planner'),
  createPlan: (data: { name: string; startGameweek: number; endGameweek: number }) =>
    api.post('/api/planner', data),
  optimize: (data: { squadIds: number[]; budget: number; weeks: number }) =>
    api.post('/api/planner/optimize', data),
  getChipSuggestions: (params: { startGW: number; endGW: number }) =>
    api.get('/api/planner/chip-suggestions', { params }),
};

export const templateApi = {
  getTop10k: (gameweek: number) =>
    api.get('/api/template/top10k', { params: { gameweek } }),
  compare: (squadIds: number[], gameweek: number) =>
    api.post('/api/template/compare', { squadIds, gameweek }),
};

export const simulationApi = {
  runSeason: (config: { iterations: number; startingSquad: number[]; chips: string[] }) =>
    api.post('/api/simulate/season', config),
  runQuick: (squadIds: number[], weeks: number) =>
    api.post('/api/simulate/quick', { squadIds, weeks }),
  getResult: (id: string) => api.get(`/api/simulate/${id}`),
};

export const subscriptionApi = {
  createCheckout: async (planId: string, billing: 'monthly' | 'yearly') => {
    const response = await api.post<{ checkoutUrl: string }>('/api/subscription/checkout', { planId, billing });
    return response.data;
  },
  verifySession: async (sessionId: string) => {
    const response = await api.get<{ status: string; tier: 'free' | 'plus' | 'elite' }>(`/api/subscription/verify/${sessionId}`);
    return response.data;
  },
  portal: async () => {
    const response = await api.post<{ url: string }>('/api/subscription/portal');
    return response.data;
  },
  cancel: async () => {
    const response = await api.post('/api/subscription/cancel');
    return response.data;
  },
  getStatus: async () => {
    const response = await api.get<{ tier: string; status: string; currentPeriodEnd?: string }>('/api/subscription/status');
    return response.data;
  },
};
