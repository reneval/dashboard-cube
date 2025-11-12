import React from 'react';
import type { Widget, DataContext, QueryResult } from '@dashboard/core';
import { ChartWidgetFactory } from './chartRegistry';
import { DataTable } from './DataTable';
import { MetricCard } from './MetricCard';
import { BaseWidget, type BaseWidgetProps } from './BaseWidget';
import { extractMetricValue } from '../../utils/extractMetricValue';

/**
 * SecureWidget - Main widget component with ABAC security
 *
 * This component acts as a router, delegating to specific widget implementations:
 * - Chart widgets: Uses ChartWidgetFactory to dynamically select the right chart component
 * - Table widgets: Uses TableWidget (extends BaseWidget)
 * - Metric widgets: Uses MetricWidget (extends BaseWidget)
 *
 * All widgets inherit common functionality from BaseWidget:
 * - Data fetching with ABAC enforcement
 * - Permission checking
 * - Auto-refresh
 * - Error handling
 * - Loading states
 */

interface SecureWidgetProps {
  widget: Widget;
  dataContext: DataContext;
  isEditing?: boolean;
  onRemove?: () => void;
  onEdit?: () => void;
}

export const SecureWidget: React.FC<SecureWidgetProps> = ({
  widget,
  dataContext,
  isEditing = false,
  onRemove,
  onEdit,
}) => {
  // Chart widgets - use ChartWidgetFactory for dynamic chart type selection
  if (widget.type === 'chart') {
    return (
      <ChartWidgetFactory
        widget={widget}
        dataContext={dataContext}
        isEditing={isEditing}
        onRemove={onRemove}
        onEdit={onEdit}
      />
    );
  }

  // Table widget
  if (widget.type === 'table') {
    return (
      <TableWidget
        widget={widget}
        dataContext={dataContext}
        isEditing={isEditing}
        onRemove={onRemove}
        onEdit={onEdit}
      />
    );
  }

  // Metric widget
  if (widget.type === 'metric') {
    return (
      <MetricWidget
        widget={widget}
        dataContext={dataContext}
        isEditing={isEditing}
        onRemove={onRemove}
        onEdit={onEdit}
      />
    );
  }

  // Unsupported widget type
  return (
    <div className="bg-card border border-border rounded-lg overflow-hidden h-full flex items-center justify-center">
      <p className="text-muted-foreground">Unsupported widget type: {widget.type}</p>
    </div>
  );
};

/**
 * TableWidget - Table visualization widget
 * Extends BaseWidget to provide table rendering with DataTable component
 */
class TableWidget extends BaseWidget<BaseWidgetProps> {
  protected renderContent(data: QueryResult): React.ReactNode {
    return (
      <DataTable
        data={{
          rows: data.data || [],
          columns: data.columns || [],
          totalRows: data.rowCount || 0,
          page: 0,
          pageSize: 50,
        }}
      />
    );
  }
}

/**
 * MetricWidget - Single metric visualization widget
 * Extends BaseWidget to provide metric rendering with MetricCard component
 */
class MetricWidget extends BaseWidget<BaseWidgetProps> {
  protected renderContent(data: QueryResult): React.ReactNode {
    const metricData = data.data[0];

    if (!metricData) {
      return (
        <div className="flex items-center justify-center h-full">
          <p className="text-muted-foreground">No data available</p>
        </div>
      );
    }

    // Extract the metric value using shared utility
    const widget = this.props.widget;
    const measureField = widget.visualization?.mapping?.value;
    const value = extractMetricValue(metricData, measureField);

    return (
      <MetricCard
        data={{
          value,
          label: this.props.widget.title,
          trend: metricData.trend,
          unit: metricData.unit,
        }}
      />
    );
  }
}
