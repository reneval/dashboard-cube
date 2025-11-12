import type { Widget, DataMapping } from '@dashboard/core';

/**
 * Custom validation functions for widget configuration
 */

/**
 * Validates that chart widgets have required data mapping fields
 */
export function validateChartDataMapping(widget: Partial<Widget>): string[] {
  const errors: string[] = [];

  if (widget.type !== 'chart') {
    return errors;
  }

  const mapping = widget.visualization?.mapping;
  const chartType = widget.visualization?.chartType;

  if (!chartType) {
    errors.push('Chart type is required for chart widgets');
    return errors;
  }

  switch (chartType) {
    case 'line':
    case 'bar':
      if (!mapping?.xAxis) {
        errors.push('X-axis field is required for line/bar charts');
      }
      if (!mapping?.yAxis || (Array.isArray(mapping.yAxis) && mapping.yAxis.length === 0)) {
        errors.push('At least one Y-axis field is required for line/bar charts');
      }
      break;

    case 'pie':
      if (!mapping?.category) {
        errors.push('Category field is required for pie charts');
      }
      if (!mapping?.value) {
        errors.push('Value field is required for pie charts');
      }
      break;

    case 'scatter':
      if (!mapping?.xAxis) {
        errors.push('X-axis field is required for scatter plots');
      }
      if (!mapping?.yAxis) {
        errors.push('Y-axis field is required for scatter plots');
      }
      break;

    case 'heatmap':
      if (!mapping?.xAxis) {
        errors.push('X-axis field is required for heatmaps');
      }
      if (!mapping?.yAxis) {
        errors.push('Y-axis field is required for heatmaps');
      }
      if (!mapping?.value) {
        errors.push('Value field is required for heatmaps');
      }
      break;

    case 'gauge':
      if (!mapping?.value) {
        errors.push('Value field is required for gauge charts');
      }
      break;
  }

  return errors;
}

/**
 * Validates that table widgets have required fields
 */
export function validateTableDataMapping(widget: Partial<Widget>): string[] {
  const errors: string[] = [];

  if (widget.type !== 'table') {
    return errors;
  }

  const mapping = widget.visualization?.mapping;

  if (!mapping?.dimensions?.length && !mapping?.metrics?.length) {
    errors.push('At least one dimension or metric is required for table widgets');
  }

  return errors;
}

/**
 * Validates that metric widgets have required fields
 */
export function validateMetricDataMapping(widget: Partial<Widget>): string[] {
  const errors: string[] = [];

  if (widget.type !== 'metric') {
    return errors;
  }

  const mapping = widget.visualization?.mapping;

  if (!mapping?.value) {
    errors.push('Value field is required for metric widgets');
  }

  return errors;
}

/**
 * Validates that data source has a cube selected
 */
export function validateDataSource(widget: Partial<Widget>): string[] {
  const errors: string[] = [];

  if (!widget.query?.cube) {
    errors.push('Please select a data cube');
  }

  return errors;
}

/**
 * Validates color palette
 */
export function validateColorPalette(colors: string[]): string[] {
  const errors: string[] = [];

  if (colors.length === 0) {
    errors.push('At least one color is required');
  }

  const hexRegex = /^#[0-9A-F]{6}$/i;
  colors.forEach((color, index) => {
    if (!hexRegex.test(color)) {
      errors.push(`Color ${index + 1} (${color}) is not a valid hex color`);
    }
  });

  return errors;
}

/**
 * Validates refresh interval
 */
export function validateRefreshInterval(interval?: number): string[] {
  const errors: string[] = [];

  if (interval !== undefined && interval !== 0) {
    if (interval < 10) {
      errors.push('Refresh interval must be at least 10 seconds or 0 to disable');
    }
    if (interval > 3600) {
      errors.push('Refresh interval cannot exceed 1 hour (3600 seconds)');
    }
  }

  return errors;
}

/**
 * Validates interaction configuration
 */
export function validateInteractions(widget: Partial<Widget>): string[] {
  const errors: string[] = [];

  widget.interactions?.forEach((interaction, index) => {
    if (interaction.action === 'filter' && !interaction.target) {
      errors.push(`Interaction ${index + 1}: Target widget is required for filter actions`);
    }
    if (interaction.action === 'navigate' && !interaction.parameters?.url) {
      errors.push(`Interaction ${index + 1}: URL is required for navigate actions`);
    }
  });

  return errors;
}

/**
 * Validates filter configuration
 */
export function validateFilters(widget: Partial<Widget>): string[] {
  const errors: string[] = [];

  widget.filters?.forEach((filter, index) => {
    if (!filter.field) {
      errors.push(`Filter ${index + 1}: Field is required`);
    }
    if (filter.value === undefined || filter.value === null || filter.value === '') {
      // Some operators don't require values
      if (!['is_null', 'is_not_null'].includes(filter.operator)) {
        errors.push(`Filter ${index + 1}: Value is required for ${filter.operator} operator`);
      }
    }
  });

  return errors;
}

/**
 * Validates ABAC security configuration
 */
export function validateSecurity(widget: Partial<Widget>): string[] {
  const errors: string[] = [];

  if (!widget.query?.organizationField) {
    errors.push('Organization field is required for multi-tenant security');
  }

  if (widget.query?.requiredAttributes && widget.query.requiredAttributes.length === 0) {
    errors.push('At least one required attribute should be specified for ABAC security');
  }

  return errors;
}

/**
 * Validates entire widget configuration
 */
export function validateWidget(widget: Partial<Widget>): Record<string, string[]> {
  return {
    basic: [],
    dataSource: validateDataSource(widget),
    visualization: [
      ...validateChartDataMapping(widget),
      ...validateTableDataMapping(widget),
      ...validateMetricDataMapping(widget),
    ],
    filters: validateFilters(widget),
    interactions: validateInteractions(widget),
    styling: widget.visualization?.styling?.colors
      ? validateColorPalette(widget.visualization.styling.colors)
      : [],
    advanced: validateSecurity(widget),
  };
}

/**
 * Checks if widget configuration is valid (no errors)
 */
export function isWidgetValid(widget: Partial<Widget>): boolean {
  const validationResults = validateWidget(widget);
  return Object.values(validationResults).every(errors => errors.length === 0);
}

/**
 * Gets total error count across all sections
 */
export function getTotalErrorCount(widget: Partial<Widget>): number {
  const validationResults = validateWidget(widget);
  return Object.values(validationResults).reduce((total, errors) => total + errors.length, 0);
}

/**
 * Gets section-specific error count
 */
export function getSectionErrorCount(
  widget: Partial<Widget>,
  section: keyof ReturnType<typeof validateWidget>
): number {
  const validationResults = validateWidget(widget);
  return validationResults[section]?.length || 0;
}
