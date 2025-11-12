import React, { useState, useEffect } from 'react';
import { useDashboardStore } from '../../stores/dashboardStore';
import type { Dashboard } from '@dashboard/core';

export interface DashboardListProps {
  onSelectDashboard?: (dashboardId: string) => void;
  onCreateNew?: () => void;
  className?: string;
}

export const DashboardList: React.FC<DashboardListProps> = ({
  onSelectDashboard,
  onCreateNew,
  className = '',
}) => {
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const {
    dashboards,
    dashboardsTotal,
    isLoading,
    listDashboards,
    loadDashboard,
    deleteDashboardById,
    cloneDashboardById,
  } = useDashboardStore();

  // Load dashboards on mount
  useEffect(() => {
    listDashboards({ limit: 50 }).catch(console.error);
  }, [listDashboards]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    // Debounce search
    const timer = setTimeout(() => {
      listDashboards({ search: value || undefined, limit: 50 }).catch(console.error);
    }, 300);
    return () => clearTimeout(timer);
  };

  const handleSelectDashboard = async (dashboard: Dashboard) => {
    try {
      await loadDashboard(dashboard.id);
      if (onSelectDashboard) {
        onSelectDashboard(dashboard.id);
      }
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    }
  };

  const handleClone = async (dashboard: Dashboard, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const cloned = await cloneDashboardById(dashboard.id);
      if (onSelectDashboard) {
        onSelectDashboard(cloned.id);
      }
    } catch (error) {
      console.error('Failed to clone dashboard:', error);
      alert(`Failed to clone dashboard: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleDelete = async (dashboard: Dashboard, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm(`Are you sure you want to delete "${dashboard.name}"?`)) {
      return;
    }

    setDeletingId(dashboard.id);
    try {
      await deleteDashboardById(dashboard.id);
    } catch (error) {
      console.error('Failed to delete dashboard:', error);
      alert(`Failed to delete dashboard: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className={`dashboard-list ${className}`}>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Dashboards</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {dashboardsTotal} dashboard{dashboardsTotal !== 1 ? 's' : ''} total
          </p>
        </div>
        {onCreateNew && (
          <button
            onClick={onCreateNew}
            className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded hover:bg-primary/90 transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Create New Dashboard
          </button>
        )}
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <input
          type="text"
          value={search}
          onChange={(e) => handleSearchChange(e.target.value)}
          placeholder="Search dashboards by name or description..."
          className="w-full px-4 py-3 text-sm border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* Loading State */}
      {isLoading && dashboards.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="animate-spin text-4xl mb-4">⏳</div>
          <div className="text-sm text-muted-foreground">Loading dashboards...</div>
        </div>
      ) : dashboards.length === 0 ? (
        /* Empty State */
        <div className="flex flex-col items-center justify-center py-20">
          <div className="text-6xl mb-4">📊</div>
          <h3 className="text-lg font-semibold text-foreground mb-2">
            {search ? 'No dashboards found' : 'No dashboards yet'}
          </h3>
          <p className="text-sm text-muted-foreground mb-6 max-w-md text-center">
            {search
              ? 'Try adjusting your search criteria'
              : 'Get started by creating your first dashboard'}
          </p>
          {!search && onCreateNew && (
            <button
              onClick={onCreateNew}
              className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded hover:bg-primary/90 transition-colors"
            >
              Create Your First Dashboard
            </button>
          )}
        </div>
      ) : (
        /* Dashboard Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {dashboards.map((dashboard) => (
            <DashboardCard
              key={dashboard.id}
              dashboard={dashboard}
              onSelect={() => handleSelectDashboard(dashboard)}
              onClone={(e) => handleClone(dashboard, e)}
              onDelete={(e) => handleDelete(dashboard, e)}
              isDeleting={deletingId === dashboard.id}
            />
          ))}
        </div>
      )}
    </div>
  );
};

interface DashboardCardProps {
  dashboard: Dashboard;
  onSelect: () => void;
  onClone: (e: React.MouseEvent) => void;
  onDelete: (e: React.MouseEvent) => void;
  isDeleting: boolean;
}

const DashboardCard: React.FC<DashboardCardProps> = ({
  dashboard,
  onSelect,
  onClone,
  onDelete,
  isDeleting,
}) => {
  const [showActions, setShowActions] = useState(false);

  return (
    <div
      className="group relative bg-card border border-border rounded-lg p-4 hover:shadow-lg hover:border-primary/50 transition-all cursor-pointer"
      onClick={onSelect}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      {/* Thumbnail/Preview Area */}
      <div className="bg-muted/30 rounded mb-3 h-32 flex items-center justify-center">
        <svg className="w-12 h-12 text-muted-foreground/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
          />
        </svg>
      </div>

      {/* Dashboard Info */}
      <div className="mb-3">
        <h3 className="font-semibold text-foreground truncate mb-1">{dashboard.name}</h3>
        {dashboard.description && (
          <p className="text-xs text-muted-foreground line-clamp-2">{dashboard.description}</p>
        )}
      </div>

      {/* Metadata */}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <div className="flex items-center gap-3">
          <span>{dashboard.widgets.length} widgets</span>
        </div>
        <span>Updated {new Date(dashboard.updatedAt).toLocaleDateString()}</span>
      </div>

      {/* Action Buttons (visible on hover) */}
      {showActions && !isDeleting && (
        <div className="absolute top-2 right-2 flex gap-1">
          <button
            onClick={onClone}
            className="p-2 bg-background border border-border rounded hover:bg-muted transition-colors"
            title="Clone dashboard"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
          </button>
          <button
            onClick={onDelete}
            className="p-2 bg-background border border-border rounded hover:bg-destructive/10 hover:border-destructive hover:text-destructive transition-colors"
            title="Delete dashboard"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
          </button>
        </div>
      )}

      {/* Deleting overlay */}
      {isDeleting && (
        <div className="absolute inset-0 bg-background/80 rounded-lg flex items-center justify-center">
          <div className="text-sm text-muted-foreground">Deleting...</div>
        </div>
      )}
    </div>
  );
};
