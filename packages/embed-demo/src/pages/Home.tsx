import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { DemoContainer } from '../components/DemoContainer';
import { CodeExample } from '../components/CodeExample';
import { Shield, Palette, BarChart3, Zap, LayoutDashboard, Box, Filter, Construction, ArrowRight, Plus, Edit2, Eye, Clock, Loader2, TrendingUp } from 'lucide-react';
import { dashboardApi } from '../services/api';
import type { Dashboard } from '@dashboard/core/types/dashboard.types';

// Dashboard Preview Card Component
interface DashboardPreviewCardProps {
  dashboard: Dashboard;
  onEdit: (id: string) => void;
  onView: (id: string) => void;
}

const DashboardPreviewCard = ({ dashboard, onEdit, onView }: DashboardPreviewCardProps) => {
  const widgetCount = dashboard.widgets?.length || 0;
  const lastModified = dashboard.updatedAt ? new Date(dashboard.updatedAt).toLocaleDateString() : 'N/A';

  return (
    <div
      className="ui-card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        transition: 'all 0.2s ease',
        cursor: 'pointer',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-4px)';
        e.currentTarget.style.boxShadow = 'var(--shadow-md)';
        e.currentTarget.style.borderColor = 'var(--primary)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
        e.currentTarget.style.borderColor = 'var(--border)';
      }}
    >
      <div
        style={{
          height: 120,
          background: 'linear-gradient(135deg, var(--primary-50) 0%, var(--bg-muted) 100%)',
          borderRadius: 'var(--radius-md)',
          marginBottom: 'var(--space-4)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <LayoutDashboard size={48} style={{ color: 'var(--primary)', opacity: 0.3 }} />
        {widgetCount > 0 && (
          <div
            style={{
              position: 'absolute',
              bottom: 'var(--space-2)',
              right: 'var(--space-2)',
              background: 'var(--bg)',
              padding: '4px 8px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.75rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <TrendingUp size={12} />
            {widgetCount} widgets
          </div>
        )}
      </div>

      <h3 className="ui-text-lg ui-font-semibold" style={{ marginBottom: 'var(--space-2)' }}>
        {dashboard.name}
      </h3>
      <p className="ui-text-sm ui-muted" style={{ marginBottom: 'var(--space-4)', flex: 1, minHeight: '2.5rem' }}>
        {dashboard.description || 'No description provided'}
      </p>

      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-4)', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
        <Clock size={14} />
        <span>Updated {lastModified}</span>
      </div>

      <div className="ui-btn-group" style={{ gap: 'var(--space-2)' }}>
        <button onClick={() => onView(dashboard.id)} className="ui-btn ui-btn-sm" style={{ flex: 1 }}>
          <Eye size={14} />
          View
        </button>
        <button onClick={() => onEdit(dashboard.id)} className="ui-btn ui-btn-sm ui-primary" style={{ flex: 1 }}>
          <Edit2 size={14} />
          Edit
        </button>
      </div>
    </div>
  );
};

export const Home = () => {
  const navigate = useNavigate();

  // Fetch dashboards
  const { data: dashboardsData, isLoading: isLoadingDashboards } = useQuery({
    queryKey: ['dashboards'],
    queryFn: dashboardApi.getDashboards,
  });

  const dashboards = Array.isArray(dashboardsData) ? dashboardsData : [];
  const recentDashboards = dashboards
    .sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime())
    .slice(0, 6); // Show max 6 dashboards

  const handleEditDashboard = (dashboardId: string) => {
    navigate(`/dashboard-builder?id=${dashboardId}`);
  };

  const handleViewDashboard = (dashboardId: string) => {
    navigate(`/basic-embedding?dashboard=${dashboardId}`);
  };

  const installCode = `npm install @dashboard/embed-sdk`;

  const quickStartCode = `import { DashboardEmbedSDK } from '@dashboard/embed-sdk';

const sdk = new DashboardEmbedSDK({
  apiUrl: 'https://your-api-url.com',
  authToken: 'your-auth-token',
});

const embed = await sdk.embed({
  dashboardId: 'security-overview',
  containerId: 'dashboard-container',
  filters: { severity: ['Critical', 'High'] },
  theme: 'light',
});`;

  const features = [
    {
      icon: Shield,
      title: 'Secure by Design',
      description: 'JWT-based authentication with token expiration and origin validation',
    },
    {
      icon: Palette,
      title: 'Customizable',
      description: 'Control themes, filters, and dashboard behavior',
    },
    {
      icon: BarChart3,
      title: 'Interactive',
      description: 'Update filters, refresh data, and control dashboards programmatically',
    },
    {
      icon: Zap,
      title: 'Lightweight',
      description: 'Minimal footprint with sandboxed iframes for security',
    },
  ];

  const demos = [
    {
      path: '/dashboards',
      title: 'My Dashboards',
      description: 'View and manage your saved dashboards',
      icon: LayoutDashboard,
    },
    {
      path: '/basic-embedding',
      title: 'Basic Embedding',
      description: 'Learn how to embed a dashboard with minimal configuration',
      icon: Box,
    },
    {
      path: '/filter-controls',
      title: 'Filter Controls',
      description: 'Explore dynamic filtering and data manipulation',
      icon: Filter,
    },
    {
      path: '/dashboard-builder',
      title: 'Dashboard Builder',
      description: 'Build custom dashboards with drag-and-drop widgets',
      icon: Construction,
    },
  ];

  return (
    <DemoContainer
      title="Welcome to the Embed SDK Demo"
      description="Explore the features of the Dashboard Embed SDK with interactive examples and mock data."
    >
      <div className="ui-section ui-fade-in">
        <h2 className="ui-section-title">What is the Embed SDK?</h2>
        <p className="ui-text-base ui-muted" style={{ lineHeight: 1.75, marginBottom: 'var(--space-3)' }}>
          The Dashboard Embed SDK enables you to securely embed analytics dashboards into your applications
          with just a few lines of code. It provides a sandboxed iframe-based solution with JWT authentication,
          ensuring your data remains secure while providing a seamless user experience.
        </p>
        <p className="ui-text-base ui-muted" style={{ lineHeight: 1.75 }}>
          This demo uses <strong>mock data</strong> and runs entirely in your browser - no backend required!
        </p>
      </div>

      <div className="ui-section ui-slide-up">
        <h2 className="ui-section-title">Key Features</h2>
        <div className="ui-grid auto-fit-250">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div key={index} className="ui-feature-card">
                <div className="ui-feature-card-icon">
                  <Icon size={24} />
                </div>
                <h3 className="ui-feature-card-title">{feature.title}</h3>
                <p className="ui-feature-card-description">{feature.description}</p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="ui-section">
        <h2 className="ui-section-title">Quick Start</h2>
        <CodeExample title="Installation" code={installCode} language="bash" />
        <CodeExample title="Basic Usage" code={quickStartCode} language="typescript" />
      </div>

      {/* Recent Dashboards Section */}
      <div className="ui-section">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-5)' }}>
          <h2 className="ui-section-title" style={{ marginBottom: 0 }}>Your Dashboards</h2>
          <Link to="/dashboards" className="ui-btn ui-btn-sm ui-primary">
            <LayoutDashboard size={16} />
            View All Dashboards
          </Link>
        </div>

        {isLoadingDashboards && (
          <div className="ui-loading">
            <Loader2 size={32} className="ui-spinner lg" />
            <div className="ui-text-base">Loading dashboards...</div>
          </div>
        )}

        {!isLoadingDashboards && recentDashboards.length === 0 && (
          <div className="ui-empty-state">
            <LayoutDashboard size={64} className="ui-empty-state-icon" />
            <div className="ui-empty-state-title">No dashboards yet</div>
            <div className="ui-empty-state-description">
              Create your first dashboard to start visualizing your data
            </div>
            <Link to="/dashboard-builder" className="ui-btn ui-primary ui-btn-lg">
              <Plus size={20} />
              Create Your First Dashboard
            </Link>
          </div>
        )}

        {!isLoadingDashboards && recentDashboards.length > 0 && (
          <>
            <div className="ui-grid auto-fit-300" style={{ gap: 'var(--space-5)' }}>
              {recentDashboards.map((dashboard) => (
                <DashboardPreviewCard
                  key={dashboard.id}
                  dashboard={dashboard}
                  onEdit={handleEditDashboard}
                  onView={handleViewDashboard}
                />
              ))}
            </div>

            {dashboards.length > 6 && (
              <div style={{ textAlign: 'center', marginTop: 'var(--space-6)' }}>
                <Link to="/dashboards" className="ui-btn ui-primary">
                  <LayoutDashboard size={16} />
                  View All {dashboards.length} Dashboards
                </Link>
              </div>
            )}
          </>
        )}
      </div>

      <div>
        <h2 className="ui-section-title">Interactive Demos</h2>
        <div className="ui-grid auto-fit-300">
          {demos.map((demo) => {
            const Icon = demo.icon;
            return (
              <Link key={demo.path} to={demo.path} className="ui-feature-card" style={{ textDecoration: 'none' }}>
                <div className="ui-feature-card-icon">
                  <Icon size={24} />
                </div>
                <h3 className="ui-feature-card-title">{demo.title}</h3>
                <p className="ui-feature-card-description">{demo.description}</p>
                <div className="ui-btn ui-primary ui-btn-sm" style={{ marginTop: 'var(--space-4)', display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  Try it now
                  <ArrowRight size={14} />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </DemoContainer>
  );
};
