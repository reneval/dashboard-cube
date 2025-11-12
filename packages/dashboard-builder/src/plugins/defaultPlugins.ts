/**
 * Default Widget Plugins
 *
 * Registers built-in widget renderers and metadata
 */

import { widgetPluginRegistry } from './WidgetPluginRegistry';
import { widgetMetadataRegistry } from './WidgetMetadata';
import { LineChartRenderer } from './renderers/LineChartRenderer';

/**
 * Register default widget plugins
 */
export function registerDefaultWidgets(): void {
  // ============================================================================
  // Line Chart
  // ============================================================================

  widgetPluginRegistry.register({
    id: 'chart.line',
    widgetType: 'chart',
    chartType: 'line',
    metadata: {
      id: 'chart.line',
      name: 'Line Chart',
      description: 'Display trends over time with line visualizations',
      icon: '📈',
      category: 'Charts',
      tags: ['chart', 'line', 'trend', 'time-series'],
    },
    renderer: LineChartRenderer,
    priority: 100,
  });

  widgetMetadataRegistry.register({
    id: 'line-chart',
    widgetType: 'chart',
    chartType: 'line',
    name: 'Line Chart',
    description: 'Configure line chart visualization',
    sections: [
      {
        id: 'mapping',
        label: 'Data Mapping',
        description: 'Map data fields to chart axes',
        fields: [
          {
            key: 'mapping.xAxis',
            label: 'X Axis',
            control: 'field-picker',
            fieldSource: ['dimension', 'time'],
            required: true,
            description: 'Field to use for X axis (typically time or category)',
          },
          {
            key: 'mapping.yAxis',
            label: 'Y Axis (Metrics)',
            control: 'multi-field-picker',
            fieldSource: 'metric',
            required: true,
            description: 'One or more metrics to plot',
          },
          {
            key: 'mapping.series',
            label: 'Series (Optional)',
            control: 'field-picker',
            fieldSource: 'dimension',
            description: 'Field to split data into multiple series',
          },
        ],
        defaultExpanded: true,
      },
      {
        id: 'visualization',
        label: 'Visualization Options',
        description: 'Customize chart appearance',
        fields: [
          {
            key: 'options.smooth',
            label: 'Smooth Lines',
            control: 'boolean',
            defaultValue: false,
            description: 'Draw smooth curved lines instead of straight segments',
          },
          {
            key: 'options.area',
            label: 'Show Area',
            control: 'boolean',
            defaultValue: false,
            description: 'Fill area under the line',
          },
          {
            key: 'options.areaOpacity',
            label: 'Area Opacity',
            control: 'slider',
            defaultValue: 0.3,
            validation: { min: 0, max: 1 },
            description: 'Opacity of area fill (0-1)',
            visible: (config) => config.options?.area === true,
          },
          {
            key: 'options.stack',
            label: 'Stack Lines',
            control: 'boolean',
            defaultValue: false,
            description: 'Stack multiple lines on top of each other',
          },
          {
            key: 'options.showLegend',
            label: 'Show Legend',
            control: 'boolean',
            defaultValue: true,
            description: 'Display legend for multiple series',
          },
          {
            key: 'options.showDataZoom',
            label: 'Enable Zoom',
            control: 'boolean',
            defaultValue: false,
            description: 'Add zoom and pan controls',
          },
          {
            key: 'options.showGrid',
            label: 'Show Grid Lines',
            control: 'boolean',
            defaultValue: true,
            description: 'Display grid lines in the background',
          },
        ],
        defaultExpanded: false,
      },
      {
        id: 'styling',
        label: 'Styling',
        description: 'Customize colors and appearance',
        fields: [
          {
            key: 'styling.colors',
            label: 'Color Palette',
            control: 'multiselect',
            options: [
              { label: 'Blue (#5470c6)', value: '#5470c6' },
              { label: 'Green (#91cc75)', value: '#91cc75' },
              { label: 'Orange (#fac858)', value: '#fac858' },
              { label: 'Red (#ee6666)', value: '#ee6666' },
              { label: 'Cyan (#73c0de)', value: '#73c0de' },
              { label: 'Teal (#3ba272)', value: '#3ba272' },
            ],
            description: 'Colors for chart series',
          },
          {
            key: 'options.lineWidth',
            label: 'Line Width',
            control: 'number',
            defaultValue: 2,
            validation: { min: 1, max: 10 },
            description: 'Width of lines in pixels',
          },
          {
            key: 'options.symbolSize',
            label: 'Point Size',
            control: 'number',
            defaultValue: 4,
            validation: { min: 0, max: 20 },
            description: 'Size of data points',
          },
        ],
        defaultExpanded: false,
        collapsible: true,
      },
    ],
  });

  // Add more widget plugins here...
  // - Bar Chart
  // - Pie Chart
  // - Table
  // - Metric Card
  // etc.
}
