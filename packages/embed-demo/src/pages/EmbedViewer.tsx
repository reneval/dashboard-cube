import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { embedApi } from '../services/api';
import type { Dashboard, Widget } from '@dashboard/core/types/dashboard.types';
import type { MetricData, TableData } from '@dashboard/core/types/query.types';
import { MetricCard, DataTable } from '@dashboard/dashboard-builder';
import { Loader2, Shield, AlertTriangle, LayoutDashboard, BarChart3 } from 'lucide-react';

// Chart data type for unsupported widgets
interface ChartData {
  message: string;
}

type WidgetData = MetricData | TableData | ChartData | null;

// Simple widget renderer for embed view
const WidgetRenderer = ({ widget }: { widget: Widget }) => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<WidgetData>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Simulate data fetching (in production, this would query the API)
    const fetchWidgetData = async () => {
      try {
        setLoading(true);
        // Mock data generation based on widget type
        await new Promise(resolve => setTimeout(resolve, 500));

        if (widget.type === 'metric') {
          const trendDirection = Math.random() > 0.5 ? 'up' : 'down';
          const trendPercentage = Math.floor(Math.random() * 30);
          setData({
            value: Math.floor(Math.random() * 1000),
            label: widget.title,
            trend: {
              direction: trendDirection as 'up' | 'down',
              percentage: trendPercentage,
              period: '30d'
            },
            unit: widget.query?.aggregations?.[0]?.alias || ''
          });
        } else if (widget.type === 'table') {
          const rows = Array.from({ length: 5 }, (_, i) => ({
            id: i + 1,
            name: `Item ${i + 1}`,
            value: Math.floor(Math.random() * 100),
            status: i % 2 === 0 ? 'Active' : 'Inactive'
          }));
          setData({
            rows,
            columns: [
              { name: 'id', type: 'number' as const },
              { name: 'name', type: 'string' as const },
              { name: 'value', type: 'number' as const },
              { name: 'status', type: 'string' as const }
            ],
            totalRows: 5,
            page: 0,
            pageSize: 50
          });
        } else if (widget.type === 'chart') {
          setData({ message: 'Chart visualization would appear here' });
        }

        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load widget data');
        setLoading(false);
      }
    };

    fetchWidgetData();
  }, [widget]);

  if (loading) {
    return (
      <div className="ui-loading">
        <Loader2 size={32} className="ui-spinner lg" />
        <div className="ui-text-sm">Loading widget...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '2rem', backgroundColor: '#fee2e2', borderRadius: '0.375rem', border: '1px solid #fecaca' }}>
        <div style={{ color: '#991b1b', fontSize: '0.875rem' }}>
          <strong>Error:</strong> {error}
        </div>
      </div>
    );
  }

  if (widget.type === 'metric' && data && 'value' in data && 'label' in data) {
    return <MetricCard data={data as MetricData} />;
  }

  if (widget.type === 'table' && data && 'rows' in data && 'columns' in data) {
    return <DataTable data={data as TableData} />;
  }

  if (widget.type === 'chart') {
    return (
      <div className="ui-empty-state" style={{ border: '1px dashed var(--border)' }}>
        <BarChart3 size={48} className="ui-empty-state-icon" />
        <div className="ui-empty-state-description">
          Chart visualization would render here
        </div>
        <div className="ui-text-xs" style={{ color: 'var(--text-subtle)' }}>
          Configure: {widget.visualization?.chartType || 'line'} chart
        </div>
      </div>
    );
  }

  return (
    <div style={{
      padding: '3rem 1rem',
      backgroundColor: '#f9fafb',
      borderRadius: '0.375rem',
      textAlign: 'center',
      color: '#9ca3af',
      border: '1px dashed #d1d5db'
    }}>
      <div style={{ fontSize: '0.875rem' }}>
        Widget Type: {widget.type}
      </div>
    </div>
  );
};

export const EmbedViewer = () => {
  const [searchParams] = useSearchParams();
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const token = searchParams.get('token');

  useEffect(() => {
    if (!token) {
      setError('No embed token provided');
      setIsLoading(false);
      return;
    }

    const verifyAndLoadDashboard = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Verify the embed token
        const verifyResult = await embedApi.verifyToken(token);

        if (!verifyResult.valid) {
          setError('Invalid or expired embed token');
          setIsLoading(false);
          return;
        }

        // If token verification includes dashboard data, use it
        if (verifyResult.dashboard) {
          setDashboard(verifyResult.dashboard);
        } else {
          // Otherwise, we'd need to extract dashboardId from token and fetch
          setError('Dashboard data not available');
        }
      } catch (err: unknown) {
        console.error('Failed to verify embed token:', err);
        const errorMessage =
          err && typeof err === 'object' && 'response' in err &&
          err.response && typeof err.response === 'object' && 'data' in err.response &&
          err.response.data && typeof err.response.data === 'object' && 'message' in err.response.data
            ? String(err.response.data.message)
            : err instanceof Error
              ? err.message
              : 'Failed to load dashboard';
        setError(errorMessage);
      } finally {
        setIsLoading(false);
      }
    };

    verifyAndLoadDashboard();
  }, [token]);

  if (isLoading) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          backgroundColor: '#f9fafb',
        }}
      >
        <div className="ui-loading">
          <Shield size={48} style={{ color: 'var(--primary)' }} />
          <Loader2 size={32} className="ui-spinner lg" />
          <div className="ui-text-lg ui-font-semibold" style={{ color: 'var(--text)' }}>
            Loading dashboard...
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          backgroundColor: '#f9fafb',
        }}
      >
        <div style={{ maxWidth: '400px', padding: '2rem' }}>
          <div
            style={{
              padding: '1.5rem',
              backgroundColor: '#fee2e2',
              border: '1px solid #fecaca',
              borderRadius: '0.5rem',
              color: '#991b1b',
            }}
          >
            <div className="ui-info-box danger">
              <AlertTriangle className="ui-info-box-icon" />
              <div className="ui-info-box-content">
                <div className="ui-font-semibold" style={{ marginBottom: 'var(--space-2)' }}>
                  Failed to Load Dashboard
                </div>
                <div className="ui-text-sm">{error}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          backgroundColor: '#f9fafb',
        }}
      >
        <div style={{ maxWidth: '400px', padding: '2rem' }}>
          <div className="ui-empty-state">
            <LayoutDashboard size={64} className="ui-empty-state-icon" />
            <div className="ui-empty-state-title">No Dashboard Found</div>
            <div className="ui-empty-state-description">
              The requested dashboard could not be found.
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#ffffff', padding: '2rem' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.875rem', fontWeight: '700', marginBottom: '0.5rem', color: '#111827' }}>
          {dashboard.name}
        </h1>
        {dashboard.description && (
          <p style={{ color: '#6b7280', fontSize: '1rem' }}>{dashboard.description}</p>
        )}
      </div>

      {/* Render dashboard widgets */}
      <div style={{ display: 'grid', gap: '1.5rem' }}>
        {dashboard.widgets && dashboard.widgets.length > 0 ? (
          dashboard.widgets.map((widget) => (
            <div
              key={widget.id}
              style={{
                padding: '1.5rem',
                backgroundColor: 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '0.5rem',
                boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
              }}
            >
              <h2 style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '1rem', color: '#111827' }}>
                {widget.title}
              </h2>
              <WidgetRenderer widget={widget} />
            </div>
          ))
        ) : (
          <div className="ui-empty-state">
            <LayoutDashboard size={64} className="ui-empty-state-icon" />
            <div className="ui-empty-state-title">No widgets configured</div>
            <div className="ui-empty-state-description">
              Add widgets to this dashboard to see visualizations
            </div>
          </div>
        )}
      </div>

      {/* Debug info */}
      <div
        style={{
          marginTop: '2rem',
          padding: '1rem',
          backgroundColor: '#f0f9ff',
          border: '1px solid #bae6fd',
          borderRadius: '0.375rem',
          fontSize: '0.75rem',
          color: '#075985',
        }}
      >
        <div style={{ fontWeight: '600', marginBottom: '0.5rem' }}>Embed Info:</div>
        <div>Dashboard ID: {dashboard.id}</div>
        <div>Organization ID: {dashboard.organizationId}</div>
        <div>Widget Count: {dashboard.widgets?.length || 0}</div>
        <div>Token: {token?.substring(0, 20)}...</div>
      </div>
    </div>
  );
};
