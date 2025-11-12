import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DemoContainer } from '../components/DemoContainer';
import { CodeExample } from '../components/CodeExample';
import { useAuth } from '../context/AuthContext';
import {
  DashboardCanvas,
  WidgetPalette,
  DashboardToolbar,
  useDashboardStore,
  useDataContextStore,
} from '@dashboard/dashboard-builder';
import { dashboardApi } from '../services/api';
import { Palette, Loader2 } from 'lucide-react';

export const DashboardBuilder = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Get dashboard store methods
  const {
    currentDashboard,
    setCurrentDashboard,
    setIsEditing,
    loadDashboard,
    isLoading,
    isSaving,
  } = useDashboardStore();

  // Initialize data context store with user info
  const setUser = useDataContextStore((state) => state.setUser);

  useEffect(() => {
    if (user) {
      // Create a compatible User object with required properties
      setUser({
        ...user,
        name: user.email.split('@')[0], // Derive name from email
        teamIds: [],
        attributes: {},
        createdAt: new Date(),
      });
    }
  }, [user, setUser]);

  // Load dashboard from URL param or initialize new
  useEffect(() => {
    const dashboardId = searchParams.get('id');

    if (dashboardId) {
      // Load existing dashboard
      loadDashboard(dashboardId).catch((error) => {
        console.error('Failed to load dashboard:', error);
        setSaveMessage({
          type: 'error',
          text: `Failed to load dashboard: ${error instanceof Error ? error.message : 'Unknown error'}`
        });
      });
    } else if (!currentDashboard && user?.organizationId && user?.id) {
      // Initialize with a new dashboard only when user is loaded
      // This ensures organizationId and createdBy are valid UUIDs
      setCurrentDashboard({
        id: `dashboard-${Date.now()}`,
        name: 'New Dashboard',
        description: 'Created from embed demo',
        organizationId: user.organizationId,
        createdBy: user.id,
        widgets: [],
        layout: [],
        globalFilters: [],
        shareSettings: {
          isPublic: false,
          sharedWith: [],
          allowExport: true,
          allowClone: false,
        },
        embedSettings: {
          enabled: true,
          allowedOrigins: ['*'],
          hideControls: false,
          autoRefresh: false,
        },
        metadata: {
          tags: [],
        },
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      setIsEditing(true);
    }
  }, [searchParams, currentDashboard, setCurrentDashboard, setIsEditing, loadDashboard, user]);

  const handleAddWidget = () => {
    setIsPaletteOpen(true);
  };

  const handleSaveDashboard = async () => {
    if (!currentDashboard) return;

    setIsSaving(true);
    setSaveMessage(null);

    try {
      // Check if it's a new dashboard (temp ID) or existing
      const isNew = currentDashboard.id.startsWith('dashboard-');

      if (isNew) {
        // Create new dashboard
        const created = await dashboardApi.createDashboard({
          ...currentDashboard,
          id: undefined, // Let the API generate the ID
        });
        setCurrentDashboard(created);
        setSaveMessage({ type: 'success', text: 'Dashboard created successfully!' });
      } else {
        // Update existing dashboard
        const updated = await dashboardApi.updateDashboard(currentDashboard.id, currentDashboard);
        setCurrentDashboard(updated);
        setSaveMessage({ type: 'success', text: 'Dashboard saved successfully!' });
      }

      // Clear message after 3 seconds
      setTimeout(() => setSaveMessage(null), 3000);
    } catch (error) {
      console.error('Failed to save dashboard:', error);
      setSaveMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to save dashboard'
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoadDashboards = async () => {
    try {
      const dashboards = await dashboardApi.getDashboards();
      if (dashboards.length > 0) {
        setCurrentDashboard(dashboards[0]);
        setIsEditing(true);
      }
    } catch (error) {
      console.error('Failed to load dashboards:', error);
      setSaveMessage({
        type: 'error',
        text: 'Failed to load dashboards'
      });
    }
  };

  const codeExample = `import {
  DashboardCanvas,
  WidgetPalette,
  DashboardToolbar,
  useDashboardStore
} from '@dashboard/dashboard-builder';

// In your component
const {
  currentDashboard,
  setIsEditing,
  saveDashboard
} = useDashboardStore();

// Enable edit mode
setIsEditing(true);

// Render dashboard builder
<div>
  <DashboardToolbar
    onShowWidgetPalette={() => setIsPaletteOpen(true)}
  />
  <DashboardCanvas />
  <WidgetPalette
    isOpen={isPaletteOpen}
    onClose={() => setIsPaletteOpen(false)}
  />
</div>`;

  return (
    <DemoContainer
      title="Dashboard Builder"
      description="Build custom dashboards with drag-and-drop widgets using dashboard-builder package"
    >
      {/* Save/Load Controls */}
      <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '12px', alignItems: 'center' }}>
        <button
          onClick={handleSaveDashboard}
          disabled={isSaving || !currentDashboard}
          className="ui-btn ui-primary"
          style={{ opacity: isSaving || !currentDashboard ? 0.6 : 1, cursor: isSaving || !currentDashboard ? 'not-allowed' as const : 'pointer' }}
        >
          {isSaving ? 'Saving...' : 'Save Dashboard'}
        </button>

        <button
          onClick={handleLoadDashboards}
          className="ui-btn"
        >
          Load Dashboard
        </button>

        {saveMessage && (
          <div className={`ui-badge ${saveMessage.type === 'success' ? 'ui-success' : 'ui-danger'}`} style={{ display: 'inline-flex' }}>{saveMessage.text}</div>
        )}
      </div>

      {/* Dashboard Info */}
      <div style={{ marginBottom: '1.5rem' }}>
        <div className="ui-tile" style={{ marginBottom: '1rem' }}>
          <div style={{ fontSize: '0.875rem', color: '#075985', marginBottom: '0.5rem' }}>
            <strong>Dashboard Name:</strong> {currentDashboard?.name || 'Loading...'}
          </div>
          <div style={{ fontSize: '0.875rem', color: '#075985', marginBottom: '0.5rem' }}>
            <strong>Description:</strong> {currentDashboard?.description || 'N/A'}
          </div>
          <div style={{ fontSize: '0.875rem', color: '#075985' }}>
            <strong>Widgets:</strong> {currentDashboard?.widgets?.length || 0}
          </div>
        </div>

        <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '1rem' }}>
          This demo uses the full-featured dashboard-builder package with:
          <ul style={{ marginTop: '0.5rem', marginLeft: '1.5rem' }}>
            <li>Drag-and-drop widget placement with react-grid-layout</li>
            <li>Professional widget palette with 7+ widget types</li>
            <li>Zustand state management with persistence</li>
            <li>ABAC permission checking for secure rendering</li>
            <li>Template system for quick dashboard creation</li>
          </ul>
        </div>
      </div>

      {/* Dashboard Builder UI */}
      <div style={{ marginBottom: '2rem', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', overflow: 'hidden', minHeight: '600px', backgroundColor: '#ffffff' }}>
        {/* Toolbar */}
        <div style={{ borderBottom: '1px solid var(--border)', backgroundColor: 'var(--bg-muted)' }}>
          <DashboardToolbar
            onShowWidgetPalette={handleAddWidget}
            onBrowseDashboards={() => navigate('/dashboards')}
          />
        </div>

        {/* Canvas Area */}
        <div style={{ padding: '1rem', minHeight: '500px', position: 'relative' }}>
          {currentDashboard ? (
            <>
              <DashboardCanvas />

              {/* Empty State */}
              {(!currentDashboard.widgets || currentDashboard.widgets.length === 0) && (
                <div className="ui-empty-state" style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}>
                  <Palette size={64} className="ui-empty-state-icon" />
                  <div className="ui-empty-state-title">Your dashboard is empty</div>
                  <div className="ui-empty-state-description" style={{ marginBottom: 'var(--space-6)' }}>
                    Click "Add Widget" to get started
                  </div>
                  <button onClick={handleAddWidget} className="ui-btn ui-primary">
                    Add Widget
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="ui-loading" style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}>
              <Loader2 size={32} className="ui-spinner lg" />
              <div className="ui-text-base">Loading dashboard...</div>
            </div>
          )}
        </div>
      </div>

      {/* Widget Palette Sidebar */}
      <WidgetPalette isOpen={isPaletteOpen} onClose={() => setIsPaletteOpen(false)} />

      {/* Info Box */}
      <div className="ui-tile" style={{ marginBottom: '2rem', fontSize: '0.95rem', color: '#92400e', background: 'var(--warn-50)', borderColor: '#fde68a' }}>
        <div style={{ fontWeight: '600', marginBottom: '0.5rem' }}>Package Integration:</div>
        <div>
          This page demonstrates full integration with <code>@dashboard/dashboard-builder</code>:
          <ul style={{ marginTop: '0.5rem', marginLeft: '1.5rem' }}>
            <li>
              <strong>DashboardCanvas</strong> - Drag-and-drop layout with react-grid-layout
            </li>
            <li>
              <strong>WidgetPalette</strong> - Professional widget selection sidebar
            </li>
            <li>
              <strong>DashboardToolbar</strong> - Save, edit, and export controls
            </li>
            <li>
              <strong>useDashboardStore</strong> - Zustand state management
            </li>
            <li>
              <strong>useDataContextStore</strong> - User context and ABAC permissions
            </li>
          </ul>
        </div>
      </div>

      {/* Code Example */}
      <div>
        <h2 className="ui-section-title">
          Code Example
        </h2>
        <CodeExample code={codeExample} />
      </div>
    </DemoContainer>
  );
};
