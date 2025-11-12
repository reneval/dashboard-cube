import React, { useState, useRef, useEffect } from 'react';
import type { Widget, QueryResult, TableData, MetricData } from '@dashboard/core';
import { EChartsAdapter } from '../../adapters/EChartsAdapter';
import { DataTable } from '../widgets/DataTable';
import { MetricCard } from '../widgets/MetricCard';
import { buildCubeQuery, executeCubeQuery, validateQuery } from '../../utils/queryBuilder';
import { useDataContextStore } from '../../stores/dataContextStore';
import { extractMetricValue } from '../../utils/extractMetricValue';
import { MockDataGenerator } from '../../services/MockDataGenerator';

/**
 * WidgetPreview - Live preview component for widget configuration
 *
 * Renders a preview of the widget with mock data by default (instant feedback).
 * Provides option to test with real data from API.
 * Updates in real-time as configuration changes.
 *
 * @example
 * <WidgetPreview widget={workingWidget} />
 */

export interface WidgetPreviewProps {
  widget: Partial<Widget>;
  className?: string;
}

type PreviewMode = 'mock' | 'real';

export const WidgetPreview: React.FC<WidgetPreviewProps> = ({
  widget,
  className = '',
}) => {
  const [data, setData] = useState<QueryResult | TableData | MetricData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Default to 'real' mode in production, 'mock' in development
  const defaultMode: PreviewMode = import.meta.env.MODE === 'production' ? 'real' : 'mock';
  const [previewMode, setPreviewMode] = useState<PreviewMode>(defaultMode);

  const chartRef = useRef<HTMLDivElement>(null);
  const adapterRef = useRef<EChartsAdapter | null>(null);
  const { dataContext } = useDataContextStore();

  // Generate mock data instantly whenever widget config changes
  useEffect(() => {
    if (previewMode === 'mock') {
      setLoading(true);
      setError(null);

      // Check if we can generate mock data
      if (!MockDataGenerator.canGenerateMockData(widget)) {
        setData(null);
        setLoading(false);
        return;
      }

      try {
        // Generate instant mock data
        const mockResult = MockDataGenerator.generate(widget);

        // Transform to appropriate format
        let transformedData: QueryResult | TableData | MetricData;

        if (widget.type === 'table') {
          transformedData = {
            rows: mockResult.data || [],
            columns: mockResult.columns || [],
            totalRows: mockResult.data?.length || 0,
            page: 0,
            pageSize: 50,
          } as TableData;
        } else if (widget.type === 'metric') {
          const firstRow = mockResult.data?.[0] || {};
          transformedData = {
            value: firstRow.value || 0,
            label: widget.title || 'Metric',
            trend: firstRow.change,
            comparisonValue: firstRow.previousValue,
            unit: '',
          } as MetricData;
        } else {
          transformedData = {
            data: mockResult.data || [],
            columns: mockResult.columns || [],
            rowCount: mockResult.data?.length || 0,
            executionTime: 0,
            cached: false,
          } as QueryResult;
        }

        setData(transformedData);
        setError(null);
      } catch (err) {
        console.error('[WidgetPreview] Failed to generate mock data:', err);
        setError('Failed to generate preview');
        setData(null);
      }

      setLoading(false);
    }
  }, [
    previewMode,
    widget.type,
    widget.visualization?.chartType,
    JSON.stringify(widget.visualization?.mapping),
    widget.title,
  ]);

  // Fetch real data from API when user requests it
  useEffect(() => {
    if (previewMode !== 'real') {
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      setError(null);

      // Check if widget has required configuration for real data
      const mapping = widget.visualization?.mapping;
      let hasRequiredConfig = false;

      if (widget.query?.cube && mapping) {
        // Check based on widget type
        if (widget.type === 'chart') {
          hasRequiredConfig = !!(mapping.xAxis || mapping.yAxis);
        } else if (widget.type === 'table') {
          hasRequiredConfig = !!(
            (mapping.dimensions && Array.isArray(mapping.dimensions) && mapping.dimensions.length > 0) ||
            (mapping.metrics && Array.isArray(mapping.metrics) && mapping.metrics.length > 0)
          );
        } else if (widget.type === 'metric') {
          hasRequiredConfig = !!mapping.value;
        }
      }

      if (!hasRequiredConfig) {
        setError('Please configure a cube and select fields');
        setData(null);
        setLoading(false);
        return;
      }

      try {
        // Build Cube.js query from widget configuration
        const query = buildCubeQuery(widget as Widget);

        // Validate query
        const validation = validateQuery(query);
        if (!validation.valid) {
          throw new Error(`Invalid query: ${validation.errors.join(', ')}`);
        }

        // Execute query
        const userId = dataContext?.userId;
        const result = await executeCubeQuery(query, userId);

        // Transform result based on widget type
        let transformedData: QueryResult | TableData | MetricData;

        if (widget.type === 'table') {
          transformedData = {
            rows: result.data || [],
            columns: result.columns || [],
            totalRows: result.data?.length || 0,
            page: 0,
            pageSize: 50,
          } as TableData;
        } else if (widget.type === 'metric') {
          const firstRow = result.data?.[0] || {};
          const measureField = widget.visualization?.mapping?.value;
          const value = extractMetricValue(firstRow, measureField);

          transformedData = {
            value,
            label: widget.title || 'Metric',
            trend: firstRow.trend,
            comparisonValue: firstRow.comparisonValue,
            unit: firstRow.unit || '',
          } as MetricData;
        } else {
          transformedData = {
            data: result.data || [],
            columns: result.columns || [],
            rowCount: result.data?.length || 0,
            executionTime: result.executionTime || 0,
            cached: result.cached || false,
          } as QueryResult;
        }

        setData(transformedData);
        setError(null);
      } catch (err) {
        console.error('[WidgetPreview] Failed to fetch real data from API:', err);
        const errorMessage = err instanceof Error ? err.message : 'Failed to load data from API';
        setError(errorMessage);
        setData(null);
      }

      setLoading(false);
    };

    // Debounce real data fetching
    const timer = setTimeout(fetchData, 500);
    return () => clearTimeout(timer);
  }, [
    previewMode,
    widget.type,
    widget.query?.cube,
    widget.visualization?.chartType,
    JSON.stringify(widget.visualization?.mapping),
    dataContext?.userId,
  ]);

  // Render chart visualization
  useEffect(() => {
    if (!data) {
      return;
    }

    if (widget.type !== 'chart') {
      return;
    }

    if (!chartRef.current) {
      return;
    }

    // Only render if data is QueryResult type (for charts)
    const isQueryResult = 'executionTime' in data && 'cached' in data;

    if (!isQueryResult) {
      return;
    }

    if (!adapterRef.current) {
      adapterRef.current = new EChartsAdapter();
    }

    try {
      adapterRef.current.render(
        data as QueryResult,
        widget.visualization,
        chartRef as React.RefObject<HTMLDivElement>
      );
    } catch (err) {
      console.error('[WidgetPreview] Error in adapter.render():', err);
    }

    return () => {
      if (adapterRef.current) {
        adapterRef.current.dispose();
        adapterRef.current = null;
      }
    };
  }, [data, widget.visualization, widget.type]);

  if (loading) {
    return (
      <div className={`widget-preview-container ${className}`}>
        <div className="bg-card border border-border rounded-lg p-4 h-96 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin text-4xl mb-2">⏳</div>
            <div className="text-sm text-muted-foreground">Generating preview...</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`widget-preview-container ${className}`}>
      {/* Preview Container */}
      <div className="bg-card border border-border rounded-lg overflow-hidden">
        {/* Widget Header */}
        <div className="px-4 py-3 border-b border-border bg-muted/50">
          <h3 className="font-semibold text-foreground">{widget.title}</h3>
        </div>

        {/* Mock Data Warning Banner */}
        {previewMode === 'mock' && (
          <div className="px-4 py-2 bg-blue-50 border-b border-blue-200 flex items-start gap-2">
            <span className="text-blue-600 flex-shrink-0 mt-0.5">ℹ️</span>
            <div className="text-xs text-blue-900">
              <span className="font-medium">Preview mode:</span> Showing mock data for instant feedback.
              Switch to <strong>Real</strong> mode to test with actual API data.
            </div>
          </div>
        )}

        {/* Widget Content */}
        <div className="p-4 min-h-[350px]">
          {/* Error State */}
          {error && (
            <div className="flex flex-col items-center justify-center h-80 text-center">
              <div className="text-6xl mb-4">⚠️</div>
              <div className="text-lg font-semibold text-foreground mb-2">Failed to Load Data</div>
              <div className="text-sm text-muted-foreground mb-4 max-w-md">
                {error}
              </div>
              <div className="text-xs text-muted-foreground">
                Check your cube configuration and ensure the API server is running
              </div>
            </div>
          )}

          {/* No Configuration State */}
          {!error && !data && (
            <div className="flex flex-col items-center justify-center h-80 text-center">
              <div className="text-6xl mb-4">📊</div>
              <div className="text-lg font-semibold text-foreground mb-2">Configure Your Widget</div>
              <div className="text-sm text-muted-foreground">
                Select a cube and configure fields to see a preview
              </div>
            </div>
          )}

          {/* Chart Widget */}
          {!error && widget.type === 'chart' && data && (
            <div ref={chartRef} className="w-full h-80" />
          )}

          {/* Table Widget */}
          {!error && widget.type === 'table' && data && 'rows' in data && (
            <DataTable data={data as TableData} />
          )}

          {/* Metric Widget */}
          {!error && widget.type === 'metric' && data && 'value' in data && (
            <MetricCard data={data as MetricData} />
          )}

          {/* Filter Widget */}
          {!error && widget.type === 'filter' && (
            <div className="text-center text-muted-foreground py-12">
              Filter widget preview not available
            </div>
          )}
        </div>
      </div>

      {/* Preview Info and Controls */}
      <div className="mt-2 flex items-center justify-between text-xs">
        <div className="flex items-center gap-3">
          <span className="text-muted-foreground">
            {previewMode === 'real' ? (
              <>
                <span className="inline-block w-2 h-2 bg-green-500 rounded-full mr-1.5" />
                Live data from API
              </>
            ) : (
              <>
                <span className="inline-block w-2 h-2 bg-blue-500 rounded-full mr-1.5" />
                Mock data preview
              </>
            )}
          </span>
          {data && 'rowCount' in data && (
            <span className="text-muted-foreground">
              {data.rowCount} rows
            </span>
          )}
          {/* Environment indicator */}
          <span className="text-muted-foreground px-2 py-0.5 bg-gray-100 rounded">
            {import.meta.env.MODE === 'production' ? '🏭 Production' : '🔧 Development'}
          </span>
        </div>

        {/* Mode toggle buttons */}
        <div className="flex items-center gap-1 bg-gray-100 rounded-md p-0.5">
          <button
            type="button"
            onClick={() => setPreviewMode('mock')}
            className={`
              px-2 py-1 text-xs font-medium rounded transition-colors
              ${previewMode === 'mock' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'}
            `}
            title="Show instant preview with mock data"
          >
            Mock
          </button>
          <button
            type="button"
            onClick={() => setPreviewMode('real')}
            className={`
              px-2 py-1 text-xs font-medium rounded transition-colors
              ${previewMode === 'real' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'}
            `}
            title="Test with real data from API"
          >
            Real
          </button>
        </div>
      </div>
    </div>
  );
};

