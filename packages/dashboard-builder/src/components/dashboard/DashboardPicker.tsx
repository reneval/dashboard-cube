import React, { useState, useEffect, useRef } from 'react';
import { useDashboardStore } from '../../stores/dashboardStore';
import type { Dashboard } from '@dashboard/core';

export interface DashboardPickerProps {
  onCreateNew?: () => void;
  onBrowseAll?: () => void;
  className?: string;
}

export const DashboardPicker: React.FC<DashboardPickerProps> = ({
  onCreateNew,
  onBrowseAll,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const {
    currentDashboard,
    dashboards,
    loadDashboard,
    listDashboards,
    isLoading,
  } = useDashboardStore();

  // Load recent dashboards when opened
  useEffect(() => {
    if (isOpen && dashboards.length === 0) {
      listDashboards({ limit: 10 }).catch(console.error);
    }
  }, [isOpen, dashboards.length, listDashboards]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  const handleSelectDashboard = async (dashboard: Dashboard) => {
    try {
      await loadDashboard(dashboard.id);
      setIsOpen(false);
      setSearch('');
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    }
  };

  const filteredDashboards = dashboards.filter(d =>
    d.name.toLowerCase().includes(search.toLowerCase()) ||
    d.description?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 text-sm border border-border rounded hover:bg-muted transition-colors"
        title="Switch Dashboard"
      >
        <span className="text-foreground font-medium truncate max-w-[200px]">
          {currentDashboard?.name || 'Select Dashboard'}
        </span>
        <svg
          className={`w-4 h-4 text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-80 bg-background border border-border rounded-lg shadow-xl z-50">
          {/* Search */}
          <div className="p-3 border-b border-border">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dashboards..."
              className="w-full px-3 py-2 text-sm border border-border rounded bg-background focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {/* Dashboard List */}
          <div className="max-h-80 overflow-y-auto">
            {isLoading ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                Loading dashboards...
              </div>
            ) : filteredDashboards.length > 0 ? (
              <div className="py-2">
                {filteredDashboards.map((dashboard) => (
                  <button
                    key={dashboard.id}
                    onClick={() => handleSelectDashboard(dashboard)}
                    className={`w-full px-4 py-2 text-left hover:bg-muted transition-colors ${
                      currentDashboard?.id === dashboard.id ? 'bg-muted' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-foreground truncate">
                          {dashboard.name}
                        </div>
                        {dashboard.description && (
                          <div className="text-xs text-muted-foreground truncate">
                            {dashboard.description}
                          </div>
                        )}
                        <div className="text-xs text-muted-foreground mt-0.5">
                          Updated {new Date(dashboard.updatedAt).toLocaleDateString()}
                        </div>
                      </div>
                      {currentDashboard?.id === dashboard.id && (
                        <svg className="w-4 h-4 text-primary flex-shrink-0 ml-2" fill="currentColor" viewBox="0 0 20 20">
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center text-sm text-muted-foreground">
                {search ? 'No dashboards found' : 'No dashboards available'}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="p-2 border-t border-border space-y-1">
            {onBrowseAll && (
              <button
                onClick={() => {
                  onBrowseAll();
                  setIsOpen(false);
                }}
                className="w-full px-3 py-2 text-left text-sm hover:bg-muted rounded transition-colors flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
                Browse All Dashboards
              </button>
            )}
            {onCreateNew && (
              <button
                onClick={() => {
                  onCreateNew();
                  setIsOpen(false);
                }}
                className="w-full px-3 py-2 text-left text-sm bg-primary/10 text-primary hover:bg-primary/20 rounded transition-colors flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Create New Dashboard
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
