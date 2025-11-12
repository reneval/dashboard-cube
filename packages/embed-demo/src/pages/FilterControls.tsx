import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DemoContainer } from '../components/DemoContainer';
import { CodeExample } from '../components/CodeExample';
import { dashboardApi, API_BASE_URL } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { DashboardEmbedSDK, type EmbedInstance } from '@dashboard/embed-sdk';
import type { Dashboard } from '@dashboard/core/types/dashboard.types';
import { Loader2, LayoutDashboard } from 'lucide-react';

export const FilterControls = () => {
  const { user, token } = useAuth();
  const [selectedDashboard, setSelectedDashboard] = useState<string>('');
  const [severityFilters, setSeverityFilters] = useState<string[]>(['Critical', 'High']);
  const [statusFilters, setStatusFilters] = useState<string[]>(['Open']);
  const [dateRange, setDateRange] = useState({ start: '2024-01-01', end: '2024-12-31' });
  const [isEmbedding, setIsEmbedding] = useState(false);
  const embedInstanceRef = useRef<EmbedInstance | null>(null);
  const sdkRef = useRef<DashboardEmbedSDK | null>(null);

  // Predefined filter options
  const severityOptions = [
    { value: 'Critical', label: 'Critical' },
    { value: 'High', label: 'High' },
    { value: 'Medium', label: 'Medium' },
    { value: 'Low', label: 'Low' },
  ];

  const statusOptions = [
    { value: 'Open', label: 'Open' },
    { value: 'In Progress', label: 'In Progress' },
    { value: 'Resolved', label: 'Resolved' },
    { value: 'Closed', label: 'Closed' },
  ];

  // Fetch dashboards
  const { data } = useQuery<Dashboard[]>({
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
      if (embedInstanceRef.current) {
        embedInstanceRef.current.destroy();
      }
    };
  }, [user, token]);

  // Embed dashboard when selection changes
  useEffect(() => {
    if (selectedDashboard && sdkRef.current) {
      embedDashboard();
    }
  }, [selectedDashboard]);

  // Update filters in real-time using SDK
  useEffect(() => {
    if (embedInstanceRef.current) {
      const filters = {
        severity: severityFilters,
        status: statusFilters,
        dateRange,
      };
      embedInstanceRef.current.updateFilters(filters);
    }
  }, [severityFilters, statusFilters, dateRange]);

  const embedDashboard = async () => {
    if (!selectedDashboard || !sdkRef.current) return;

    setIsEmbedding(true);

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

      // Embed with initial filters
      const embedInstance = await sdkRef.current.embed({
        dashboardId: selectedDashboard,
        containerId: 'dashboard-container',
        filters: {
          severity: severityFilters,
          status: statusFilters,
          dateRange,
        },
        theme: 'light',
        hideControls: false,
      });

      embedInstanceRef.current = embedInstance;
    } catch (error) {
      console.error('Failed to embed dashboard:', error);
    } finally {
      setIsEmbedding(false);
    }
  };

  const filterCode = `// Initialize SDK and embed
const sdk = new DashboardEmbedSDK({
  apiUrl: '${API_BASE_URL}',
  authToken: userToken,
});

const embedInstance = await sdk.embed({
  dashboardId: 'dashboard-123',
  containerId: 'dashboard-container',
  filters: {
    severity: ['Critical', 'High'],
    status: ['Open'],
    dateRange: { start: '2024-01-01', end: '2024-12-31' }
  }
});

// Update filters dynamically - NO iframe recreation!
embedInstance.updateFilters({
  severity: ${JSON.stringify(severityFilters)},
  status: ${JSON.stringify(statusFilters)},
  dateRange: ${JSON.stringify(dateRange)}
});

// Optionally refresh after filter update
embedInstance.refresh();`;

  const toggleFilter = (value: string, currentFilters: string[], setter: (val: string[]) => void) => {
    if (currentFilters.includes(value)) {
      setter(currentFilters.filter(f => f !== value));
    } else {
      setter([...currentFilters, value]);
    }
  };

  if (!dashboards || dashboards.length === 0) {
    return (
      <DemoContainer
        title="Filter Controls"
        description="Demonstrate real-time filtering using SDK updateFilters() method"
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
      title="Filter Controls"
      description="Demonstrate real-time filtering using SDK updateFilters() method"
    >
      <div className="ui-section">
        <h2 className="ui-section-title">
          Select Dashboard
        </h2>
        <select
          value={selectedDashboard}
          onChange={(e) => setSelectedDashboard(e.target.value)}
          className="ui-select"
        >
          {dashboards?.map((dashboard) => (
            <option key={dashboard.id} value={dashboard.id}>
              {dashboard.name}
            </option>
          ))}
        </select>
      </div>

      <div className="ui-section">
        <h2 className="ui-section-title">
          Interactive Filters
        </h2>
        <div className="ui-tile" style={{ marginBottom: '1.5rem', fontSize: '0.95rem', color: '#075985' }}>
          <strong>Real-time Updates:</strong> Modify the filters below to dynamically update the
          embedded dashboard using <code>embedInstance.updateFilters()</code>. Changes are applied
          instantly via PostMessage API - no iframe recreation or token regeneration needed!
        </div>

        <div style={{ display: 'grid', gap: '2rem', marginBottom: '2rem' }}>
          {/* Severity Filter */}
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '0.75rem' }}>
              Severity
            </h3>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              {severityOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => toggleFilter(option.value, severityFilters, setSeverityFilters)}
                  className="ui-btn"
                  style={{ borderColor: severityFilters.includes(option.value) ? 'var(--primary)' : undefined, background: severityFilters.includes(option.value) ? 'var(--primary-50)' : undefined, color: severityFilters.includes(option.value) ? 'var(--primary-600)' : undefined }}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Status Filter */}
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '0.75rem' }}>
              Status
            </h3>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              {statusOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => toggleFilter(option.value, statusFilters, setStatusFilters)}
                  className="ui-btn"
                  style={{ borderColor: statusFilters.includes(option.value) ? 'var(--success)' : undefined, background: statusFilters.includes(option.value) ? 'var(--success-50)' : undefined, color: statusFilters.includes(option.value) ? '#065f46' : undefined }}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Date Range Filter */}
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '0.75rem' }}>
              Date Range
            </h3>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <input
                type="date"
                value={dateRange.start}
                onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                className="ui-input"
                style={{ maxWidth: 220 }}
              />
              <span style={{ color: '#6b7280' }}>to</span>
              <input
                type="date"
                value={dateRange.end}
                onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                className="ui-input"
                style={{ maxWidth: 220 }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="ui-section">
        <h2 className="ui-section-title">
          Dashboard with Applied Filters
        </h2>

        <div
          id="dashboard-container"
          style={{ minHeight: '500px', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', overflow: 'hidden', backgroundColor: 'var(--bg-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          {isEmbedding && (
            <div className="ui-loading">
              <Loader2 size={32} className="ui-spinner lg" />
              <div className="ui-text-base">Loading dashboard...</div>
            </div>
          )}
        </div>

        <div className="ui-tile" style={{ marginTop: '1rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '0.75rem' }}>
            Active Filters:
          </h3>
          <div style={{ display: 'grid', gap: '0.5rem', fontSize: '0.875rem', color: '#4b5563' }}>
            <div>
              <strong>Severity:</strong>{' '}
              {severityFilters.length > 0 ? severityFilters.join(', ') : 'None'}
            </div>
            <div>
              <strong>Status:</strong>{' '}
              {statusFilters.length > 0 ? statusFilters.join(', ') : 'None'}
            </div>
            <div>
              <strong>Date Range:</strong> {dateRange.start} to {dateRange.end}
            </div>
          </div>
        </div>
      </div>

      {/* Info Box */}
      <div className="ui-tile" style={{ marginBottom: '2rem', fontSize: '0.95rem', color: '#166534', background: 'var(--success-50)', borderColor: '#86efac' }}>
        <div style={{ fontWeight: '600', marginBottom: '0.5rem' }}>Performance Optimization:</div>
        <div>
          This page uses <code>embedInstance.updateFilters()</code> for real-time filter updates:
          <ul style={{ marginTop: '0.5rem', marginLeft: '1.5rem' }}>
            <li>
              <strong>No iframe recreation</strong> - Updates happen via PostMessage API
            </li>
            <li>
              <strong>No token regeneration</strong> - Existing token remains valid
            </li>
            <li>
              <strong>Instant updates</strong> - Changes apply immediately
            </li>
            <li>
              <strong>Better UX</strong> - No loading flicker or page reflows
            </li>
            <li>
              <strong>Lower server load</strong> - Fewer API calls
            </li>
          </ul>
        </div>
      </div>

      <div>
        <h2 className="ui-section-title">
          Code Example
        </h2>
        <CodeExample code={filterCode} />
      </div>
    </DemoContainer>
  );
};
