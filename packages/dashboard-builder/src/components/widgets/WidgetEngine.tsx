import React, { useEffect, useMemo, useState } from 'react';
import type { Widget, QueryResult, DataContext, Filter } from '@dashboard/core';
import { WidgetContainer } from './core/WidgetContainer';
import { widgetEventBus } from '../../services/widgets/eventBus';
import { checkAccess, applyFieldMask } from '../../services/security/permissionService';
import { resolveDataProvider, getVisualizationPlugin, getWidgetPluginByKind } from '../../services/widgets/widgetRegistry';
import type { WidgetRuntimeContext, DatasetSchema } from '../../services/widgets/types';
import { useSchemaMetadata } from '../../hooks/useSchemaMetadata';

export interface WidgetEngineProps {
  widget: Widget;
  dataContext: DataContext;
  isEditing?: boolean;
  onRemove?: () => void;
  onEdit?: () => void;
}

/**
 * WidgetEngine: a plugin-driven renderer for widgets.
 *
 * Responsibilities:
 * - Access check and field masking (via permission service)
 * - Data fetching (via provider registry)
 * - Selecting widget and visualization plugins
 * - Standard container chrome and states (loading/error)
 */
export const WidgetEngine: React.FC<WidgetEngineProps> = ({
  widget,
  dataContext,
  isEditing = false,
  onRemove,
  onEdit,
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<QueryResult | null>(null);
  const [hasAccess, setHasAccess] = useState(true);
  const [runtimeFilters, setRuntimeFilters] = useState<Filter[]>([]);
  const [schema, setSchema] = useState<DatasetSchema | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const runtimeContext: WidgetRuntimeContext = useMemo(
    () => ({
      dataContext,
      isEditing,
      publish: (evt) => widgetEventBus.publish(evt),
      subscribe: (handler) => widgetEventBus.subscribe(handler),
      schema,
    }),
    [dataContext, isEditing, schema]
  );

  // Load dataset schema (dimensions/measures) for this widget's cube
  const { getCube } = useSchemaMetadata();
  useEffect(() => {
    let mounted = true;
    async function loadSchema() {
      const cubeName = widget.query?.cube;
      if (!cubeName) {
        setSchema(null);
        return;
      }
      const cube = await getCube(cubeName);
      if (!mounted) return;
      if (!cube) {
        setSchema(null);
        return;
      }
      const ds: DatasetSchema = {
        name: cube.name,
        dimensions: cube.dimensions.map(d => ({ name: d.name, title: d.title, type: d.type })),
        measures: cube.measures.map(m => ({ name: m.name, title: m.title, type: m.type, aggType: m.aggType })),
      };
      setSchema(ds);
    }
    loadSchema();
    return () => { mounted = false; };
  }, [widget.query?.cube, getCube]);

  // Access check + data fetch
  useEffect(() => {
    let mounted = true;

    async function run() {
      setLoading(true);
      setError(null);

      // ABAC
      const access = checkAccess(widget.query?.requiredAttributes, dataContext);
      if (!access.hasAccess) {
        if (!mounted) return;
        setHasAccess(false);
        setLoading(false);
        setError(`Missing required attributes: ${access.missingAttributes.join(', ')}`);
        return;
      }

      setHasAccess(true);

      // Provider resolution
      const provider = resolveDataProvider(widget);
      if (!provider) {
        if (!mounted) return;
        setError('No data provider available');
        setLoading(false);
        return;
      }

      try {
        // Merge widget filters with runtimeFilters here for non-Cube backend as well
        const result = await provider.fetch(widget, dataContext, { filters: runtimeFilters });
        const masked = applyFieldMask(result, dataContext);
        if (!mounted) return;
        setData(masked);
        setLoading(false);
      } catch (e) {
        if (!mounted) return;
        setError(e instanceof Error ? e.message : 'Failed to load data');
        setLoading(false);
      }
    }

    run();
    return () => {
      mounted = false;
    };
  }, [widget, dataContext, runtimeFilters, refreshTick]);

  // Auto-refresh support
  useEffect(() => {
    if (!widget.refreshInterval || widget.refreshInterval <= 0) return;
    const id = setInterval(() => {
      setRefreshTick((t) => t + 1);
    }, widget.refreshInterval * 1000);
    return () => clearInterval(id);
  }, [widget.refreshInterval]);

  // Subscribe to filter events; apply to widgets with same data source
  useEffect(() => {
    const unsubscribe = widgetEventBus.subscribe((evt) => {
      if (evt.type !== 'filter') return;
      const targetSource = evt.payload?.dataSourceId;
      const mySource = widget.dataSource?.id;
      if (!targetSource || !mySource || targetSource !== mySource) return;

      const incoming = evt.payload.filters || [];
      const mode = evt.payload.mode || 'replace';

      setRuntimeFilters((prev) => {
        switch (mode) {
          case 'merge':
            return [...prev, ...incoming];
          case 'remove':
            // naive remove by id if present
            const incomingIds = new Set(incoming.map((f: any) => f.id));
            return prev.filter((f: any) => !incomingIds.has(f.id));
          case 'replace':
          default:
            return incoming;
        }
      });
    });
    return unsubscribe;
  }, [widget.dataSource?.id]);

  // Resolve widget plugin and optional visualization plugin
  const widgetPlugin = getWidgetPluginByKind(widget.type);
  let Renderer: React.FC<any> | null = null;

  if (widgetPlugin) {
    if (widgetPlugin.resolveRenderer) {
      const visId = widgetPlugin.resolveRenderer(widget);
      const vis = visId ? getVisualizationPlugin(visId) : undefined;
      Renderer = (vis?.render || widgetPlugin.render) as React.FC<any>;
    } else {
      Renderer = widgetPlugin.render as React.FC<any>;
    }
  }

  return (
    <WidgetContainer
      title={widget.title}
      isEditing={isEditing}
      onRemove={onRemove}
      onEdit={onEdit}
    >
      {!hasAccess && (
        <div className="flex items-center justify-center h-full text-muted-foreground">
          Access denied
        </div>
      )}
      {hasAccess && loading && (
        <div className="animate-pulse space-y-3">
          <div className="h-4 bg-muted rounded w-2/3" />
          <div className="h-48 bg-muted rounded" />
        </div>
      )}
      {hasAccess && !loading && error && (
        <div className="flex flex-col items-center justify-center h-full text-center p-8">
          <div className="text-destructive text-3xl mb-2">⚠</div>
          <div className="text-sm text-muted-foreground mb-4">{error}</div>
          <button
            onClick={() => {
              // trigger refetch by updating state inputs
              setLoading(true);
              setError(null);
              setData(null);
            }}
            className="px-3 py-1 border border-border rounded hover:bg-muted"
          >
            Retry
          </button>
        </div>
      )}
      {hasAccess && !loading && !error && Renderer && (
        <Renderer
          widget={widget}
          data={data}
          context={runtimeContext}
          loading={loading}
          error={error}
          onReload={() => {
            // simple reload toggle
            setLoading(true);
            setError(null);
            setData(null);
          }}
        />
      )}
      {hasAccess && !loading && !error && !Renderer && (
        <div className="flex items-center justify-center h-full text-muted-foreground">
          No renderer for kind: {widget.type}
        </div>
      )}
    </WidgetContainer>
  );
};
