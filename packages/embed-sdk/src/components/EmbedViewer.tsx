import React, { useEffect, useState, useCallback } from 'react';
import type { Dashboard, Widget } from '@dashboard/core';
import { getJWTService, type EmbedTokenPayload } from '../security/jwt.service';

interface EmbedViewerProps {
  token?: string;
  apiUrl: string;
  theme?: 'light' | 'dark' | 'auto';
}

interface EmbedMessage {
  type: string;
  data?: unknown;
  timestamp: number;
  token: string;
}

/**
 * EmbedViewer - Sandboxed dashboard viewer for iframe embedding
 *
 * This component runs inside the iframe created by DashboardEmbedSDK.
 * It provides a secure, restricted view of a dashboard with no editing capabilities.
 */
export const EmbedViewer: React.FC<EmbedViewerProps> = ({
  token,
  apiUrl,
  theme: initialTheme,
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [tokenPayload, setTokenPayload] = useState<EmbedTokenPayload | null>(null);
  const [currentTheme, setCurrentTheme] = useState<'light' | 'dark' | 'auto'>(
    initialTheme || 'auto'
  );
  const [filters, setFilters] = useState<Record<string, unknown>>({});

  /**
   * Verify embed token and extract payload
   */
  useEffect(() => {
    const verifyToken = async () => {
      if (!token) {
        setError('No embed token provided');
        setLoading(false);
        return;
      }

      try {
        const jwtService = getJWTService();
        const result = await jwtService.verifyEmbedToken(token);

        if (!result.valid || !result.payload) {
          setError(result.error || 'Invalid embed token');
          setLoading(false);
          return;
        }

        // Validate origin
        const parentOrigin = window.location.ancestorOrigins?.[0] || document.referrer;
        if (parentOrigin && !jwtService.validateOrigin(result.payload, parentOrigin)) {
          setError('Origin not allowed for this embed');
          setLoading(false);
          return;
        }

        setTokenPayload(result.payload);
        setFilters(result.payload.filters || {});
        if (result.payload.theme) {
          setCurrentTheme(result.payload.theme);
        }
      } catch (err) {
        console.error('Token verification failed:', err);
        setError('Failed to verify embed token');
        setLoading(false);
      }
    };

    verifyToken();
  }, [token]);

  /**
   * Load dashboard data
   */
  useEffect(() => {
    const loadDashboard = async () => {
      if (!tokenPayload) return;

      try {
        const response = await fetch(
          `${apiUrl}/dashboards/${tokenPayload.dashboardId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'X-Organization-Id': tokenPayload.organizationId,
            },
          }
        );

        if (!response.ok) {
          throw new Error('Failed to load dashboard');
        }

        const data = await response.json();
        setDashboard(data);
        setLoading(false);
      } catch (err) {
        console.error('Failed to load dashboard:', err);
        setError('Failed to load dashboard');
        setLoading(false);
      }
    };

    loadDashboard();
  }, [tokenPayload, token, apiUrl]);

  /**
   * Setup message listener for communication with parent
   */
  useEffect(() => {
    const handleMessage = (event: MessageEvent<EmbedMessage>) => {
      // Validate message structure
      if (!event.data || typeof event.data !== 'object') {
        return;
      }

      const { type, data, token: messageToken } = event.data;

      // Verify token in message matches our token
      if (messageToken !== token) {
        console.warn('Message token mismatch');
        return;
      }

      // Handle different message types
      switch (type) {
        case 'updateFilters':
          handleUpdateFilters(data as Record<string, any>);
          break;

        case 'refresh':
          handleRefresh();
          break;

        case 'setTheme':
          handleSetTheme(data?.theme);
          break;

        default:
          console.warn('Unknown message type:', type);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [token, tokenPayload]);

  /**
   * Handle filter updates from parent
   */
  const handleUpdateFilters = useCallback((newFilters: Record<string, any>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
    sendMessageToParent('filtersUpdated', { filters: newFilters });
  }, []);

  /**
   * Handle refresh request from parent
   */
  const handleRefresh = useCallback(() => {
    if (!tokenPayload) return;

    setLoading(true);
    // Reload dashboard data
    fetch(`${apiUrl}/dashboards/${tokenPayload.dashboardId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Organization-Id': tokenPayload.organizationId,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        setDashboard(data);
        setLoading(false);
        sendMessageToParent('refreshComplete', { success: true });
      })
      .catch((err) => {
        console.error('Refresh failed:', err);
        setLoading(false);
        sendMessageToParent('refreshComplete', { success: false, error: err.message });
      });
  }, [tokenPayload, token, apiUrl]);

  /**
   * Handle theme change from parent
   */
  const handleSetTheme = useCallback((theme: 'light' | 'dark' | 'auto') => {
    if (theme) {
      setCurrentTheme(theme);
      sendMessageToParent('themeChanged', { theme });
    }
  }, []);

  /**
   * Send message to parent window
   */
  const sendMessageToParent = (type: string, data?: any) => {
    if (!window.parent) return;

    window.parent.postMessage(
      {
        type,
        data,
        timestamp: Date.now(),
        source: 'dashboard-embed',
      },
      '*' // In production, use specific origin from token
    );
  };

  /**
   * Apply theme to document
   */
  useEffect(() => {
    const resolvedTheme =
      currentTheme === 'auto'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
        : currentTheme;

    document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
  }, [currentTheme]);

  /**
   * Notify parent when dashboard loads
   */
  useEffect(() => {
    if (dashboard && !loading) {
      sendMessageToParent('dashboardLoaded', {
        dashboardId: dashboard.id,
        widgetCount: dashboard.widgets.length,
      });
    }
  }, [dashboard, loading]);

  // Render loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <p className="mt-4 text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  // Render error state
  if (error) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="text-center max-w-md p-6">
          <div className="text-4xl mb-4">⚠️</div>
          <h2 className="text-xl font-semibold mb-2 text-foreground">
            Unable to Load Dashboard
          </h2>
          <p className="text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  // Render dashboard
  if (!dashboard) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <p className="text-muted-foreground">No dashboard available</p>
      </div>
    );
  }

  return (
    <div className="embed-viewer h-screen w-full bg-white dark:bg-gray-900 overflow-auto">
      {/* Header (optional, can be hidden via hideControls) */}
      <div className="border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 sticky top-0 z-10">
        <div className="px-4 py-3">
          <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            {dashboard.name}
          </h1>
          {dashboard.description && (
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {dashboard.description}
            </p>
          )}
        </div>
      </div>

      {/* Dashboard Content - Simple Grid Layout */}
      <div className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {dashboard.widgets.map((widget) => (
            <EmbedWidget key={widget.id} widget={widget} filters={filters} />
          ))}
        </div>

        {dashboard.widgets.length === 0 && (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400">
            No widgets to display
          </div>
        )}
      </div>

      {/* Footer with branding */}
      <div className="border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 py-2 px-4 text-center">
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Powered by Dashboard Platform
        </p>
      </div>
    </div>
  );
};

/**
 * EmbedWidget - Simple widget renderer for embedded view
 */
const EmbedWidget: React.FC<{ widget: Widget; filters: Record<string, any> }> = ({
  widget,
  filters,
}) => {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 p-4">
      <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
        {widget.title}
      </h3>
      <div className="text-xs text-gray-500 dark:text-gray-400">
        {widget.type === 'chart' && '📊 Chart Widget'}
        {widget.type === 'table' && '📋 Table Widget'}
        {widget.type === 'metric' && '📈 Metric Widget'}
        {widget.type === 'filter' && '🔍 Filter Widget'}
      </div>
      <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
        {Object.keys(filters).length > 0 && (
          <span>Filters applied: {Object.keys(filters).length}</span>
        )}
      </div>
    </div>
  );
};

/**
 * EmbedViewerApp - Standalone app for embed viewer
 *
 * This component is used as the entry point for the embed viewer page.
 */
export const EmbedViewerApp: React.FC = () => {
  const [params, setParams] = useState<{
    token?: string;
    dashboardId?: string;
    theme?: 'light' | 'dark' | 'auto';
    hideControls?: boolean;
  }>({});

  useEffect(() => {
    // Parse URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    setParams({
      token: urlParams.get('token') || undefined,
      dashboardId: urlParams.get('dashboardId') || undefined,
      theme: (urlParams.get('theme') as any) || 'auto',
      hideControls: urlParams.get('hideControls') === 'true',
    });
  }, []);

  const apiUrl = import.meta.env.VITE_API_URL || '/api';

  return (
    <EmbedViewer
      token={params.token}
      apiUrl={apiUrl}
      theme={params.theme}
    />
  );
};

export default EmbedViewerApp;
