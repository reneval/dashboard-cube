import React from 'react';
import { useFormContext } from 'react-hook-form';
import { FormSelect, FormToggle, FormColorPicker, FormInput } from '../form';
import { Card, CardHeader, CardTitle, CardDescription, CardBody } from '../shared';

/**
 * VisualizationConfigSection - Refactored with react-hook-form
 *
 * Handles visualization configuration for all widget types
 */

export const VisualizationConfigSection: React.FC = () => {
  const { watch } = useFormContext();

  const widgetType = watch('type');
  const chartType = watch('visualization.chartType');

  return (
    <div className="visualization-config-section space-y-6">
      {/* Section Header */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-foreground mb-1">
          Visualization Settings
        </h3>
        <p className="text-sm text-muted-foreground">
          Configure how your data is displayed
        </p>
      </div>

      {/* Chart Widget Visualization */}
      {widgetType === 'chart' && (
        <Card>
          <CardHeader>
            <CardTitle>Chart Configuration</CardTitle>
            <CardDescription>
              Configure chart type, styling, and display options
            </CardDescription>
          </CardHeader>
          <CardBody className="space-y-6">
            {/* Color Configuration */}
            <div className="space-y-4">
              <h4 className="text-sm font-medium text-gray-900">Color Palette</h4>

              <FormColorPicker
                name="visualization.styling.colors[0]"
                label="Primary Color"
                helpText="Main color for the chart"
              />

              <FormColorPicker
                name="visualization.styling.colors[1]"
                label="Secondary Color"
              />
              <FormColorPicker
                name="visualization.styling.colors[2]"
                label="Tertiary Color"
              />
            </div>

            {/* Chart-specific options */}
            {chartType === 'line' && (
              <div className="space-y-4 p-4 bg-gray-50 border border-gray-200 rounded-md">
                <h4 className="text-sm font-semibold text-gray-900">Line Chart Options</h4>

                <FormToggle
                  name="visualization.options.smooth"
                  label="Smooth Lines"
                  description="Use curved lines instead of straight segments"
                />

                <FormToggle
                  name="visualization.options.area"
                  label="Area Fill"
                  description="Fill the area under the line"
                />

                <FormToggle
                  name="visualization.options.stack"
                  label="Stack Series"
                  description="Stack multiple series on top of each other"
                />
              </div>
            )}

            {(chartType === 'bar' || chartType === 'd3bar') && (
              <div className="space-y-4 p-4 bg-gray-50 border border-gray-200 rounded-md">
                <h4 className="text-sm font-semibold text-gray-900">Bar Chart Options</h4>

                <FormToggle
                  name="visualization.options.horizontal"
                  label="Horizontal Bars"
                  description="Display bars horizontally instead of vertically"
                />

                <FormToggle
                  name="visualization.options.stack"
                  label="Stack Series"
                  description="Stack multiple series on top of each other"
                />

                {chartType === 'bar' && (
                  <>
                    <FormInput
                      name="visualization.options.barWidth"
                      label="Bar Width"
                      placeholder="60%"
                      helpText="Width of bars (e.g., '60%' or 20 for pixels)"
                    />

                    <FormInput
                      name="visualization.options.labelRotation"
                      type="number"
                      label="Label Rotation (degrees)"
                      min={-90}
                      max={90}
                      placeholder="0"
                      helpText="Rotate x-axis labels"
                    />
                  </>
                )}
              </div>
            )}

            {chartType === 'bubble' && (
              <div className="space-y-4 p-4 bg-gray-50 border border-gray-200 rounded-md">
                <h4 className="text-sm font-semibold text-gray-900">Bubble Chart Options</h4>

                <FormToggle
                  name="visualization.options.showLegend"
                  label="Show Legend"
                  description="Display color-coded legend for categories"
                />

                <FormToggle
                  name="visualization.options.showGrid"
                  label="Show Grid"
                  description="Display grid lines for easier reading"
                />

                <FormToggle
                  name="visualization.options.showLabels"
                  label="Show Labels"
                  description="Display labels on larger bubbles"
                />

                <FormToggle
                  name="visualization.options.enableZoom"
                  label="Enable Zoom/Pan"
                  description="Allow users to zoom and pan the chart"
                />

                <FormInput
                  name="visualization.options.minRadius"
                  type="number"
                  label="Minimum Radius (px)"
                  min={3}
                  max={20}
                  placeholder="5"
                  helpText="Smallest bubble size"
                />

                <FormInput
                  name="visualization.options.maxRadius"
                  type="number"
                  label="Maximum Radius (px)"
                  min={20}
                  max={100}
                  placeholder="40"
                  helpText="Largest bubble size"
                />
              </div>
            )}

            {chartType === 'sunburst' && (
              <div className="space-y-4 p-4 bg-gray-50 border border-gray-200 rounded-md">
                <h4 className="text-sm font-semibold text-gray-900">Sunburst Chart Options</h4>

                <FormSelect
                  name="visualization.options.colorScheme"
                  label="Color Scheme"
                  options={[
                    { value: 'viridis', label: 'Viridis (Green-Blue)' },
                    { value: 'warm', label: 'Warm (Red-Yellow)' },
                    { value: 'cool', label: 'Cool (Blue-Purple)' },
                    { value: 'rainbow', label: 'Rainbow' },
                    { value: 'spectral', label: 'Spectral' },
                  ]}
                  helpText="Color scheme for hierarchical levels"
                />

                <FormToggle
                  name="visualization.options.showLabels"
                  label="Show Labels"
                  description="Display labels on chart segments"
                />

                <FormInput
                  name="visualization.options.innerRadius"
                  type="number"
                  label="Inner Radius"
                  min={0}
                  max={100}
                  placeholder="0"
                  helpText="Inner radius for donut effect (0 = full circle)"
                />

                <FormInput
                  name="visualization.options.transitionDuration"
                  type="number"
                  label="Transition Duration (ms)"
                  min={0}
                  max={2000}
                  placeholder="750"
                  helpText="Animation duration for zoom transitions"
                />
              </div>
            )}

            {chartType === 'pie' && (
              <div className="space-y-4 p-4 bg-gray-50 border border-gray-200 rounded-md">
                <h4 className="text-sm font-semibold text-gray-900">Pie/Donut Chart Options</h4>

                <FormToggle
                  name="visualization.options.showLegend"
                  label="Show Legend"
                  description="Display legend for chart segments"
                />

                <FormToggle
                  name="visualization.options.showLabels"
                  label="Show Labels"
                  description="Display labels on segments"
                />

                <FormToggle
                  name="visualization.options.showLabelLines"
                  label="Show Label Lines"
                  description="Display lines connecting labels to segments"
                />

                <FormInput
                  name="visualization.options.innerRadius"
                  label="Inner Radius"
                  placeholder="40%"
                  helpText="Inner radius for donut effect (e.g., '40%' or empty for pie)"
                />

                <FormInput
                  name="visualization.options.outerRadius"
                  label="Outer Radius"
                  placeholder="70%"
                  helpText="Outer radius of chart (e.g., '70%')"
                />

                <FormInput
                  name="visualization.options.labelFormat"
                  label="Label Format"
                  placeholder="{b}: {d}%"
                  helpText="{b} = name, {c} = value, {d} = percentage"
                />

                <FormInput
                  name="visualization.options.borderRadius"
                  type="number"
                  label="Border Radius (px)"
                  min={0}
                  max={20}
                  placeholder="0"
                  helpText="Rounded corners for segments"
                />

                <FormSelect
                  name="visualization.options.legendOrientation"
                  label="Legend Orientation"
                  options={[
                    { value: 'horizontal', label: 'Horizontal' },
                    { value: 'vertical', label: 'Vertical' },
                  ]}
                />

                <FormSelect
                  name="visualization.options.legendPosition"
                  label="Legend Position"
                  options={[
                    { value: 'left', label: 'Left' },
                    { value: 'center', label: 'Center' },
                    { value: 'right', label: 'Right' },
                  ]}
                />
              </div>
            )}

            {chartType === 'scatter' && (
              <div className="space-y-4 p-4 bg-gray-50 border border-gray-200 rounded-md">
                <h4 className="text-sm font-semibold text-gray-900">Scatter Plot Options</h4>

                <FormToggle
                  name="visualization.options.showLegend"
                  label="Show Legend"
                  description="Display legend for data series"
                />

                <FormToggle
                  name="visualization.options.enableZoom"
                  label="Enable Zoom/Pan"
                  description="Allow users to zoom and pan the chart"
                />

                <FormInput
                  name="visualization.options.symbolSize"
                  type="number"
                  label="Point Size"
                  min={3}
                  max={50}
                  placeholder="10"
                  helpText="Size of scatter points"
                />

                <FormToggle
                  name="visualization.options.showLabels"
                  label="Show Labels"
                  description="Display labels on points"
                />
              </div>
            )}

            {chartType === 'gauge' && (
              <div className="space-y-4 p-4 bg-gray-50 border border-gray-200 rounded-md">
                <h4 className="text-sm font-semibold text-gray-900">Gauge Chart Options</h4>

                <FormInput
                  name="visualization.options.min"
                  type="number"
                  label="Minimum Value"
                  placeholder="0"
                  helpText="Minimum value on gauge"
                />

                <FormInput
                  name="visualization.options.max"
                  type="number"
                  label="Maximum Value"
                  placeholder="100"
                  helpText="Maximum value on gauge"
                />

                <FormInput
                  name="visualization.options.unit"
                  label="Unit"
                  placeholder="%"
                  helpText="Unit to display (e.g., '%', '°C', 'MB')"
                />

                <FormInput
                  name="visualization.options.gaugeWidth"
                  type="number"
                  label="Gauge Width (px)"
                  min={10}
                  max={100}
                  placeholder="30"
                  helpText="Width of gauge arc"
                />

                <FormToggle
                  name="visualization.options.showLabels"
                  label="Show Axis Labels"
                  description="Display value labels around gauge"
                />

                <FormToggle
                  name="visualization.options.showDetail"
                  label="Show Detail Value"
                  description="Display large value in center"
                />

                <FormToggle
                  name="visualization.options.showTitle"
                  label="Show Title"
                  description="Display title below gauge"
                />
              </div>
            )}

            {chartType === 'heatmap' && (
              <div className="space-y-4 p-4 bg-gray-50 border border-gray-200 rounded-md">
                <h4 className="text-sm font-semibold text-gray-900">Heatmap Options</h4>

                <FormToggle
                  name="visualization.options.showLabels"
                  label="Show Cell Values"
                  description="Display values in heatmap cells"
                />

                <FormToggle
                  name="visualization.options.showVisualMap"
                  label="Show Color Legend"
                  description="Display color scale legend"
                />

                <FormToggle
                  name="visualization.options.showSplitArea"
                  label="Show Grid"
                  description="Display grid lines between cells"
                />

                <FormInput
                  name="visualization.options.min"
                  type="number"
                  label="Minimum Value"
                  placeholder="Auto"
                  helpText="Override minimum value for color scale"
                />

                <FormInput
                  name="visualization.options.max"
                  type="number"
                  label="Maximum Value"
                  placeholder="Auto"
                  helpText="Override minimum value for color scale"
                />

                <FormSelect
                  name="visualization.options.visualMapOrientation"
                  label="Legend Orientation"
                  options={[
                    { value: 'vertical', label: 'Vertical' },
                    { value: 'horizontal', label: 'Horizontal' },
                  ]}
                />

                <FormSelect
                  name="visualization.options.visualMapPosition"
                  label="Legend Position"
                  options={[
                    { value: 'left', label: 'Left' },
                    { value: 'right', label: 'Right' },
                  ]}
                />
              </div>
            )}

            {/* Styling options */}
            <div className="space-y-4 p-4 bg-gray-50 border border-gray-200 rounded-md">
              <h4 className="text-sm font-semibold text-gray-900">Styling</h4>

              <FormInput
                name="visualization.styling.fontSize"
                type="number"
                label="Font Size (px)"
                min={8}
                max={24}
                placeholder="14"
                helpText="Font size for chart labels and text"
              />

              <FormInput
                name="visualization.styling.fontFamily"
                label="Font Family"
                placeholder="inherit"
                helpText="Font family for chart text (leave empty to inherit)"
              />
            </div>
          </CardBody>
        </Card>
      )}

      {/* Table Widget Visualization */}
      {widgetType === 'table' && (
        <Card>
          <CardHeader>
            <CardTitle>Table Configuration</CardTitle>
            <CardDescription>
              Configure table display and interaction options
            </CardDescription>
          </CardHeader>
          <CardBody className="space-y-6">
            <FormToggle
              name="visualization.options.sortable"
              label="Sortable Columns"
              description="Allow users to sort table by clicking column headers"
            />

            <FormToggle
              name="visualization.options.filterable"
              label="Column Filters"
              description="Show filter controls for each column"
            />

            <FormToggle
              name="visualization.options.pagination"
              label="Pagination"
              description="Split data into pages"
            />

            {watch('visualization.options.pagination') && (
              <FormInput
                name="visualization.options.pageSize"
                type="number"
                label="Page Size"
                min={10}
                max={100}
                placeholder="50"
                helpText="Number of rows per page"
              />
            )}

            <div className="space-y-4 p-4 bg-gray-50 border border-gray-200 rounded-md">
              <h4 className="text-sm font-semibold text-gray-900">Table Options</h4>

              <FormToggle
                name="visualization.options.rowSelection"
                label="Row Selection"
                description="Allow users to select rows"
              />

              <FormToggle
                name="visualization.options.exportable"
                label="Export to CSV"
                description="Show button to export table data"
              />
            </div>
          </CardBody>
        </Card>
      )}

      {/* Metric Widget Visualization */}
      {widgetType === 'metric' && (
        <Card>
          <CardHeader>
            <CardTitle>Metric Configuration</CardTitle>
            <CardDescription>
              Configure metric display and formatting
            </CardDescription>
          </CardHeader>
          <CardBody className="space-y-6">
            <FormSelect
              name="visualization.options.format"
              label="Number Format"
              options={[
                { value: 'number', label: 'Number', description: '1,234.56' },
                { value: 'currency', label: 'Currency', description: '$1,234.56' },
                { value: 'percent', label: 'Percentage', description: '12.34%' },
                { value: 'compact', label: 'Compact', description: '1.2K' },
              ]}
              helpText="How to format the metric value"
            />

            <FormToggle
              name="visualization.options.showTrend"
              label="Show Trend"
              description="Display trend indicator (up/down arrow)"
            />

            <FormToggle
              name="visualization.options.showComparison"
              label="Show Comparison"
              description="Display comparison to previous period"
            />

            <div className="space-y-4 p-4 bg-gray-50 border border-gray-200 rounded-md">
              <h4 className="text-sm font-semibold text-gray-900">Metric Options</h4>

              <FormInput
                name="visualization.options.prefix"
                label="Prefix"
                placeholder="$"
                helpText="Text to show before the value"
              />

              <FormInput
                name="visualization.options.suffix"
                label="Suffix"
                placeholder="per month"
                helpText="Text to show after the value"
              />

              <FormColorPicker
                name="visualization.styling.backgroundColor"
                label="Background Color"
                helpText="Background color for the metric card"
              />
            </div>
          </CardBody>
        </Card>
      )}

      {/* Configuration Tips */}
      <div className="p-4 bg-blue-50 border border-blue-200 rounded-md">
        <div className="flex gap-3">
          <div className="text-blue-600 flex-shrink-0">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <div className="flex-1">
            <h4 className="text-sm font-semibold text-blue-900 mb-1">
              Visualization Tips
            </h4>
            <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
              <li>Choose chart types that match your data and story</li>
              <li>Use consistent colors across your dashboard</li>
              <li>Toggle "Advanced" for more customization options</li>
              <li>Preview updates instantly with mock data</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
