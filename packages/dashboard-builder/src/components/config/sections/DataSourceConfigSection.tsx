import React, { useEffect, useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { FormSelect, FormFieldSelector, type FieldOption } from '../form';
import { Card, CardHeader, CardTitle, CardDescription, CardBody, Accordion } from '../shared';
import { useSchemaMetadata, type CubeMetadata } from '../../../hooks/useSchemaMetadata';

/**
 * DataSourceConfigSection - Refactored with react-hook-form
 *
 * Handles data source and field selection with unified UX patterns
 * Uses FormFieldSelector for consistent field selection across all widget types
 */

export const DataSourceConfigSection: React.FC = () => {
  const { watch, setValue } = useFormContext();
  const { cubes, loading: cubesLoading, getSuggestedCubes } = useSchemaMetadata();

  const [selectedCube, setSelectedCube] = useState<CubeMetadata | null>(null);
  const [suggestedCubes, setSuggestedCubes] = useState<CubeMetadata[]>([]);

  const widgetType = watch('type');
  const cubeName = watch('query.cube');
  const chartType = watch('visualization.chartType');
  const mapping = watch('visualization.mapping') || {};

  // Load suggested cubes based on widget type
  useEffect(() => {
    const loadSuggestions = async () => {
      const suggestions = await getSuggestedCubes(widgetType);
      setSuggestedCubes(suggestions);
    };
    if (widgetType) {
      loadSuggestions();
    }
  }, [widgetType, getSuggestedCubes]);

  // Find selected cube from cube name
  useEffect(() => {
    if (cubeName && cubes.length > 0) {
      const cube = cubes.find((c) => c.name === cubeName);
      setSelectedCube(cube || null);
    } else {
      setSelectedCube(null);
    }
  }, [cubeName, cubes]);

  // Build field options from cube metadata
  const fieldOptions: FieldOption[] = React.useMemo(() => {
    if (!selectedCube) return [];

    const dimensions: FieldOption[] = selectedCube.dimensions.map((dim) => ({
      name: dim.name,
      type: 'dimension',
      title: dim.title || dim.name,
      description: dim.type,
    }));

    const measures: FieldOption[] = selectedCube.measures.map((measure) => ({
      name: measure.name,
      type: 'measure',
      title: measure.title || measure.name,
      description: measure.type,
    }));

    return [...dimensions, ...measures];
  }, [selectedCube]);

  // Handle cube selection
  const handleCubeChange = (value: string) => {
    setValue('query.cube', value, { shouldValidate: true, shouldDirty: true });
    const cube = cubes.find((c) => c.name === value);
    setSelectedCube(cube || null);

    // Clear field selections when cube changes
    setValue('visualization.mapping.xAxis', undefined, { shouldDirty: true });
    setValue('visualization.mapping.yAxis', undefined, { shouldDirty: true });
    setValue('visualization.mapping.value', undefined, { shouldDirty: true });
    setValue('visualization.mapping.dimensions', [], { shouldDirty: true });
    setValue('visualization.mapping.metrics', [], { shouldDirty: true });
    setValue('visualization.mapping.size', undefined, { shouldDirty: true });
    setValue('visualization.mapping.category', undefined, { shouldDirty: true });
    setValue('visualization.mapping.label', undefined, { shouldDirty: true });
    setValue('visualization.mapping.series', undefined, { shouldDirty: true });
  };

  return (
    <div className="data-source-config-section space-y-6">
      {/* Section Header */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-foreground mb-1">Data Source & Query</h3>
        <p className="text-sm text-muted-foreground">
          Configure where and how to fetch data for this widget
        </p>
      </div>

      {/* Cube Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Data Cube</CardTitle>
          <CardDescription>
            Choose a data cube that contains the measures and dimensions for your widget
          </CardDescription>
        </CardHeader>
        <CardBody className="space-y-4">
          {cubesLoading ? (
            <div className="w-full px-3 py-2 text-sm border border-border rounded bg-muted text-muted-foreground">
              Loading cubes...
            </div>
          ) : (
            <FormSelect
              name="query.cube"
              label="Select Cube"
              placeholder="Select a cube..."
              required
              searchable
              options={cubes.map((cube) => ({
                value: cube.name,
                label: cube.title || cube.name,
                description: `${cube.measures.length} measures, ${cube.dimensions.length} dimensions`,
              }))}
              onChange={handleCubeChange}
              helpText="Select the data cube that contains your data"
            />
          )}

          {/* Show cube info */}
          {selectedCube && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-md">
              <div className="flex items-start gap-3">
                <div className="text-blue-600 flex-shrink-0 mt-0.5">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                    />
                  </svg>
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-semibold text-blue-900 mb-1">
                    {selectedCube.title || selectedCube.name}
                  </h4>
                  {selectedCube.description && (
                    <p className="text-sm text-blue-800 mb-2">{selectedCube.description}</p>
                  )}
                  <div className="flex gap-4 text-xs text-blue-700">
                    <span className="flex items-center gap-1">
                      <span className="font-medium">{selectedCube.measures.length}</span> measures
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="font-medium">{selectedCube.dimensions.length}</span> dimensions
                    </span>
                    {selectedCube.segments && selectedCube.segments.length > 0 && (
                      <span className="flex items-center gap-1">
                        <span className="font-medium">{selectedCube.segments.length}</span> segments
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Show suggested cubes */}
          {suggestedCubes.length > 0 && !cubeName && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-700">
                Suggested for {widgetType} widgets:
              </p>
              <div className="flex flex-wrap gap-2">
                {suggestedCubes.map((cube) => (
                  <button
                    key={cube.name}
                    type="button"
                    onClick={() => handleCubeChange(cube.name)}
                    className="px-3 py-1.5 text-sm bg-blue-100 text-blue-700 rounded-md hover:bg-blue-200 transition-colors font-medium"
                  >
                    {cube.title || cube.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Field Selection - Unified across all widget types */}
      {selectedCube && fieldOptions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Select Fields</CardTitle>
            <CardDescription>
              Choose the data fields to display in your {widgetType} widget
            </CardDescription>
          </CardHeader>
          <CardBody className="space-y-6">
            {/* Debug info - visible for troubleshooting */}
            {process.env.NODE_ENV === 'development' && (
              <div className="text-xs text-gray-500 bg-gray-50 p-2 rounded border border-gray-200">
                Debug: {widgetType} widget | {fieldOptions.length} fields | Cube: {selectedCube.name}
              </div>
            )}

            {/* Chart Widget Fields (for charts with axes) */}
            {widgetType === 'chart' && chartType !== 'bubble' && chartType !== 'sunburst' && chartType !== 'pie' && chartType !== 'gauge' && (
              <>
                <FormFieldSelector
                  name="visualization.mapping.xAxis"
                  label="X-Axis Field"
                  fields={fieldOptions}
                  filter="dimension"
                  mode="simple"
                  multiple={false}
                  required
                  placeholder="Select X-axis field..."
                  helpText="Dimension for the horizontal axis (e.g., time, category)"
                />

                <FormFieldSelector
                  name="visualization.mapping.yAxis"
                  label="Y-Axis Fields"
                  fields={fieldOptions}
                  filter="measure"
                  mode="simple"
                  multiple={true}
                  required
                  placeholder="Select Y-axis fields..."
                  helpText="One or more measures for the vertical axis (e.g., revenue, count)"
                />

                {/* Series field (optional) */}
                <FormFieldSelector
                  name="visualization.mapping.series"
                  label="Series Field (Optional)"
                  fields={fieldOptions}
                  filter="dimension"
                  mode="simple"
                  multiple={false}
                  placeholder="Select series field..."
                  helpText="Dimension to split data into multiple series"
                />
              </>
            )}

            {/* Bubble Chart Specific Fields */}
            {widgetType === 'chart' && chartType === 'bubble' && (
              <>
                <FormFieldSelector
                  name="visualization.mapping.xAxis"
                  label="X-Axis Field"
                  fields={fieldOptions}
                  filter="measure"
                  mode="simple"
                  multiple={false}
                  required
                  placeholder="Select X-axis field..."
                  helpText="Numeric field for horizontal position (e.g., revenue, age)"
                />

                <FormFieldSelector
                  name="visualization.mapping.yAxis"
                  label="Y-Axis Field"
                  fields={fieldOptions}
                  filter="measure"
                  mode="simple"
                  multiple={false}
                  required
                  placeholder="Select Y-axis field..."
                  helpText="Numeric field for vertical position (e.g., profit, score)"
                />

                <FormFieldSelector
                  name="visualization.mapping.size"
                  label="Size Field"
                  fields={fieldOptions}
                  filter="measure"
                  mode="simple"
                  multiple={false}
                  required
                  placeholder="Select size field..."
                  helpText="Numeric field for bubble size (e.g., market share, population)"
                />

                <FormFieldSelector
                  name="visualization.mapping.category"
                  label="Category Field (Optional)"
                  fields={fieldOptions}
                  filter="dimension"
                  mode="simple"
                  multiple={false}
                  placeholder="Select category field..."
                  helpText="Categorical field for color-coding bubbles (e.g., region, product type)"
                />

                <FormFieldSelector
                  name="visualization.mapping.label"
                  label="Label Field (Optional)"
                  fields={fieldOptions}
                  mode="simple"
                  multiple={false}
                  placeholder="Select label field..."
                  helpText="Field to display as bubble label (defaults to X-axis field)"
                />
              </>
            )}

            {/* Sunburst Chart Specific Fields */}
            {widgetType === 'chart' && chartType === 'sunburst' && (
              <>
                <FormFieldSelector
                  name="visualization.mapping.dimensions"
                  label="Hierarchy Dimensions"
                  fields={fieldOptions}
                  filter="dimension"
                  mode="simple"
                  multiple={true}
                  required
                  placeholder="Select hierarchy dimensions..."
                  helpText="Ordered list of dimensions forming the hierarchy (e.g., Region → Country → City)"
                />

                <FormFieldSelector
                  name="visualization.mapping.value"
                  label="Value Field"
                  fields={fieldOptions}
                  filter="measure"
                  mode="simple"
                  multiple={false}
                  required
                  placeholder="Select value field..."
                  helpText="Numeric field determining segment sizes (e.g., revenue, count)"
                />
              </>
            )}

            {/* Pie Chart Specific Fields */}
            {widgetType === 'chart' && chartType === 'pie' && (
              <>
                <FormFieldSelector
                  name="visualization.mapping.category"
                  label="Category Field"
                  fields={fieldOptions}
                  filter="dimension"
                  mode="simple"
                  multiple={false}
                  required
                  placeholder="Select category field..."
                  helpText="Categorical field for pie segments (e.g., status, type, region)"
                />

                <FormFieldSelector
                  name="visualization.mapping.value"
                  label="Value Field"
                  fields={fieldOptions}
                  filter="measure"
                  mode="simple"
                  multiple={false}
                  required
                  placeholder="Select value field..."
                  helpText="Numeric field determining segment sizes (e.g., count, amount, revenue)"
                />
              </>
            )}

            {/* Gauge Chart Specific Fields */}
            {widgetType === 'chart' && chartType === 'gauge' && (
              <FormFieldSelector
                name="visualization.mapping.value"
                label="Value Field"
                fields={fieldOptions}
                filter="measure"
                mode="simple"
                multiple={false}
                required
                placeholder="Select value field..."
                helpText="Numeric field to display in the gauge (e.g., score, percentage, completion rate)"
              />
            )}

            {/* Metric Widget Fields */}
            {widgetType === 'metric' && (
              <FormFieldSelector
                name="visualization.mapping.value"
                label="Metric Value"
                fields={fieldOptions}
                filter="measure"
                mode="simple"
                multiple={false}
                required
                placeholder="Select metric value..."
                helpText="The measure to display as the main metric value"
              />
            )}

            {/* Table Widget Fields */}
            {widgetType === 'table' && (
              <>
                <FormFieldSelector
                  name="visualization.mapping.dimensions"
                  label="Dimensions (Columns)"
                  fields={fieldOptions}
                  filter="dimension"
                  mode="simple"
                  multiple={true}
                  placeholder="Select dimensions..."
                  helpText="Dimensions to display as table columns"
                />

                <FormFieldSelector
                  name="visualization.mapping.metrics"
                  label="Measures (Columns)"
                  fields={fieldOptions}
                  filter="measure"
                  mode="simple"
                  multiple={true}
                  placeholder="Select measures..."
                  helpText="Measures to display as table columns"
                />
              </>
            )}

            {/* Filter Widget Fields */}
            {widgetType === 'filter' && (
              <FormFieldSelector
                name="visualization.mapping.dimensions"
                label="Filter Fields"
                fields={fieldOptions}
                filter="dimension"
                mode="simple"
                multiple={true}
                required
                placeholder="Select filter fields..."
                helpText="Dimensions to use as filter controls"
              />
            )}

            {/* Field Selection Tips */}
            <div className="mt-6 p-4 bg-gray-50 border border-gray-200 rounded-md">
              <div className="flex gap-3">
                <div className="text-gray-600 flex-shrink-0">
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
                  <h4 className="text-sm font-semibold text-gray-900 mb-1">
                    Field Selection Guide
                  </h4>
                  <ul className="text-sm text-gray-700 space-y-1 list-disc list-inside">
                    <li>
                      <strong>Dimensions</strong> (📊) are categorical fields like names, dates,
                      categories
                    </li>
                    <li>
                      <strong>Measures</strong> (📈) are numeric fields like counts, sums,
                      averages
                    </li>
                    <li>Click "Advanced" for drag-and-drop field selection</li>
                  </ul>
                </div>
              </div>
            </div>
          </CardBody>
        </Card>
      )}

      {/* Empty state when cube has no fields */}
      {selectedCube && fieldOptions.length === 0 && (
        <div className="text-center py-12 bg-yellow-50 border border-yellow-200 rounded-lg">
          <div className="text-6xl mb-4">⚠️</div>
          <p className="text-lg font-medium mb-1 text-yellow-900">No Fields Available</p>
          <p className="text-sm text-yellow-800 mb-4">
            The selected cube "{selectedCube.name}" has no dimensions or measures.
          </p>
          <div className="text-xs text-yellow-700 bg-yellow-100 rounded p-3 max-w-md mx-auto">
            <p className="font-medium mb-1">Cube metadata:</p>
            <p>Dimensions: {selectedCube.dimensions.length}</p>
            <p>Measures: {selectedCube.measures.length}</p>
          </div>
        </div>
      )}

      {/* Empty state when no cube selected */}
      {!selectedCube && !cubesLoading && (
        <div className="text-center py-12 text-gray-500">
          <div className="text-6xl mb-4">📊</div>
          <p className="text-lg font-medium mb-1">No Cube Selected</p>
          <p className="text-sm">Select a data cube above to configure your widget fields</p>
        </div>
      )}
    </div>
  );
};
