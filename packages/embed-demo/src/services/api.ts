import axios, { AxiosInstance } from 'axios';
import type {
  Dashboard,
  Widget,
  WidgetFilter
} from '@dashboard/core/types/dashboard.types';

// API Configuration
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

// Create axios instance
const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add JWT token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid - clear auth and redirect to login
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Types
export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: {
    id: string;
    email: string;
    organizationId: string;
    roles: string[];
  };
}

// Filter value types - can be string, number, boolean, Date, or array of these
export type FilterValue = string | number | boolean | Date | string[] | number[];

// Query filter type
export interface QueryFilter {
  dimension: string;
  operator: string;
  values: FilterValue[];
}

// Data row type - flexible record with string keys and various value types
export type DataRow = Record<string, string | number | boolean | null | undefined>;

export interface EmbedTokenRequest {
  dashboardId: string;
  filters?: Record<string, FilterValue>;
  theme?: 'light' | 'dark';
  expiresIn?: number;
}

export interface EmbedTokenResponse {
  token: string;
  expiresAt: string;
}

export interface QueryRequest {
  query: string;
  organizationId: string;
}

export interface QueryResponse {
  data: DataRow[];
  query: {
    dimensions: string[];
    measures: string[];
    filters?: QueryFilter[];
  };
}

// Authentication API
export const authApi = {
  login: async (credentials: LoginCredentials): Promise<LoginResponse> => {
    const response = await apiClient.post<LoginResponse>('/auth/login', credentials);
    return response.data;
  },

  logout: async (): Promise<void> => {
    await apiClient.post('/auth/logout');
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
  },

  getCurrentUser: async () => {
    const response = await apiClient.get('/auth/me');
    return response.data;
  },
};

// Dashboard API
export const dashboardApi = {
  getDashboards: async (): Promise<Dashboard[]> => {
    const response = await apiClient.get<Dashboard[]>('/dashboards');
    return response.data;
  },

  getDashboard: async (dashboardId: string): Promise<Dashboard> => {
    const response = await apiClient.get<Dashboard>(`/dashboards/${dashboardId}`);
    return response.data;
  },

  createDashboard: async (dashboard: Partial<Dashboard>): Promise<Dashboard> => {
    const response = await apiClient.post<Dashboard>('/dashboards', dashboard);
    return response.data;
  },

  updateDashboard: async (dashboardId: string, dashboard: Partial<Dashboard>): Promise<Dashboard> => {
    const response = await apiClient.put<Dashboard>(`/dashboards/${dashboardId}`, dashboard);
    return response.data;
  },

  deleteDashboard: async (dashboardId: string): Promise<void> => {
    await apiClient.delete(`/dashboards/${dashboardId}`);
  },
};

// Embed API
export const embedApi = {
  generateToken: async (request: EmbedTokenRequest): Promise<EmbedTokenResponse> => {
    const response = await apiClient.post<EmbedTokenResponse>('/embed/token', request);
    return response.data;
  },

  verifyToken: async (token: string): Promise<{ valid: boolean; dashboard?: Dashboard }> => {
    const response = await apiClient.post('/embed/verify', { token });
    return response.data;
  },

  refreshToken: async (token: string): Promise<EmbedTokenResponse> => {
    const response = await apiClient.post<EmbedTokenResponse>('/embed/refresh', { token });
    return response.data;
  },

  revokeToken: async (token: string): Promise<void> => {
    await apiClient.post('/embed/revoke', { token });
  },
};

// Widget API
export const widgetApi = {
  getWidgets: async (): Promise<Widget[]> => {
    const response = await apiClient.get<Widget[]>('/widgets');
    return response.data;
  },

  getWidget: async (widgetId: string): Promise<Widget> => {
    const response = await apiClient.get<Widget>(`/widgets/${widgetId}`);
    return response.data;
  },

  executeQuery: async (request: QueryRequest): Promise<QueryResponse> => {
    const response = await apiClient.post<QueryResponse>('/widgets/query', request);
    return response.data;
  },
};

// Filter API
export const filterApi = {
  getAvailableFilters: async (dashboardId: string): Promise<WidgetFilter[]> => {
    const response = await apiClient.get<WidgetFilter[]>(`/dashboards/${dashboardId}/filters`);
    return response.data;
  },

  getFilterOptions: async (filterId: string): Promise<{ label: string; value: string; count?: number }[]> => {
    const response = await apiClient.get(`/filters/${filterId}/options`);
    return response.data;
  },
};

// Export default API object
export const api = {
  auth: authApi,
  dashboard: dashboardApi,
  embed: embedApi,
  widget: widgetApi,
  filter: filterApi,
};

export default api;
