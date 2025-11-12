/**
 * Widget Metadata System
 *
 * Metadata for auto-generating configuration UIs
 */

import type { ChartType, WidgetType } from '../types/widgets';

// ============================================================================
// UI Field Types
// ============================================================================

/**
 * Field control types
 */
export type FieldControlType =
  | 'text'
  | 'number'
  | 'boolean'
  | 'select'
  | 'multiselect'
  | 'color'
  | 'slider'
  | 'field-picker'      // Schema-aware field picker
  | 'multi-field-picker' // Multiple field picker
  | 'code-editor';      // SQL, JSON, CSS editor

/**
 * Field source type (for field pickers)
 */
export type FieldSourceType = 'dimension' | 'metric' | 'time' | 'any';

/**
 * Field metadata for UI generation
 */
export interface FieldMetadata {
  /** Field key (path in config object, e.g., 'options.smooth') */
  key: string;

  /** Display label */
  label: string;

  /** Control type */
  control: FieldControlType;

  /** Field description/help text */
  description?: string;

  /** Default value */
  defaultValue?: any;

  /** Is field required */
  required?: boolean;

  /** Field source type (for field pickers) */
  fieldSource?: FieldSourceType | FieldSourceType[];

  /** Options for select/multiselect */
  options?: Array<{ label: string; value: any; description?: string }>;

  /** Validation rules */
  validation?: {
    min?: number;
    max?: number;
    pattern?: RegExp;
    custom?: (value: any) => boolean | string;
  };

  /** Conditional visibility */
  visible?: (config: any) => boolean;

  /** Conditional enable/disable */
  enabled?: (config: any) => boolean;

  /** Placeholder text */
  placeholder?: string;

  /** Code editor language (for code-editor control) */
  language?: 'sql' | 'json' | 'css' | 'javascript';
}

/**
 * Section metadata (groups of fields)
 */
export interface SectionMetadata {
  id: string;
  label: string;
  description?: string;
  fields: FieldMetadata[];
  collapsible?: boolean;
  defaultExpanded?: boolean;
}

/**
 * Widget configuration metadata
 */
export interface WidgetConfigMetadata {
  /** Widget or chart type */
  id: string;

  /** Widget type */
  widgetType: WidgetType;

  /** Chart type (for chart widgets) */
  chartType?: ChartType;

  /** Display name */
  name: string;

  /** Description */
  description?: string;

  /** Configuration sections */
  sections: SectionMetadata[];

  /** Preview component (optional) */
  preview?: React.ComponentType<{ config: any }>;
}

// ============================================================================
// Widget Metadata Registry
// ============================================================================

/**
 * Widget Metadata Registry
 *
 * Stores metadata for auto-generating configuration UIs
 *
 * @example
 * ```typescript
 * // Register metadata
 * widgetMetadataRegistry.register({
 *   id: 'line-chart',
 *   widgetType: 'chart',
 *   chartType: 'line',
 *   name: 'Line Chart',
 *   sections: [
 *     {
 *       id: 'mapping',
 *       label: 'Data Mapping',
 *       fields: [
 *         {
 *           key: 'mapping.xAxis',
 *           label: 'X Axis',
 *           control: 'field-picker',
 *           fieldSource: ['dimension', 'time'],
 *           required: true
 *         }
 *       ]
 *     }
 *   ]
 * });
 *
 * // Get metadata
 * const metadata = widgetMetadataRegistry.get('line-chart');
 * ```
 */
export class WidgetMetadataRegistry {
  private metadata = new Map<string, WidgetConfigMetadata>();

  /**
   * Register widget configuration metadata
   */
  register(metadata: WidgetConfigMetadata): void {
    if (this.metadata.has(metadata.id)) {
      console.warn(
        `[WidgetMetadataRegistry] Metadata for "${metadata.id}" already registered. Overwriting.`
      );
    }

    this.metadata.set(metadata.id, metadata);
  }

  /**
   * Unregister metadata
   */
  unregister(id: string): boolean {
    return this.metadata.delete(id);
  }

  /**
   * Get metadata by ID
   */
  get(id: string): WidgetConfigMetadata | null {
    return this.metadata.get(id) || null;
  }

  /**
   * Get metadata for widget type
   */
  getByWidgetType(widgetType: WidgetType): WidgetConfigMetadata[] {
    return Array.from(this.metadata.values()).filter(
      (m) => m.widgetType === widgetType
    );
  }

  /**
   * Get metadata for chart type
   */
  getByChartType(chartType: ChartType): WidgetConfigMetadata | null {
    for (const metadata of this.metadata.values()) {
      if (metadata.chartType === chartType) {
        return metadata;
      }
    }
    return null;
  }

  /**
   * Get all metadata
   */
  getAll(): WidgetConfigMetadata[] {
    return Array.from(this.metadata.values());
  }

  /**
   * Clear all metadata
   */
  clear(): void {
    this.metadata.clear();
  }
}

/**
 * Singleton instance
 */
export const widgetMetadataRegistry = new WidgetMetadataRegistry();
