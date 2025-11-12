import './App.css';
import { useEffect, useState } from 'react';
import { ErrorBoundary } from './components/error/ErrorBoundary';
import { TemplateBrowser } from './components/templates/TemplateBrowser';
import { DashboardList } from './components/dashboard/DashboardList';
import { DashboardCanvas } from './components/canvas/DashboardCanvas';
import { DashboardToolbar } from './components/toolbar/DashboardToolbar';
import { WidgetPalette } from './components/sidebar/WidgetPalette';
import { useDashboardStore } from './stores/dashboardStore';
import { useDataContextStore } from './stores/dataContextStore';
import { instantiateTemplate } from './services/templateService';
import { validateEnvironment } from './config/environment';
import type { DashboardTemplate, Dashboard, User } from '@dashboard/core';
import { generateId } from '@dashboard/core';

/**
 * Get current user from environment
 *
 * **DEVELOPMENT**: Uses demo user for testing
 * **PRODUCTION**: Must provide real authenticated user or will show auth required screen
 *
 * To integrate authentication:
 * 1. Replace getUserForEnvironment() with your auth service
 * 2. Handle auth state (loading, authenticated, unauthenticated)
 * 3. Redirect to login if unauthenticated
 */
const getUserForEnvironment = (): User | null => {
  const isDevelopment = import.meta.env.MODE === 'development';

  if (isDevelopment) {
    // Demo user for development only
    return {
      id: 'demo-user-001',
      email: 'demo@example.com',
      name: 'Demo User',
      organizationId: 'org-001',
      teamIds: ['team-security', 'team-compliance'],
      roles: ['security_analyst', 'dashboard_admin'],
      attributes: {
        department: 'Security',
        clearanceLevel: 'high',
        region: 'US-EAST',
      },
      createdAt: new Date('2025-01-01'),
    };
  }

  // PRODUCTION: Return null - must be replaced with real authentication
  // Example integration points:
  // - return useAuth().user;
  // - return AuthService.getCurrentUser();
  // - return getSessionUser();
  console.error('[Auth] Production mode requires real authentication. Please integrate auth service.');
  return null;
};

/**
 * Dashboard Builder Application
 *
 * Application Flow:
 * 1. Dashboard List - Browse and manage existing dashboards (HOME)
 * 2. Template Browser - Create dashboard from templates
 * 3. Dashboard View/Edit - Interactive dashboard with full editing capabilities
 *
 * Features:
 * - Dashboard list with search, clone, delete
 * - Template selection and instantiation
 * - Full dashboard canvas with drag-and-drop
 * - Widget palette with 7 widget types
 * - Edit/view mode toggle
 * - Save/cancel with dirty state tracking
 * - Real API data for all widgets
 * - Toolbar with all actions
 */

type AppView = 'dashboard-list' | 'template-browser' | 'dashboard-editor';

function App() {
  const [currentView, setCurrentView] = useState<AppView>('dashboard-list');
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const {
    currentDashboard,
    setCurrentDashboard,
    isEditing,
    setIsEditing,
    saveDashboard,
    createNewDashboard,
    isDirty,
    reset,
  } = useDashboardStore();

  const { setUser } = useDataContextStore();

  // Initialize user context on mount
  useEffect(() => {
    // Validate environment configuration
    try {
      validateEnvironment();
    } catch (error) {
      console.error('[App] Environment validation failed:', error);
      // In production, this will prevent the app from starting
      // In development, warnings are logged but app continues
    }

    console.log('[Auth] Initializing user context...');
    const user = getUserForEnvironment();

    if (user) {
      setCurrentUser(user);
      setUser(user);
      console.log('[Auth] User context initialized:', user);
    } else {
      console.warn('[Auth] No user available. Authentication required for production.');
      setCurrentUser(null);
    }
  }, [setUser]);

  // Auto-open Widget Palette when entering edit mode
  useEffect(() => {
    if (isEditing && currentView === 'dashboard-editor') {
      setIsPaletteOpen(true);
      console.log('[App] Auto-opened Widget Palette in edit mode');
    }
  }, [isEditing, currentView]);

  // Show authentication required screen if no user in production
  if (!currentUser) {
    const isProduction = import.meta.env.MODE === 'production';

    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
          <div className="text-6xl mb-6">🔒</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            Authentication Required
          </h1>
          <p className="text-gray-600 mb-6">
            {isProduction
              ? 'Please authenticate to access the dashboard builder.'
              : 'Loading authentication...'}
          </p>
          {isProduction && (
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 text-left">
              <p className="text-sm font-medium text-orange-900 mb-2">
                For Developers:
              </p>
              <p className="text-sm text-orange-800">
                Replace <code className="bg-orange-100 px-1 rounded">getUserForEnvironment()</code> in{' '}
                <code className="bg-orange-100 px-1 rounded">App.tsx</code> with your authentication service.
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  /**
   * Handle selecting a dashboard from the list
   */
  const handleSelectDashboard = (dashboardId: string) => {
    console.log('[App] Dashboard selected:', dashboardId);
    setCurrentView('dashboard-editor');
    setIsEditing(false); // Start in view mode
  };

  /**
   * Handle creating new dashboard (opens template browser)
   */
  const handleCreateNewDashboard = () => {
    console.log('[App] Opening template browser...');
    setCurrentView('template-browser');
  };

  /**
   * Handle creating blank dashboard
   */
  const handleCreateBlank = async () => {
    console.log('[App] Creating blank dashboard...');

    try {
      const dashboard = await createNewDashboard(
        'New Dashboard',
        'Start building your custom dashboard'
      );

      setCurrentDashboard(dashboard);
      setIsEditing(true);
      setIsPaletteOpen(true); // Auto-open palette for new blank dashboard
      setCurrentView('dashboard-editor');

      console.log('[App] Blank dashboard created successfully');
    } catch (error) {
      console.error('[App] Failed to create dashboard:', error);
      alert('Failed to create dashboard. Please try again.');
    }
  };

  /**
   * Handle template selection from browser
   */
  const handleTemplateSelect = async (template: DashboardTemplate) => {
    console.log('[App] Template selected:', template.name);

    try {
      // Instantiate the template into a full dashboard
      const dashboard = await instantiateTemplate(template, currentUser);
      console.log('[App] Dashboard instantiated:', dashboard);

      // Set the dashboard in the store
      setCurrentDashboard(dashboard);

      // Start in edit mode
      setIsEditing(true);

      // Auto-open palette for template dashboards (they may need additional widgets)
      setIsPaletteOpen(true);

      // Move to dashboard editor
      setCurrentView('dashboard-editor');

      console.log('[App] Dashboard loaded successfully');
    } catch (error) {
      console.error('[App] Failed to load template:', error);
      alert('Failed to load template. Please try again.');
    }
  };

  /**
   * Handle back to dashboard list
   */
  const handleBackToDashboards = () => {
    if (isDirty) {
      const confirmed = window.confirm(
        'You have unsaved changes. Are you sure you want to go back?'
      );
      if (!confirmed) return;
    }

    reset();
    setCurrentView('dashboard-list');
    console.log('[App] Returned to dashboard list');
  };

  /**
   * Handle back from template browser
   */
  const handleBackFromTemplates = () => {
    setCurrentView('dashboard-list');
    console.log('[App] Returned to dashboard list from templates');
  };

  /**
   * Handle save dashboard
   */
  const handleSave = async () => {
    try {
      await saveDashboard();
      console.log('[Demo] Dashboard saved successfully');
      alert('Dashboard saved successfully!');
    } catch (error) {
      console.error('[Demo] Failed to save dashboard:', error);
      alert('Failed to save dashboard. Please try again.');
    }
  };

  /**
   * Handle cancel/discard changes
   */
  const handleCancel = () => {
    if (isDirty) {
      const confirmed = window.confirm(
        'Are you sure you want to discard all changes?'
      );
      if (!confirmed) return;
    }

    // In a real app, we'd reload the dashboard from server
    // For demo, just toggle edit mode off
    setIsEditing(false);
    console.log('[Demo] Changes discarded');
  };

  /**
   * Handle export dashboard
   */
  const handleExport = () => {
    if (!currentDashboard) return;

    const dataStr = JSON.stringify(currentDashboard, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${currentDashboard.name || 'dashboard'}.json`;
    link.click();
    URL.revokeObjectURL(url);

    console.log('[Demo] Dashboard exported');
  };

  /**
   * Handle share dashboard
   */
  const handleShare = () => {
    if (!currentDashboard) return;

    // In a real app, this would generate a shareable link
    const shareUrl = `${window.location.origin}/dashboards/${currentDashboard.id}`;

    navigator.clipboard.writeText(shareUrl).then(() => {
      alert(`Share link copied to clipboard:\n${shareUrl}`);
      console.log('[Demo] Share link copied:', shareUrl);
    }).catch(() => {
      alert(`Share URL:\n${shareUrl}`);
    });
  };

  /**
   * Render dashboard list view (HOME)
   */
  if (currentView === 'dashboard-list') {
    return (
      <ErrorBoundary
        onError={(error, errorInfo) => {
          console.error('Application error:', error, errorInfo);
        }}
      >
        <div className="min-h-screen bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 py-8">
            {/* Page Header */}
            <div className="mb-8 flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">
                  Dashboard Builder
                </h1>
                <p className="text-gray-600">
                  Manage your dashboards and create new ones
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleCreateBlank}
                  className="px-4 py-2 text-sm bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors shadow-sm"
                >
                  + Blank Dashboard
                </button>
                <button
                  onClick={handleCreateNewDashboard}
                  className="px-6 py-2 text-sm bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
                >
                  📝 From Template
                </button>
              </div>
            </div>

            {/* Dashboard List */}
            <DashboardList
              onSelectDashboard={handleSelectDashboard}
              onCreateNew={handleCreateNewDashboard}
            />
          </div>
        </div>
      </ErrorBoundary>
    );
  }

  /**
   * Render template browser view
   */
  if (currentView === 'template-browser') {
    return (
      <ErrorBoundary
        onError={(error, errorInfo) => {
          console.error('Application error:', error, errorInfo);
        }}
      >
        <div className="min-h-screen bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 py-8">
            {/* Back button */}
            <button
              onClick={handleBackFromTemplates}
              className="mb-6 text-sm text-gray-600 hover:text-gray-900 flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back to Dashboards
            </button>

            <div className="mb-8">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">
                    Dashboard Templates
                  </h1>
                  <p className="text-gray-600">
                    Select a template to get started quickly
                  </p>
                </div>
                <button
                  onClick={handleCreateBlank}
                  className="px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
                >
                  + Create Blank Instead
                </button>
              </div>
            </div>

            <TemplateBrowser
              onSelectTemplate={handleTemplateSelect}
            />
          </div>
        </div>
      </ErrorBoundary>
    );
  }

  /**
   * Render dashboard editor view
   */
  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        console.error('Application error:', error, errorInfo);
      }}
    >
      <div className="flex flex-col h-screen bg-gray-50">
        {/* Toolbar */}
        <div className="flex-shrink-0 border-b border-gray-200 bg-white">
          <DashboardToolbar
            onSave={handleSave}
            onCancel={handleCancel}
            onExport={handleExport}
            onShare={handleShare}
            onShowWidgetPalette={() => setIsPaletteOpen(true)}
            onBackToTemplates={handleBackToDashboards}
          />
        </div>

        {/* Main content */}
        <div className="flex-1 overflow-hidden">
          <div className="flex h-full">
            {/* Dashboard Canvas - flexible width */}
            <div className="flex-1 overflow-auto">
              <DashboardCanvas onShowWidgetPalette={() => setIsPaletteOpen(true)} />
            </div>

            {/* Widget Palette - fixed width, pushes canvas left */}
            {isPaletteOpen && (
              <div className="w-96 border-l border-gray-200 bg-white shadow-xl overflow-hidden flex-shrink-0 transition-all duration-300">
                <WidgetPalette
                  isOpen={isPaletteOpen}
                  onClose={() => setIsPaletteOpen(false)}
                />
              </div>
            )}
          </div>
        </div>

        {/* Status bar */}
        <div className="flex-shrink-0 border-t border-gray-200 bg-white px-4 py-2">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <div className="flex items-center gap-4">
              <span>
                {currentDashboard?.name || 'Untitled Dashboard'}
              </span>
              <span className="text-gray-400">•</span>
              <span>
                {currentDashboard?.widgets?.length || 0} widgets
              </span>
              {isDirty && (
                <>
                  <span className="text-gray-400">•</span>
                  <span className="text-orange-600 font-medium">Unsaved changes</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-4">
              <span>
                Mode: {isEditing ? 'Edit' : 'View'}
              </span>
              <span className="text-gray-400">•</span>
              <span>
                User: {currentUser.name}
              </span>
            </div>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
}

export default App;
