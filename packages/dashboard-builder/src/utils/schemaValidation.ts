import type { Widget } from '@dashboard/core';
import type { CubeMetadata } from '../hooks/useSchemaMetadata';

/**
 * Validation result structure
 */
export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}

export interface ValidationError {
  field: string;
  message: string;
  severity: 'error';
}

export interface ValidationWarning {
  field: string;
  message: string;
  severity: 'warning';
}

/**
 * Validate widget configuration against cube schema
 *
 * Checks that:
 * - Selected cube exists
 * - Mapped fields exist in the cube
 * - Field types are appropriate for the visualization
 * - Required fields are mapped
 *
 * @param widget - Widget configuration to validate
 * @param cubeMetadata - Cube metadata for validation
 * @returns Validation result with errors and warnings
 */
export function validateWidgetSchema(
  widget: Widget,
  cubeMetadata: CubeMetadata | null
): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  // Check if cube is selected
  if (!widget.query?.cube) {
    errors.push({
      field: 'cube',
      message: 'No cube selected. Please select a data cube.',
      severity: 'error',
    });
    return { valid: false, errors, warnings };
  }

  // Check if cube metadata is available
  if (!cubeMetadata) {
    errors.push({
      field: 'cube',
      message: `Cube "${widget.query.cube}" not found or could not be loaded.`,
      severity: 'error',
    });
    return { valid: false, errors, warnings };
  }

  const mapping = widget.visualization?.mapping || {};
  const dimensions = cubeMetadata.dimensions.map(d => d.name);
  const measures = cubeMetadata.measures.map(m => m.name);
  const allFields = [...dimensions, ...measures];

  // Validate based on widget type
  if (widget.type === 'chart') {
    const chartType = widget.visualization?.chartType;

    if (!chartType) {
      errors.push({
        field: 'chartType',
        message: 'Chart type not specified.',
        severity: 'error',
      });
    }

    // Validate field mappings based on chart type
    if (chartType === 'pie') {
      // Pie chart requires category and value
      if (!mapping.category) {
        errors.push({
          field: 'mapping.category',
          message: 'Category field is required for pie charts.',
          severity: 'error',
        });
      } else if (!allFields.includes(mapping.category)) {
        errors.push({
          field: 'mapping.category',
          message: `Field "${mapping.category}" does not exist in cube "${cubeMetadata.name}".`,
          severity: 'error',
        });
      } else if (!dimensions.includes(mapping.category)) {
        warnings.push({
          field: 'mapping.category',
          message: `Field "${mapping.category}" is a measure, but pie charts typically use dimensions for categories.`,
          severity: 'warning',
        });
      }

      if (!mapping.value) {
        errors.push({
          field: 'mapping.value',
          message: 'Value field is required for pie charts.',
          severity: 'error',
        });
      } else if (!allFields.includes(mapping.value)) {
        errors.push({
          field: 'mapping.value',
          message: `Field "${mapping.value}" does not exist in cube "${cubeMetadata.name}".`,
          severity: 'error',
        });
      } else if (!measures.includes(mapping.value)) {
        warnings.push({
          field: 'mapping.value',
          message: `Field "${mapping.value}" is a dimension, but pie charts typically use measures for values.`,
          severity: 'warning',
        });
      }
    } else if (chartType === 'gauge') {
      // Gauge requires value
      if (!mapping.value) {
        errors.push({
          field: 'mapping.value',
          message: 'Value field is required for gauge charts.',
          severity: 'error',
        });
      } else if (!allFields.includes(mapping.value)) {
        errors.push({
          field: 'mapping.value',
          message: `Field "${mapping.value}" does not exist in cube "${cubeMetadata.name}".`,
          severity: 'error',
        });
      } else if (!measures.includes(mapping.value)) {
        warnings.push({
          field: 'mapping.value',
          message: `Field "${mapping.value}" is a dimension. Gauges typically use measures.`,
          severity: 'warning',
        });
      }
    } else {
      // Line, Bar, Scatter, Heatmap charts require xAxis and yAxis
      if (!mapping.xAxis) {
        errors.push({
          field: 'mapping.xAxis',
          message: `X-axis field is required for ${chartType} charts.`,
          severity: 'error',
        });
      } else if (!allFields.includes(mapping.xAxis)) {
        errors.push({
          field: 'mapping.xAxis',
          message: `Field "${mapping.xAxis}" does not exist in cube "${cubeMetadata.name}".`,
          severity: 'error',
        });
      } else if (!dimensions.includes(mapping.xAxis)) {
        warnings.push({
          field: 'mapping.xAxis',
          message: `Field "${mapping.xAxis}" is a measure. X-axis typically uses dimensions.`,
          severity: 'warning',
        });
      }

      if (!mapping.yAxis) {
        errors.push({
          field: 'mapping.yAxis',
          message: `Y-axis field is required for ${chartType} charts.`,
          severity: 'error',
        });
      } else {
        // Handle both single field and array of fields
        const yAxisFields = Array.isArray(mapping.yAxis)
          ? mapping.yAxis
          : [mapping.yAxis];

        for (const field of yAxisFields) {
          if (!allFields.includes(field)) {
            errors.push({
              field: 'mapping.yAxis',
              message: `Field "${field}" does not exist in cube "${cubeMetadata.name}".`,
              severity: 'error',
            });
          } else if (!measures.includes(field)) {
            warnings.push({
              field: 'mapping.yAxis',
              message: `Field "${field}" is a dimension. Y-axis typically uses measures.`,
              severity: 'warning',
            });
          }
        }
      }

      // Validate series field if present
      if (mapping.series) {
        if (!allFields.includes(mapping.series)) {
          errors.push({
            field: 'mapping.series',
            message: `Field "${mapping.series}" does not exist in cube "${cubeMetadata.name}".`,
            severity: 'error',
          });
        } else if (!dimensions.includes(mapping.series)) {
          warnings.push({
            field: 'mapping.series',
            message: `Field "${mapping.series}" is a measure. Series grouping typically uses dimensions.`,
            severity: 'warning',
          });
        }
      }
    }
  } else if (widget.type === 'metric') {
    // Metric widget validation
    if (!mapping.value) {
      errors.push({
        field: 'mapping.value',
        message: 'Value field is required for metric widgets.',
        severity: 'error',
      });
    } else if (!allFields.includes(mapping.value)) {
      errors.push({
        field: 'mapping.value',
        message: `Field "${mapping.value}" does not exist in cube "${cubeMetadata.name}".`,
        severity: 'error',
      });
    } else if (!measures.includes(mapping.value)) {
      warnings.push({
        field: 'mapping.value',
        message: `Field "${mapping.value}" is a dimension. Metrics typically use measures.`,
        severity: 'warning',
      });
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Get human-readable description of a validation error
 */
export function formatValidationMessage(
  error: ValidationError | ValidationWarning
): string {
  return `${error.field}: ${error.message}`;
}

/**
 * Check if widget configuration is complete enough for preview
 */
export function canPreviewWidget(widget: Widget): boolean {
  // Must have cube selected
  if (!widget.query?.cube) {
    return false;
  }

  const mapping = widget.visualization?.mapping;
  if (!mapping) {
    return false;
  }

  // Check based on widget type
  if (widget.type === 'chart') {
    const chartType = widget.visualization?.chartType;

    if (chartType === 'pie') {
      return Boolean(mapping.category && mapping.value);
    } else if (chartType === 'gauge') {
      return Boolean(mapping.value);
    } else {
      // Line, bar, scatter, heatmap
      return Boolean(mapping.xAxis && mapping.yAxis);
    }
  } else if (widget.type === 'metric') {
    return Boolean(mapping.value);
  } else if (widget.type === 'table') {
    // Table can preview with just a cube
    return true;
  }

  return false;
}
