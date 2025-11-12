import type { Widget, QueryResult, Filter } from '@dashboard/core';
import type { DataProvider } from '../widgets/types';
import { buildCubeQuery } from '../../utils/queryBuilder';

// Local helper to read API base URL (mirrors BaseWidget behavior)
const getApiBaseUrl = (): string => {
  return import.meta.env?.VITE_API_URL || 'http://localhost:3000';
};

// Build headers for API requests (mirrors dashboardService behavior)
const buildHeaders = (ctx?: { userId?: string }): HeadersInit => {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('auth_token') : null;
  if (token) headers['Authorization'] = `Bearer ${token}`;
  else if (ctx?.userId) headers['Authorization'] = `Bearer ${ctx.userId}`;
  return headers;
};

// ---- Cube.js Provider ----
export const cubeQueryProvider: DataProvider = {
  id: 'cubejs',
  canHandle: (widget: Widget) => Boolean(widget.query?.cube),
  fetch: async (widget: Widget, ctx, runtime?: { filters?: Filter[] }): Promise<QueryResult> => {
    const apiUrl = `${getApiBaseUrl()}/api/cubes/query`;
    const cubeQuery = buildCubeQuery(widget);

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: buildHeaders(ctx),
      body: JSON.stringify({ query: cubeQuery, filters: runtime?.filters || [] }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Cube query failed: ${text}`);
    }

    return response.json();
  },
};

// ---- Legacy/SQL Provider ----
export const sqlQueryProvider: DataProvider = {
  id: 'sql',
  canHandle: (widget: Widget) => !widget.query?.cube,
  fetch: async (widget: Widget, dataContext, runtime?: { filters?: Filter[] }): Promise<QueryResult> => {
    const apiUrl = `${getApiBaseUrl()}/api/query/execute`;

    const requestBody = {
      query: widget.query,
      dataContext,
      // Merge runtime filters with widget-defined ones
      filters: [...(widget.filters || []), ...((runtime?.filters) || [])],
      widgetConfig: {
        type: widget.type,
        title: widget.title,
        config: widget.query,
        visualization: widget.visualization,
      },
    };

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: buildHeaders(dataContext),
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Query failed: ${text}`);
    }

    return response.json();
  },
};
