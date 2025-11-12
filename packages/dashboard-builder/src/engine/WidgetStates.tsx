/**
 * Widget States
 *
 * Reusable components for common widget states:
 * - Loading
 * - Error
 * - Empty
 * - Access Denied
 */

import React from 'react';

// ============================================================================
// Loading State
// ============================================================================

export interface LoadingStateProps {
  widgetType: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({ widgetType }) => {
  return (
    <div className="animate-pulse space-y-4 h-full">
      {widgetType === 'chart' && (
        <>
          <div className="h-4 bg-muted rounded w-3/4" />
          <div className="h-full bg-muted rounded" />
        </>
      )}

      {widgetType === 'table' && (
        <>
          <div className="h-8 bg-muted rounded" />
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-12 bg-muted rounded" />
            ))}
          </div>
        </>
      )}

      {widgetType === 'metric' && (
        <>
          <div className="h-6 bg-muted rounded w-1/2" />
          <div className="h-16 bg-muted rounded w-3/4" />
        </>
      )}

      {widgetType === 'filter' && (
        <div className="h-12 bg-muted rounded" />
      )}
    </div>
  );
};

LoadingState.displayName = 'LoadingState';

// ============================================================================
// Error State
// ============================================================================

export interface ErrorStateProps {
  error: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({ error, onRetry }) => {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center p-8">
      {/* Error icon */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="48"
        height="48"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-destructive mb-4"
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>

      {/* Error message */}
      <div className="text-foreground font-medium mb-2">Failed to load widget</div>
      <div className="text-sm text-muted-foreground mb-4 max-w-md">{error}</div>

      {/* Retry button */}
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors text-sm font-medium"
        >
          Retry
        </button>
      )}
    </div>
  );
};

ErrorState.displayName = 'ErrorState';

// ============================================================================
// Empty State
// ============================================================================

export interface EmptyStateProps {
  widgetType: string;
  message?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ widgetType, message }) => {
  const defaultMessage = getDefaultEmptyMessage(widgetType);

  return (
    <div className="flex flex-col items-center justify-center h-full text-center p-8">
      {/* Empty icon */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="48"
        height="48"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-muted-foreground mb-4"
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M16 16s-1.5-2-4-2-4 2-4 2" />
        <line x1="9" y1="9" x2="9.01" y2="9" />
        <line x1="15" y1="9" x2="15.01" y2="9" />
      </svg>

      {/* Empty message */}
      <div className="text-foreground font-medium mb-2">No data available</div>
      <div className="text-sm text-muted-foreground max-w-md">
        {message || defaultMessage}
      </div>
    </div>
  );
};

EmptyState.displayName = 'EmptyState';

// ============================================================================
// Access Denied State
// ============================================================================

export interface AccessDeniedStateProps {
  message: string;
}

export const AccessDeniedState: React.FC<AccessDeniedStateProps> = ({ message }) => {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center p-8">
      {/* Lock icon */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="48"
        height="48"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-muted-foreground mb-4"
      >
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>

      {/* Access denied message */}
      <div className="text-foreground font-medium mb-2">Access Denied</div>
      <div className="text-sm text-muted-foreground max-w-md">{message}</div>
    </div>
  );
};

AccessDeniedState.displayName = 'AccessDeniedState';

// ============================================================================
// Helper Functions
// ============================================================================

function getDefaultEmptyMessage(widgetType: string): string {
  switch (widgetType) {
    case 'chart':
      return 'No data to visualize. Try adjusting your filters or date range.';
    case 'table':
      return 'No records found. Try adjusting your filters.';
    case 'metric':
      return 'No metric data available.';
    case 'filter':
      return 'No filter options available.';
    default:
      return 'No data available for this widget.';
  }
}
