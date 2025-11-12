import React, { useState } from 'react';
import { useDashboardStore } from '../../stores/dashboardStore';
import type { Widget } from '@dashboard/core';

interface WidgetTemplate {
  id: string;
  type: 'chart' | 'table' | 'metric' | 'filter';
  name: string;
  description: string;
  icon: string;
  defaultConfig: Partial<Widget>;
}

const WIDGET_TEMPLATES: WidgetTemplate[] = [
  {
    id: 'line-chart',
    type: 'chart',
    name: 'Line Chart',
    description: 'Display trends over time',
    icon: '📈',
    defaultConfig: {
      type: 'chart',
      title: 'New Line Chart',
      visualization: {
        type: 'echarts',
        chartType: 'line',
        options: {
          smooth: true,
          area: false,
        },
        mapping: {},
        styling: {
          colors: ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b'],
        },
      },
    },
  },
  {
    id: 'area-chart',
    type: 'chart',
    name: 'Area Chart',
    description: 'Show cumulative trends with filled areas',
    icon: '📊',
    defaultConfig: {
      type: 'chart',
      title: 'New Area Chart',
      visualization: {
        type: 'echarts',
        chartType: 'line',
        options: {
          smooth: true,
          area: true,
        },
        mapping: {},
        styling: {
          colors: ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b'],
        },
      },
    },
  },
  {
    id: 'bar-chart',
    type: 'chart',
    name: 'Bar Chart',
    description: 'Compare values across categories',
    icon: '📊',
    defaultConfig: {
      type: 'chart',
      title: 'New Bar Chart',
      visualization: {
        type: 'echarts',
        chartType: 'bar',
        options: {
          horizontal: false,
          stack: false,
          showLegend: true,
        },
        mapping: {},
        styling: {
          colors: ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b'],
        },
      },
    },
  },
  {
    id: 'pie-chart',
    type: 'chart',
    name: 'Pie Chart',
    description: 'Show proportions and percentages',
    icon: '🥧',
    defaultConfig: {
      type: 'chart',
      title: 'New Pie Chart',
      visualization: {
        type: 'echarts',
        chartType: 'pie',
        options: {
          showLegend: true,
          showLabels: true,
          showLabelLines: true,
          labelFormat: '{b}: {d}%',
          outerRadius: '70%',
        },
        mapping: {},
        styling: {
          colors: ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4'],
        },
      },
    },
  },
  {
    id: 'donut-chart',
    type: 'chart',
    name: 'Donut Chart',
    description: 'Pie chart with center hole',
    icon: '🍩',
    defaultConfig: {
      type: 'chart',
      title: 'New Donut Chart',
      visualization: {
        type: 'echarts',
        chartType: 'pie',
        options: {
          innerRadius: '40%',
          outerRadius: '70%',
          showLegend: true,
          showLabels: true,
          showLabelLines: true,
          labelFormat: '{b}: {d}%',
        },
        mapping: {},
        styling: {
          colors: ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4'],
        },
      },
    },
  },
  {
    id: 'scatter-chart',
    type: 'chart',
    name: 'Scatter Plot',
    description: 'Visualize relationships between variables',
    icon: '⚫',
    defaultConfig: {
      type: 'chart',
      title: 'New Scatter Plot',
      visualization: {
        type: 'echarts',
        chartType: 'scatter',
        options: {
          symbolSize: 10,
          showLegend: true,
          showLabels: false,
          enableZoom: false,
        },
        mapping: {},
        styling: {
          colors: ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b'],
        },
      },
    },
  },
  {
    id: 'gauge-chart',
    type: 'chart',
    name: 'Gauge Chart',
    description: 'Display progress or KPI values',
    icon: '⏲️',
    defaultConfig: {
      type: 'chart',
      title: 'New Gauge',
      visualization: {
        type: 'echarts',
        chartType: 'gauge',
        options: {
          min: 0,
          max: 100,
          showLabels: true,
          showDetail: true,
          showTitle: true,
        },
        mapping: {},
        styling: {
          colors: ['#3b82f6'],
        },
      },
    },
  },
  {
    id: 'heatmap-chart',
    type: 'chart',
    name: 'Heatmap',
    description: 'Show data density with color intensity',
    icon: '🔥',
    defaultConfig: {
      type: 'chart',
      title: 'New Heatmap',
      visualization: {
        type: 'echarts',
        chartType: 'heatmap',
        options: {
          showLabels: true,
          showVisualMap: true,
          showSplitArea: true,
        },
        mapping: {},
        styling: {
          colors: ['#313695', '#4575b4', '#74add1', '#abd9e9', '#e0f3f8', '#ffffbf', '#fee090', '#fdae61', '#f46d43', '#d73027', '#a50026'],
        },
      },
    },
  },
  {
    id: 'd3-bar-chart',
    type: 'chart',
    name: 'D3 Bar Chart',
    description: 'Beautiful bar charts with D3.js',
    icon: '📊',
    defaultConfig: {
      type: 'chart',
      title: 'New D3 Bar Chart',
      visualization: {
        type: 'd3',
        chartType: 'd3bar',
        options: {
          orientation: 'vertical',
          grouped: true,
          showLegend: true,
        },
        mapping: {},
        styling: {
          colors: ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b'],
          fontSize: 12,
        },
      },
    },
  },
  {
    id: 'bubble-chart',
    type: 'chart',
    name: 'Bubble Chart',
    description: 'Show relationships between three variables',
    icon: '🫧',
    defaultConfig: {
      type: 'chart',
      title: 'New Bubble Chart',
      visualization: {
        type: 'd3',
        chartType: 'bubble',
        options: {
          showLegend: true,
          showGrid: true,
          showLabels: true,
          enableZoom: true,
          minRadius: 5,
          maxRadius: 40,
        },
        mapping: {},
        styling: {
          colors: ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4'],
          fontSize: 12,
        },
      },
    },
  },
  {
    id: 'sunburst-chart',
    type: 'chart',
    name: 'Sunburst Chart',
    description: 'Visualize hierarchical data with radial layout',
    icon: '☀️',
    defaultConfig: {
      type: 'chart',
      title: 'New Sunburst Chart',
      visualization: {
        type: 'd3',
        chartType: 'sunburst',
        options: {
          colorScheme: 'viridis',
          showLabels: true,
          transitionDuration: 750,
        },
        mapping: {},
        styling: {
          colors: ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b'],
          fontSize: 12,
        },
      },
    },
  },
  {
    id: 'data-table',
    type: 'table',
    name: 'Data Table',
    description: 'Display data in tabular format',
    icon: '📋',
    defaultConfig: {
      type: 'table',
      title: 'New Table',
      visualization: {
        type: 'table',
        options: {},
        mapping: {
          dimensions: [],
          metrics: [],
        },
        styling: {},
      },
    },
  },
  {
    id: 'metric-card',
    type: 'metric',
    name: 'Metric Card',
    description: 'Show single KPI or metric',
    icon: '🎯',
    defaultConfig: {
      type: 'metric',
      title: 'New Metric',
      visualization: {
        type: 'metric',
        options: {},
        mapping: {},
        styling: {
          colors: ['#3b82f6'],
        },
      },
    },
  },
];

interface WidgetPaletteProps {
  isOpen: boolean;
  onClose?: () => void;
  className?: string;
}

export const WidgetPalette: React.FC<WidgetPaletteProps> = ({
  isOpen,
  onClose,
  className = '',
}) => {
  const { addWidget } = useDashboardStore();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTemplates = WIDGET_TEMPLATES.filter(
    (template) =>
      template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      template.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAddWidget = (template: WidgetTemplate) => {
    addWidget({
      ...template.defaultConfig,
      dataSource: {
        id: 'default',
        name: 'Default Data Source',
        type: 'clickhouse',
        connection: {},
      },
      query: {
        baseQuery: 'SELECT * FROM vulnerabilities',
        requiredAttributes: [],
        organizationField: 'organization_id',
        parameters: [],
      },
      filters: [],
      interactions: [],
      refreshInterval: 100,
    } as Omit<Widget, 'id'>);
  };

  if (!isOpen) return null;

  return (
    <div
      className={`widget-palette bg-background border-l border-border h-full flex flex-col ${className}`}
    >
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-foreground">Add Widget</h2>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 hover:bg-muted rounded transition-colors"
            >
              ×
            </button>
          )}
        </div>
        <input
          type="search"
          placeholder="Search widgets..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-border rounded bg-background"
        />
      </div>

      {/* Widget Grid */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="grid grid-cols-1 gap-3">
          {filteredTemplates.map((template) => (
            <WidgetTemplateCard
              key={template.id}
              template={template}
              onAdd={() => handleAddWidget(template)}
            />
          ))}
        </div>

        {filteredTemplates.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            No widgets found matching "{searchQuery}"
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-border text-xs text-muted-foreground">
        <p>Click or drag a widget to add it to your dashboard.</p>
        <p className="mt-1">You can customize and reposition it after adding.</p>
      </div>
    </div>
  );
};

interface WidgetTemplateCardProps {
  template: WidgetTemplate;
  onAdd: () => void;
}

const WidgetTemplateCard: React.FC<WidgetTemplateCardProps> = ({ template, onAdd }) => {
  const handleDragStart = (e: React.DragEvent) => {
    console.log('[WidgetPalette] Drag started:', template.name);

    // Set drag data with widget template info
    e.dataTransfer.setData('application/json', JSON.stringify({
      type: '__widget_template__',
      template: template
    }));

    e.dataTransfer.effectAllowed = 'copy';

    // Add some visual feedback
    if (e.currentTarget instanceof HTMLElement) {
      e.currentTarget.style.opacity = '0.5';
    }
  };

  const handleDragEnd = (e: React.DragEvent) => {
    // Reset visual feedback
    if (e.currentTarget instanceof HTMLElement) {
      e.currentTarget.style.opacity = '1';
    }
  };

  return (
    <div
      draggable={true}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onClick={onAdd}
      className="flex items-start gap-3 p-3 text-left border border-border rounded hover:border-primary hover:bg-muted/50 transition-colors cursor-grab active:cursor-grabbing"
    >
      <div className="text-3xl flex-shrink-0">{template.icon}</div>
      <div className="flex-1 min-w-0">
        <div className="font-medium text-foreground mb-1">{template.name}</div>
        <div className="text-sm text-muted-foreground line-clamp-2">
          {template.description}
        </div>
      </div>
    </div>
  );
};
