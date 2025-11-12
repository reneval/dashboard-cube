/**
 * Widget Engine
 *
 * Unified widget rendering engine with hooks-based architecture
 *
 * Features:
 * - Automatic data fetching with caching
 * - ABAC security enforcement
 * - Event bus integration for interactions
 * - Auto-refresh support
 * - Loading, error, and empty states
 * - Type-safe widget rendering
 */

import React, { useEffect, useState, useCallback, useRef } from 'react';
import type { QueryResult, DataContext, Filter } from '@dashboard/core';
import type { Widget } from '../types/widgets';
import type { DataFetchOptions } from '../types/data';
import { dataProviderRegistry } from '../data';
import { widgetPluginRegistry } from '../plugins';
import { WidgetContainer } from './WidgetContainer';
import { LoadingState, ErrorState, EmptyState, AccessDeniedState } from './WidgetStates';

// ============================================================================
// Props & Types
// ============================================================================

export interface WidgetEngineProps {
  /** Widget configuration */
  widget: Widget;

  /** Data context for ABAC */
  dataContext: DataContext;

  /** Edit mode flag */
  isEditing?: boolean;

  /** Event bus for publishing interactions */
  eventBus?: {
    publish: (event: any) => void;
    subscribe: (handler: (event: any) => void) => () => void;
  };

  /** Dashboard ID for scoped event bus */
  dashboardId?: string;

  /** Callbacks */
  onRemove?: () => void;
  onEdit?: () => void;
  onDataLoad?: (data: QueryResult) => void;
  onError?: (error: Error) => void;

  /** Custom renderer (overrides plugin system) */
  renderer?: React.ComponentType<WidgetRendererProps>;
}

export interface WidgetRendererProps {
  widget: Widget;
  data: QueryResult;
  context: WidgetRuntimeContext;
}

export interface WidgetRuntimeContext {
  dataContext: DataContext;
  isEditing?: boolean;
  publish?: (event: any) => void;
  dashboardId?: string;
}

// ============================================================================
// Widget Engine Component
// ============================================================================

export const WidgetEngine: React.FC<WidgetEngineProps> = ({
  widget,
  dataContext,
  isEditing = false,
  eventBus,
  dashboardId,
  onRemove,
  onEdit,
  onDataLoad,
  onError,
  renderer: CustomRenderer,
}) => {
  // State
  const [data, setData] = useState<QueryResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasAccess, setHasAccess] = useState(true);
  const [runtimeFilters, setRuntimeFilters] = useState<Filter[]>([]);

  // Refs
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const mountedRef = useRef(true);
  const abortControllerRef = useRef<AbortController | null>(null);

  // ============================================================================
  // ABAC Security Check
  // ============================================================================

  const checkAccess = useCallback((): boolean => {
    const requiredAttrs = widget.query.requiredAttributes || [];
    const userAttrs = dataContext.attributes || {};

    const missingAttrs = requiredAttrs.filter((attr) => !userAttrs[attr]);

    if (missingAttrs.length > 0) {
      setHasAccess(false);
      setError(`Missing required attributes: ${missingAttrs.join(', ')}`);
      setLoading(false);
      return false;
    }

    setHasAccess(true);
    return true;
  }, [widget.query.requiredAttributes, dataContext.attributes]);

  // ============================================================================
  // Data Fetching
  // ============================================================================

  const fetchData = useCallback(async () => {
    if (!checkAccess()) {
      return;
    }

    // Abort previous request if still pending
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = new AbortController();

    setLoading(true);
    setError(null);

    try {
      const options: DataFetchOptions = {
        filters: runtimeFilters,
        useCache: true,
        cacheTTL: widget.refreshInterval ? widget.refreshInterval * 1000 : undefined,
        signal: abortControllerRef.current.signal,
      };

      const result = await dataProviderRegistry.fetch(widget, dataContext, options);

      if (!mountedRef.current) return;

      setData(result);
      setLoading(false);

      onDataLoad?.(result);
    } catch (err) {
      if (!mountedRef.current) return;

      // Ignore abort errors
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }

      const errorMessage = err instanceof Error ? err.message : 'Failed to load data';
      setError(errorMessage);
      setLoading(false);

      onError?.(err instanceof Error ? err : new Error(errorMessage));
    }
  }, [widget, dataContext, runtimeFilters, checkAccess, onDataLoad, onError]);

  // ============================================================================
  // Auto-refresh
  // ============================================================================

  const setupRefresh = useCallback(() => {
    // Clear existing interval
    if (refreshIntervalRef.current) {
      clearInterval(refreshIntervalRef.current);
      refreshIntervalRef.current = null;
    }

    // Setup new interval if configured
    if (widget.refreshInterval && widget.refreshInterval > 0 && hasAccess) {
      refreshIntervalRef.current = setInterval(() => {
        fetchData();
      }, widget.refreshInterval * 1000);
    }
  }, [widget.refreshInterval, hasAccess, fetchData]);

  // ============================================================================
  // Event Bus Integration
  // ============================================================================

  useEffect(() => {
    if (!eventBus) return;

    const unsubscribe = eventBus.subscribe((event: any) => {
      // Only handle filter events
      if (event.type !== 'filter') return;

      // Only apply if same data source or no data source specified
      const targetSource = event.payload?.dataSourceId;
      const mySource = widget.dataSource?.id;

      if (targetSource && targetSource !== mySource) return;

      // Check if this widget is targeted
      const targetWidgets = event.payload?.targetWidgets;
      if (targetWidgets && !targetWidgets.includes(widget.id)) return;

      // Apply filters
      const incoming = event.payload.filters || [];
      const mode = event.payload.mode || 'replace';

      setRuntimeFilters((prev) => {
        switch (mode) {
          case 'merge':
            return [...prev, ...incoming];

          case 'remove': {
            const incomingIds = new Set(incoming.map((f: Filter) => f.id));
            return prev.filter((f) => !incomingIds.has(f.id));
          }

          case 'replace':
          default:
            return incoming;
        }
      });
    });

    return unsubscribe;
  }, [eventBus, widget.dataSource?.id, widget.id]);

  // ============================================================================
  // Lifecycle Effects
  // ============================================================================

  // Initial fetch and access check
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Setup refresh interval
  useEffect(() => {
    setupRefresh();
    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }
    };
  }, [setupRefresh]);

  // Refetch when runtime filters change
  useEffect(() => {
    if (runtimeFilters.length > 0 || data !== null) {
      fetchData();
    }
  }, [runtimeFilters]); // Intentionally not including fetchData to avoid loops

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      mountedRef.current = false;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }
    };
  }, []);

  // ============================================================================
  // Render
  // ============================================================================

  // Runtime context for renderers
  const runtimeContext: WidgetRuntimeContext = {
    dataContext,
    isEditing,
    publish: eventBus?.publish,
    dashboardId,
  };

  // Render content
  const renderContent = () => {
    // Access denied
    if (!hasAccess) {
      return <AccessDeniedState message={error || 'Insufficient permissions'} />;
    }

    // Loading
    if (loading && !data) {
      return <LoadingState widgetType={widget.type} />;
    }

    // Error
    if (error && !data) {
      return <ErrorState error={error} onRetry={fetchData} />;
    }

    // Empty data
    if (data && data.data.length === 0) {
      return <EmptyState widgetType={widget.type} />;
    }

    // Render with data
    if (data) {
      if (CustomRenderer) {
        return <CustomRenderer widget={widget} data={data} context={runtimeContext} />;
      }

      // Use plugin registry to resolve renderer
      const Renderer = widgetPluginRegistry.resolve(widget);

      if (Renderer) {
        return <Renderer widget={widget} data={data} context={runtimeContext} />;
      }

      // No renderer found
      return (
        <div className="flex flex-col items-center justify-center h-full text-center p-8">
          <div className="text-muted-foreground text-4xl mb-4">🔌</div>
          <div className="text-foreground font-medium mb-2">No Renderer Found</div>
          <div className="text-sm text-muted-foreground max-w-md">
            No renderer registered for widget type "{widget.type}"
            {widget.type === 'chart' && widget.visualization.chartType && (
              <> (chart type: "{widget.visualization.chartType}")</>
            )}
            . Please register a renderer or provide a custom renderer prop.
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <WidgetContainer
      title={widget.title}
      isEditing={isEditing}
      onRemove={onRemove}
      onEdit={onEdit}
    >
      {renderContent()}
    </WidgetContainer>
  );
};

// ============================================================================
// Display Name
// ============================================================================

WidgetEngine.displayName = 'WidgetEngine';
