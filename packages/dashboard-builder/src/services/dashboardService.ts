import type { Dashboard } from '@dashboard/core';

/**
 * Dashboard Service - API Helper
 *
 * Provides clean API interface for dashboard CRUD operations
 */

/**
 * Get API base URL from environment or use default
 */
const getApiBaseUrl = (): string => {
  return import.meta.env?.VITE_API_URL || 'http://localhost:3000';
};

/**
 * Get auth token from context or localStorage
 */
const getAuthToken = (): string | null => {
  // Try to get from localStorage (set by AuthContext)
  return localStorage.getItem('auth_token') || null;
};

/**
 * Build headers for API requests
 */
const getHeaders = (): HeadersInit => {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const token = getAuthToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return headers;
};

export interface ListDashboardsOptions {
  limit?: number;
  offset?: number;
  search?: string;
}

export interface ListDashboardsResult {
  dashboards: Dashboard[];
  total: number;
  limit: number;
  offset: number;
}

/**
 * Fetch list of dashboards
 */
export async function fetchDashboards(
  options?: ListDashboardsOptions
): Promise<ListDashboardsResult> {
  const params = new URLSearchParams();
  if (options?.limit) params.append('limit', options.limit.toString());
  if (options?.offset) params.append('offset', options.offset.toString());
  if (options?.search) params.append('search', options.search);

  const url = `${getApiBaseUrl()}/api/dashboards?${params.toString()}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: getHeaders(),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to fetch dashboards: ${errorText}`);
  }

  return response.json();
}

/**
 * Fetch a single dashboard by ID
 */
export async function fetchDashboardById(id: string): Promise<Dashboard> {
  const url = `${getApiBaseUrl()}/api/dashboards/${id}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: getHeaders(),
  });

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('Dashboard not found');
    }
    const errorText = await response.text();
    throw new Error(`Failed to fetch dashboard: ${errorText}`);
  }

  return response.json();
}

/**
 * Create a new dashboard
 */
export async function createDashboard(
  data: {
    name: string;
    description?: string;
    templateId?: string;
    widgets?: any[];
    layout?: any[];
    globalFilters?: any[];
  }
): Promise<Dashboard> {
  const url = `${getApiBaseUrl()}/api/dashboards`;

  const response = await fetch(url, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to create dashboard: ${errorText}`);
  }

  return response.json();
}

/**
 * Update an existing dashboard
 */
export async function updateDashboard(
  id: string,
  updates: Partial<Dashboard>
): Promise<Dashboard> {
  const url = `${getApiBaseUrl()}/api/dashboards/${id}`;

  const response = await fetch(url, {
    method: 'PATCH',
    headers: getHeaders(),
    body: JSON.stringify(updates),
  });

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('Dashboard not found');
    }
    const errorText = await response.text();
    throw new Error(`Failed to update dashboard: ${errorText}`);
  }

  return response.json();
}

/**
 * Delete a dashboard
 */
export async function deleteDashboard(id: string): Promise<void> {
  const url = `${getApiBaseUrl()}/api/dashboards/${id}`;

  const response = await fetch(url, {
    method: 'DELETE',
    headers: getHeaders(),
  });

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('Dashboard not found');
    }
    const errorText = await response.text();
    throw new Error(`Failed to delete dashboard: ${errorText}`);
  }
}

/**
 * Clone a dashboard
 */
export async function cloneDashboard(id: string): Promise<Dashboard> {
  const url = `${getApiBaseUrl()}/api/dashboards/${id}/clone`;

  const response = await fetch(url, {
    method: 'POST',
    headers: getHeaders(),
  });

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('Dashboard not found');
    }
    const errorText = await response.text();
    throw new Error(`Failed to clone dashboard: ${errorText}`);
  }

  return response.json();
}
