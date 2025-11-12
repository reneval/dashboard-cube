import React, { useState, useEffect, useCallback } from 'react';
import type { Widget, QueryResult, DataContext } from '@dashboard/core';
import { buildCubeQuery } from '../../utils/queryBuilder';
import { WidgetHeaderMenu } from './WidgetHeaderMenu';
import { SaveTemplateModal } from './SaveTemplateModal';

/**
 * Get API base URL from environment or use default
 */
const getApiBaseUrl = (): string => {
  // @ts-ignore - Vite env variables
  return import.meta.env?.VITE_API_URL || 'http://localhost:3000';
};

/**
 * BaseWidget - Abstract base component for all widgets
 *
 * Provides common functionality:
 * - Data fetching with ABAC enforcement
 * - Permission checking and field masking
 * - Auto-refresh functionality
 * - Error handling and loading states
 * - Widget container UI
 *
 * Derived widgets should:
 * 1. Extend this component
 * 2. Implement renderContent() method
 * 3. Optionally override lifecycle hooks
 */

export interface BaseWidgetProps {
  widget: Widget;
  dataContext: DataContext;
  isEditing?: boolean;
  onRemove?: () => void;
  onEdit?: () => void;
}

export interface BaseWidgetState {
  data: QueryResult | null;
  loading: boolean;
  error: string | null;
  hasAccess: boolean;
  isConfigured: boolean;
  maskedFields: string[];
  showSaveTemplateModal: boolean;
}

export abstract class BaseWidget<P extends BaseWidgetProps = BaseWidgetProps> extends React.PureComponent<P, BaseWidgetState> {
  private refreshInterval: NodeJS.Timeout | null = null;

  constructor(props: P) {
    super(props);
    this.state = {
      data: null,
      loading: true,
      error: null,
      hasAccess: true,
      isConfigured: true,
      maskedFields: [],
      showSaveTemplateModal: false,
    };
  }

  componentDidMount(): void {
    this.checkAccess();
  }

  componentDidUpdate(prevProps: P): void {
    // Re-check access if widget or context changed
    if (
      prevProps.widget !== this.props.widget ||
      prevProps.dataContext !== this.props.dataContext
    ) {
      this.checkAccess();
    }

    // Setup or clear refresh interval
    if (prevProps.widget.refreshInterval !== this.props.widget.refreshInterval) {
      this.setupRefreshInterval();
    }
  }

  componentWillUnmount(): void {
    this.clearRefreshInterval();
    this.onCleanup();
  }

  // ============================================================================
  // Abstract Methods - Must be implemented by derived classes
  // ============================================================================

  /**
   * Render the widget content with data
   * Called when data is loaded and available
   */
  protected abstract renderContent(data: QueryResult): React.ReactNode;

  /**
   * Get widget-specific loading skeleton
   * Override to customize loading state for different widget types
   */
  protected renderSkeleton(): React.ReactNode {
    return <WidgetSkeleton type={this.props.widget.type} />;
  }

  // ============================================================================
  // Lifecycle Hooks - Can be overridden by derived classes
  // ============================================================================

  /**
   * Called before data fetch
   * Return false to cancel fetch
   */
  protected onBeforeFetch(): boolean {
    return true;
  }

  /**
   * Called after successful data fetch
   * Can be used to transform or validate data
   */
  protected onAfterFetch(data: QueryResult): QueryResult {
    return data;
  }

  /**
   * Called on component cleanup
   * Use for disposing resources (e.g., chart instances)
   */
  protected onCleanup(): void {
    // Override in derived classes
  }

  // ============================================================================
  // Configuration Validation
  // ============================================================================

  /**
   * Check if widget has required configuration to fetch data
   * Override in derived classes for widget-specific validation
   */
  protected isWidgetConfigured(): boolean {
    const { widget } = this.props;
    const { type, visualization } = widget;

    // Chart widgets need data mapping configured
    if (type === 'chart') {
      const chartType = visualization.chartType;
      const mapping = visualization.mapping || {};

      // Bubble charts require xAxis, yAxis, and size fields
      if (chartType === 'bubble') {
        return !!(mapping.xAxis && mapping.yAxis && mapping.size);
      }

      // Sunburst charts require dimensions and value
      if (chartType === 'sunburst') {
        return !!(mapping.dimensions && mapping.dimensions.length > 0 && mapping.value);
      }

      // Pie/donut charts require category and value fields
      if (chartType === 'pie') {
        return !!(mapping.category && mapping.value);
      }

      // Gauge charts require only value field
      if (chartType === 'gauge') {
        return !!mapping.value;
      }

      // Other charts require at least xAxis and yAxis
      return !!(mapping.xAxis && mapping.yAxis);
    }

    // Table widgets need dimensions or metrics
    if (type === 'table') {
      const mapping = visualization.mapping || {};
      return !!(
        (mapping.dimensions && mapping.dimensions.length > 0) ||
        (mapping.metrics && mapping.metrics.length > 0)
      );
    }

    // Metric widgets need value field
    if (type === 'metric') {
      const mapping = visualization.mapping || {};
      return !!mapping.value;
    }

    // Filter widgets always return true
    return true;
  }

  // ============================================================================
  // Data Fetching & Permissions
  // ============================================================================

  private async checkAccess(): Promise<void> {
    try {
      const { widget, dataContext } = this.props;

      // First check if widget is properly configured
      const configured = this.isWidgetConfigured();
      if (!configured) {
        this.setState({
          isConfigured: false,
          loading: false,
          error: null,
        });
        return;
      }

      const requiredAttrs = widget.query.requiredAttributes || [];
      const userAttrs = dataContext.attributes || {};

      // Check missing attributes
      const missingAttrs = requiredAttrs.filter((attr) => !userAttrs[attr]);
      if (missingAttrs.length > 0) {
        this.setState({
          hasAccess: false,
          error: `Missing required attributes: ${missingAttrs.join(', ')}`,
          loading: false,
        });
        return;
      }

      // Determine masked fields based on user permissions
      const masked: string[] = [];
      if (!userAttrs.viewSensitive) {
        masked.push('email', 'phone', 'ssn');
      }

      this.setState(
        {
          hasAccess: true,
          isConfigured: true,
          maskedFields: masked,
        },
        () => {
          this.fetchData();
          this.setupRefreshInterval();
        }
      );
    } catch (err) {
      console.error('[BaseWidget] Access check failed:', err);
      this.setState({
        hasAccess: false,
        error: 'Access check failed',
        loading: false,
      });
    }
  }

  protected async fetchData(): Promise<void> {
    const { widget, dataContext } = this.props;
    const { hasAccess } = this.state;

    if (!hasAccess) return;

    // Call lifecycle hook
    if (!this.onBeforeFetch()) {
      return;
    }

    this.setState({ loading: true, error: null });

    try {
      // Check if widget uses Cube.js (has cube field in query)
      const usesCubejs = !!widget.query.cube;

      let apiUrl: string;
      let requestBody: any;

      if (usesCubejs) {
        // Use Cube.js query endpoint
        apiUrl = `${getApiBaseUrl()}/api/cubes/query`;

        // Build Cube.js query from widget configuration
        const cubeQuery = buildCubeQuery(widget);

        requestBody = { query: cubeQuery };
      } else {
        // Use legacy SQL query endpoint
        apiUrl = `${getApiBaseUrl()}/api/query/execute`;

        requestBody = {
          query: widget.query,
          dataContext,
          filters: widget.filters,
          widgetConfig: {
            type: widget.type,
            title: widget.title,
            config: widget.query,
            visualization: widget.visualization,
          },
        };
      }

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${dataContext.userId}`,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[BaseWidget] API error:', errorText);
        throw new Error(`Query failed: ${response.statusText}`);
      }

      let result: QueryResult = await response.json();

      // Mask sensitive fields
      result = this.maskSensitiveData(result, this.state.maskedFields);

      // Call lifecycle hook
      result = this.onAfterFetch(result);

      this.setState({ data: result, loading: false });
    } catch (err) {
      console.error('[BaseWidget] Data fetch failed:', err);
      this.setState({
        error: err instanceof Error ? err.message : 'Failed to load data',
        loading: false,
      });
    }
  }

  private maskSensitiveData(result: QueryResult, fields: string[]): QueryResult {
    if (fields.length === 0) return result;

    return {
      ...result,
      data: result.data.map((row) => {
        const maskedRow = { ...row };
        fields.forEach((field) => {
          if (field in maskedRow) {
            maskedRow[field] = '***';
          }
        });
        return maskedRow;
      }),
    };
  }

  // ============================================================================
  // Auto-refresh
  // ============================================================================

  private setupRefreshInterval(): void {
    this.clearRefreshInterval();

    const { widget } = this.props;
    const { hasAccess } = this.state;

    if (widget.refreshInterval && hasAccess) {
      this.refreshInterval = setInterval(() => {
        this.fetchData();
      }, widget.refreshInterval * 1000);
    }
  }

  private clearRefreshInterval(): void {
    if (this.refreshInterval) {
      clearInterval(this.refreshInterval);
      this.refreshInterval = null;
    }
  }

  // ============================================================================
  // Render
  // ============================================================================

  private handleDuplicate = () => {
    // To be implemented: duplicate widget functionality
    console.log('[BaseWidget] Duplicate widget:', this.props.widget.id);
  };

  private handleSaveAsTemplate = () => {
    this.setState({ showSaveTemplateModal: true });
  };

  private handleCloseTemplateModal = () => {
    this.setState({ showSaveTemplateModal: false });
  };

  render(): React.ReactNode {
    const { widget, isEditing, onRemove, onEdit } = this.props;
    const { data, loading, error, hasAccess, isConfigured, showSaveTemplateModal } = this.state;

    return (
      <>
        <WidgetContainer
          title={widget.title}
          widget={widget}
          isEditing={isEditing || false}
          onRemove={onRemove}
          onEdit={onEdit}
          onDuplicate={this.handleDuplicate}
          onSaveAsTemplate={this.handleSaveAsTemplate}
        >
          {!isConfigured && <ConfigurationRequired widgetType={widget.type} chartType={widget.visualization?.chartType} onEdit={onEdit} />}
          {isConfigured && !hasAccess && <AccessDenied message={error || 'Insufficient permissions'} />}
          {isConfigured && hasAccess && loading && this.renderSkeleton()}
          {isConfigured && hasAccess && error && <WidgetError error={error} onRetry={() => this.fetchData()} />}
          {isConfigured && hasAccess && !loading && !error && data && this.renderContent(data)}
        </WidgetContainer>

        <SaveTemplateModal
          widget={widget}
          isOpen={showSaveTemplateModal}
          onClose={this.handleCloseTemplateModal}
          onSuccess={() => {
            console.log('[BaseWidget] Template saved successfully');
            // Optionally show a success toast
          }}
        />
      </>
    );
  }
}

// ============================================================================
// UI Components
// ============================================================================

interface WidgetContainerProps {
  title: string;
  widget: Widget;
  isEditing: boolean;
  onRemove?: () => void;
  onEdit?: () => void;
  onDuplicate?: () => void;
  onSaveAsTemplate?: () => void;
  children: React.ReactNode;
}

const WidgetContainer: React.FC<WidgetContainerProps> = ({
  title,
  widget,
  isEditing,
  onRemove,
  onEdit,
  onDuplicate,
  onSaveAsTemplate,
  children,
}) => {
  return (
    <div className="bg-card border border-border rounded-lg overflow-hidden h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/50">
        <h3 className="font-semibold text-foreground widget-drag-handle cursor-move">
          {title}
        </h3>
        {isEditing && (
          <WidgetHeaderMenu
            onEdit={onEdit}
            onDuplicate={onDuplicate}
            onSaveAsTemplate={onSaveAsTemplate}
            onRemove={onRemove}
          />
        )}
      </div>

      {/* Content */}
      <div className="flex-1 p-4 overflow-auto" style={{ minHeight: 0 }}>{children}</div>
    </div>
  );
};

const WidgetSkeleton: React.FC<{ type: string }> = ({ type }) => {
  return (
    <div className="animate-pulse space-y-4">
      {type === 'chart' && (
        <>
          <div className="h-4 bg-muted rounded w-3/4"></div>
          <div className="h-48 bg-muted rounded"></div>
        </>
      )}
      {type === 'table' && (
        <>
          <div className="h-8 bg-muted rounded"></div>
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-12 bg-muted rounded"></div>
            ))}
          </div>
        </>
      )}
      {type === 'metric' && (
        <>
          <div className="h-6 bg-muted rounded w-1/2"></div>
          <div className="h-16 bg-muted rounded w-3/4"></div>
        </>
      )}
    </div>
  );
};

const WidgetError: React.FC<{ error: string; onRetry: () => void }> = ({ error, onRetry }) => {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center p-8">
      <div className="text-destructive text-4xl mb-4">⚠</div>
      <div className="text-foreground font-medium mb-2">Failed to load widget</div>
      <div className="text-sm text-muted-foreground mb-4">{error}</div>
      <button
        onClick={onRetry}
        className="px-4 py-2 bg-primary text-primary-foreground rounded hover:bg-primary/90 transition-colors"
      >
        Retry
      </button>
    </div>
  );
};

const AccessDenied: React.FC<{ message: string }> = ({ message }) => {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center p-8">
      <div className="text-muted-foreground text-4xl mb-4">🔒</div>
      <div className="text-foreground font-medium mb-2">Access Denied</div>
      <div className="text-sm text-muted-foreground">{message}</div>
    </div>
  );
};

const ConfigurationRequired: React.FC<{
  widgetType: string;
  chartType?: string;
  onEdit?: () => void;
}> = ({ widgetType, chartType, onEdit }) => {
  const getConfigurationMessage = () => {
    if (widgetType === 'chart') {
      if (chartType === 'bubble') {
        return {
          title: 'Bubble Chart Configuration Required',
          fields: ['X-Axis (numeric)', 'Y-Axis (numeric)', 'Size (numeric)', 'Category (optional)'],
        };
      }
      if (chartType === 'sunburst') {
        return {
          title: 'Sunburst Chart Configuration Required',
          fields: ['Hierarchy Dimensions (array)', 'Value (numeric)'],
        };
      }
      if (chartType === 'pie') {
        return {
          title: 'Pie Chart Configuration Required',
          fields: ['Category (dimension)', 'Value (numeric)'],
        };
      }
      if (chartType === 'gauge') {
        return {
          title: 'Gauge Chart Configuration Required',
          fields: ['Value (numeric)'],
        };
      }
      return {
        title: 'Chart Configuration Required',
        fields: ['X-Axis', 'Y-Axis'],
      };
    }

    if (widgetType === 'table') {
      return {
        title: 'Table Configuration Required',
        fields: ['Dimensions and/or Metrics'],
      };
    }

    if (widgetType === 'metric') {
      return {
        title: 'Metric Configuration Required',
        fields: ['Value field'],
      };
    }

    return {
      title: 'Widget Configuration Required',
      fields: ['Data mapping'],
    };
  };

  const config = getConfigurationMessage();

  return (
    <div className="flex flex-col items-center justify-center h-full text-center p-8">
      <div className="text-blue-500 text-4xl mb-4">⚙️</div>
      <div className="text-foreground font-medium mb-2">{config.title}</div>
      <div className="text-sm text-muted-foreground mb-4">
        Please configure the following fields:
      </div>
      <ul className="text-sm text-left text-muted-foreground mb-6 space-y-1">
        {config.fields.map((field, index) => (
          <li key={index} className="flex items-start gap-2">
            <span className="text-blue-500">•</span>
            <span>{field}</span>
          </li>
        ))}
      </ul>
      {onEdit && (
        <button
          onClick={onEdit}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
        >
          Configure Widget
        </button>
      )}
    </div>
  );
};
