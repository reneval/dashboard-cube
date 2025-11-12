import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DemoContainer } from '../components/DemoContainer';
import { CodeExample } from '../components/CodeExample';
import { dashboardApi, API_BASE_URL } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { DashboardEmbedSDK, type EmbedInstance } from '@dashboard/embed-sdk';
import type { Dashboard } from '@dashboard/core/types/dashboard.types';
import { Loader2, LayoutDashboard, AlertCircle } from 'lucide-react';

export const BasicEmbedding = () => {
  const { user, token } = useAuth();
  const [selectedDashboard, setSelectedDashboard] = useState<string>('');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [embedError, setEmbedError] = useState<string | null>(null);
  const [isEmbedding, setIsEmbedding] = useState(false);
  const embedInstanceRef = useRef<EmbedInstance | null>(null);
  const sdkRef = useRef<DashboardEmbedSDK | null>(null);

  // Fetch available dashboards
  const { data, isLoading, error } = useQuery<Dashboard[]>({
    queryKey: ['dashboards'],
    queryFn: dashboardApi.getDashboards,
  });

  // Ensure dashboards is always an array
  const dashboards = Array.isArray(data) ? data : [];

  // Set first dashboard as selected when data loads
  useEffect(() => {
    if (dashboards && dashboards.length > 0 && !selectedDashboard) {
      setSelectedDashboard(dashboards[0].id);
    }
  }, [dashboards, selectedDashboard]);

  // Initialize SDK
  useEffect(() => {
    if (user && token) {
      sdkRef.current = new DashboardEmbedSDK({
        apiUrl: API_BASE_URL,
        authToken: token,
      });
    }

    return () => {
      // Cleanup on unmount
      if (embedInstanceRef.current) {
        embedInstanceRef.current.destroy();
      }
    };
  }, [user, token]);

  // Embed dashboard when selection changes
  useEffect(() => {
    if (selectedDashboard && sdkRef.current) {
      handleEmbed();
    }
  }, [selectedDashboard]);

  // Handle dashboard embedding
  const handleEmbed = async () => {
    if (!selectedDashboard || !sdkRef.current) return;

    setIsEmbedding(true);
    setEmbedError(null);

    try {
      // Clear previous embed
      const container = document.getElementById('dashboard-container');
      if (container) {
        container.innerHTML = '';
      }

      // Destroy previous instance
      if (embedInstanceRef.current) {
        embedInstanceRef.current.destroy();
      }

      // Embed the dashboard using SDK
      const embedInstance = await sdkRef.current.embed({
        dashboardId: selectedDashboard,
        containerId: 'dashboard-container',
        theme,
        hideControls: false,
        autoRefresh: false,
      });

      embedInstanceRef.current = embedInstance;

      // Add event listeners
      embedInstance.on('load', () => {
        console.log('Dashboard loaded successfully');
      });

      embedInstance.on('error', (error) => {
        console.error('Dashboard error:', error);
        setEmbedError(error.message || 'Failed to load dashboard');
      });
    } catch (error: unknown) {
      console.error('Failed to embed dashboard:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to embed dashboard';
      setEmbedError(errorMessage);
    } finally {
      setIsEmbedding(false);
    }
  };

  // Handle theme change
  const handleThemeChange = (newTheme: 'light' | 'dark') => {
    setTheme(newTheme);
    if (embedInstanceRef.current) {
      embedInstanceRef.current.setTheme(newTheme);
    }
  };

  // Handle refresh
  const handleRefresh = () => {
    if (embedInstanceRef.current) {
      embedInstanceRef.current.refresh();
    }
  };

  const embedCode = `import { DashboardEmbedSDK } from '@dashboard/embed-sdk';

// Initialize SDK
const sdk = new DashboardEmbedSDK({
  apiUrl: '${API_BASE_URL}',
  authToken: userToken,
});

// Embed dashboard
const embedInstance = await sdk.embed({
  dashboardId: '${selectedDashboard || 'dashboard-123'}',
  containerId: 'dashboard-container',
  theme: '${theme}',
  hideControls: false,
  autoRefresh: false,
});

// Listen to events
embedInstance.on('load', () => {
  console.log('Dashboard loaded');
});

embedInstance.on('error', (error) => {
  console.error('Error:', error);
});

// Programmatic controls
embedInstance.refresh();           // Refresh data
embedInstance.setTheme('dark');    // Change theme
embedInstance.updateFilters({...}); // Update filters
embedInstance.destroy();           // Cleanup`;

  if (isLoading) {
    return (
      <DemoContainer
        title="Basic Dashboard Embedding"
        description="Embed dashboards securely using the DashboardEmbedSDK package"
      >
        <div className="ui-loading">
          <Loader2 size={32} className="ui-spinner lg" />
          <div className="ui-text-base">Loading dashboards...</div>
        </div>
      </DemoContainer>
    );
  }

  if (error) {
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
    const isConnectionError = errorMessage.includes('Network Error') || errorMessage.includes('fetch');

    return (
      <DemoContainer
        title="Basic Dashboard Embedding"
        description="Embed dashboards securely using the DashboardEmbedSDK package"
      >
        <div style={{
          padding: '2rem',
          backgroundColor: '#fee2e2',
          border: '1px solid #fecaca',
          borderRadius: '0.5rem',
          color: '#991b1b',
        }}>
          <div style={{ fontWeight: '600', marginBottom: '0.5rem' }}>
            Error loading dashboards
          </div>
          <div style={{ fontSize: '0.875rem', marginBottom: '1rem' }}>
            {errorMessage}
          </div>
          {isConnectionError && (
            <div style={{
              padding: '1rem',
              backgroundColor: '#fef3c7',
              border: '1px solid #fde68a',
              borderRadius: '0.375rem',
              color: '#92400e',
              fontSize: '0.875rem',
            }}>
              <div style={{ fontWeight: '600', marginBottom: '0.5rem' }}>💡 Troubleshooting:</div>
              <ul style={{ marginLeft: '1.5rem', marginTop: '0.5rem' }}>
                <li>Make sure the API server is running on {API_BASE_URL}</li>
                <li>Check your <code>.env</code> file for correct VITE_API_URL</li>
                <li>Verify CORS is configured to allow requests from this origin</li>
              </ul>
            </div>
          )}
        </div>
      </DemoContainer>
    );
  }

  if (!dashboards || dashboards.length === 0) {
    return (
      <DemoContainer
        title="Basic Dashboard Embedding"
        description="Embed dashboards securely using the DashboardEmbedSDK package"
      >
        <div className="ui-empty-state">
          <LayoutDashboard size={64} className="ui-empty-state-icon" />
          <div className="ui-empty-state-title">No dashboards found</div>
          <div className="ui-empty-state-description">
            Create a dashboard in the{' '}
            <a href="/dashboard-builder" style={{ color: 'var(--primary)', textDecoration: 'underline' }}>
              Dashboard Builder
            </a>{' '}
            to get started.
          </div>
        </div>
      </DemoContainer>
    );
  }

  return (
    <DemoContainer
      title="Basic Dashboard Embedding"
      description="Embed dashboards securely using the DashboardEmbedSDK package"
    >
      <div className="ui-section">
        <h2 className="ui-section-title">
          How It Works
        </h2>
        <ol style={{ paddingLeft: '1.5rem', lineHeight: '1.75', color: '#4b5563' }}>
          <li>Initialize the DashboardEmbedSDK with your API URL and authentication token</li>
          <li>Call the <code>embed()</code> method with dashboard ID and container</li>
          <li>The SDK automatically generates a secure embed token via the API</li>
          <li>The SDK creates a sandboxed iframe and loads the dashboard</li>
          <li>Control the dashboard programmatically with the returned embed instance</li>
        </ol>
      </div>

      <div className="ui-section">
        <h2 className="ui-section-title">
          Select a Dashboard
        </h2>
        <select
          value={selectedDashboard}
          onChange={(e) => setSelectedDashboard(e.target.value)}
          className="ui-select"
          style={{ marginBottom: '12px' }}
        >
          {dashboards?.map((dashboard) => (
            <option key={dashboard.id} value={dashboard.id}>
              {dashboard.name} - {dashboard.description}
            </option>
          ))}
        </select>

        {/* Controls */}
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={handleRefresh}
            disabled={!embedInstanceRef.current}
            className="ui-btn ui-success"
            style={{ opacity: !embedInstanceRef.current ? 0.6 : 1, cursor: !embedInstanceRef.current ? 'not-allowed' as const : 'pointer' }}
          >
            Refresh
          </button>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>Theme:</span>
            <button
              onClick={() => handleThemeChange('light')}
              disabled={!embedInstanceRef.current}
              className="ui-btn"
              style={{ background: theme === 'light' ? 'var(--primary)' : undefined, color: theme === 'light' ? '#fff' : undefined, borderColor: theme === 'light' ? 'var(--primary)' : undefined, opacity: !embedInstanceRef.current ? 0.6 : 1, cursor: !embedInstanceRef.current ? 'not-allowed' as const : 'pointer' }}
            >
              Light
            </button>
            <button
              onClick={() => handleThemeChange('dark')}
              disabled={!embedInstanceRef.current}
              className="ui-btn"
              style={{ background: theme === 'dark' ? 'var(--primary)' : undefined, color: theme === 'dark' ? '#fff' : undefined, borderColor: theme === 'dark' ? 'var(--primary)' : undefined, opacity: !embedInstanceRef.current ? 0.6 : 1, cursor: !embedInstanceRef.current ? 'not-allowed' as const : 'pointer' }}
            >
              Dark
            </button>
          </div>
        </div>
      </div>

      {/* Error Display */}
      {embedError && (
        <div className="ui-badge ui-danger" style={{ display: 'inline-flex', marginBottom: '1rem' }}><strong>Error:</strong>&nbsp;{embedError}</div>
      )}

      {/* Embed Container */}
      <div className="ui-section">
        <h2 className="ui-section-title">
          Embedded Dashboard
        </h2>
        <div
          id="dashboard-container"
          style={{
            minHeight: '600px',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-md)',
            overflow: 'hidden',
            backgroundColor: 'var(--bg-muted)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {isEmbedding && (
            <div className="ui-loading">
              <Loader2 size={32} className="ui-spinner lg" />
              <div className="ui-text-base">Loading dashboard...</div>
            </div>
          )}
        </div>
      </div>

      {/* Info Box */}
      <div className="ui-tile" style={{ marginBottom: '2rem', fontSize: '0.95rem', color: '#075985' }}>
        <div style={{ fontWeight: '600', marginBottom: '0.5rem' }}>SDK Integration:</div>
        <div>
          This page uses <code>@dashboard/embed-sdk</code> for secure dashboard embedding:
          <ul style={{ marginTop: '0.5rem', marginLeft: '1.5rem' }}>
            <li>
              <strong>DashboardEmbedSDK</strong> - Main SDK class for embedding
            </li>
            <li>
              <strong>Automatic token generation</strong> - SDK handles token lifecycle
            </li>
            <li>
              <strong>Sandboxed iframes</strong> - Secure rendering with origin validation
            </li>
            <li>
              <strong>JWT authentication</strong> - Token-based security
            </li>
            <li>
              <strong>PostMessage API</strong> - Parent-iframe communication
            </li>
            <li>
              <strong>Programmatic controls</strong> - refresh(), setTheme(), updateFilters()
            </li>
            <li>
              <strong>Event handling</strong> - Listen to load, error, and custom events
            </li>
          </ul>
        </div>
      </div>

      {/* Code Example */}
      <div>
        <h2 className="ui-section-title">
          Code Example
        </h2>
        <CodeExample code={embedCode} />
      </div>
    </DemoContainer>
  );
};
