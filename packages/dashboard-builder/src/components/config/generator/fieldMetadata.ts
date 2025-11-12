/**
 * Field Metadata System
 *
 * Defines the structure for auto-generated form fields.
 * Used by FieldGenerator to render appropriate form components.
 */

export interface SelectOption {
  value: string | number;
  label: string;
  description?: string;
}

export interface FieldMetadata {
  name: string;
  label: string;
  type: 'text' | 'number' | 'email' | 'url' | 'select' | 'toggle' | 'color';
  placeholder?: string;
  description?: string;
  required?: boolean;
  disabled?: boolean;

  // Number-specific
  min?: number;
  max?: number;
  step?: number;

  // Select-specific
  options?: SelectOption[];

  // Conditional rendering
  showIf?: (formValues: any) => boolean;
}

/**
 * Basic Section Fields
 * Auto-generate: title, id, type, refresh settings
 */
export const basicSectionFields: FieldMetadata[] = [
  {
    name: 'title',
    label: 'Widget Title',
    type: 'text',
    placeholder: 'e.g., Sales Overview',
    description: 'Displayed in the widget header',
    required: true,
  },
  {
    name: 'id',
    label: 'Widget ID',
    type: 'text',
    placeholder: 'Auto-generated if empty',
    description: 'Unique identifier for this widget',
    disabled: true,
  },
  {
    name: 'autoRefresh',
    label: 'Auto-refresh',
    type: 'toggle',
    description: 'Automatically refresh widget data at specified intervals',
  },
  {
    name: 'refreshInterval',
    label: 'Refresh Interval (seconds)',
    type: 'number',
    placeholder: '100',
    description: 'How often to refresh data (30-3600 seconds)',
    min: 30,
    max: 3600,
    step: 30,
    showIf: (values) => values.autoRefresh === true,
  },
];

/**
 * Styling Section Fields
 * Auto-generate: colors, typography, spacing
 */
export const stylingSectionFields: FieldMetadata[] = [
  {
    name: 'visualization.styling.colors[0]',
    label: 'Primary Color',
    type: 'color',
    description: 'Main color for chart elements',
  },
  {
    name: 'visualization.styling.colors[1]',
    label: 'Secondary Color',
    type: 'color',
    description: 'Secondary color for multi-series charts',
  },
  {
    name: 'visualization.styling.colors[2]',
    label: 'Tertiary Color',
    type: 'color',
    description: 'Third color for multi-series charts',
  },
  {
    name: 'visualization.styling.fontSize',
    label: 'Font Size',
    type: 'number',
    placeholder: '14',
    description: 'Base font size in pixels',
    min: 10,
    max: 24,
    step: 1,
  },
  {
    name: 'visualization.styling.fontFamily',
    label: 'Font Family',
    type: 'select',
    options: [
      { value: 'inherit', label: 'Inherit from theme' },
      { value: 'system-ui', label: 'System UI' },
      { value: 'Inter', label: 'Inter' },
      { value: 'Roboto', label: 'Roboto' },
      { value: 'monospace', label: 'Monospace' },
    ],
    description: 'Font family for text',
  },
];

/**
 * Visualization Section Fields (partial - simple options only)
 * Complex fields like data mapping will remain manual
 */
export const visualizationSectionFields: FieldMetadata[] = [
  {
    name: 'visualization.options.smooth',
    label: 'Smooth Lines',
    type: 'toggle',
    description: 'Use smooth curves for line charts',
    showIf: (values) => values.visualization?.chartType === 'line',
  },
  {
    name: 'visualization.options.area',
    label: 'Show Area',
    type: 'toggle',
    description: 'Fill area under line',
    showIf: (values) => values.visualization?.chartType === 'line',
  },
  {
    name: 'visualization.options.stack',
    label: 'Stack Series',
    type: 'toggle',
    description: 'Stack multiple series',
    showIf: (values) =>
      values.visualization?.chartType === 'line' ||
      values.visualization?.chartType === 'bar',
  },
  {
    name: 'visualization.options.horizontal',
    label: 'Horizontal Orientation',
    type: 'toggle',
    description: 'Display bars horizontally',
    showIf: (values) => values.visualization?.chartType === 'bar',
  },
  {
    name: 'visualization.options.showLegend',
    label: 'Show Legend',
    type: 'toggle',
    description: 'Display legend for multi-series charts',
  },
  {
    name: 'visualization.options.showGrid',
    label: 'Show Grid',
    type: 'toggle',
    description: 'Display background grid lines',
  },
];

/**
 * Advanced Section Fields (partial - security settings)
 */
export const advancedSectionFields: FieldMetadata[] = [
  {
    name: 'query.organizationField',
    label: 'Organization Field',
    type: 'text',
    placeholder: 'organization_id',
    description: 'Database column for organization filtering',
  },
  {
    name: 'cacheEnabled',
    label: 'Enable Caching',
    type: 'toggle',
    description: 'Cache query results for better performance',
  },
  {
    name: 'cacheDuration',
    label: 'Cache Duration (seconds)',
    type: 'number',
    placeholder: '300',
    description: 'How long to cache results',
    min: 60,
    max: 3600,
    step: 60,
    showIf: (values) => values.cacheEnabled === true,
  },
];

/**
 * Get fields for a specific section
 */
export function getFieldsForSection(sectionId: string): FieldMetadata[] {
  switch (sectionId) {
    case 'basic':
      return basicSectionFields;
    case 'styling':
      return stylingSectionFields;
    case 'visualization':
      return visualizationSectionFields;
    case 'advanced':
      return advancedSectionFields;
    default:
      return [];
  }
}

/**
 * Filter fields based on current form values (for conditional rendering)
 */
export function filterConditionalFields(
  fields: FieldMetadata[],
  formValues: any
): FieldMetadata[] {
  return fields.filter((field) => {
    if (!field.showIf) return true;
    return field.showIf(formValues);
  });
}
