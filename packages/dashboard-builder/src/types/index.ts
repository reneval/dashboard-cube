/**
 * Modern Dashboard Builder Type System
 *
 * Central export for all type definitions
 */

// Widget types with discriminated unions
export * from './widgets';

// Data layer types
export * from './data';

// Interaction system types
export * from './interactions';

// Re-export commonly used types from @dashboard/core
export type {
  DataContext,
  Filter,
  FilterOperator,
  QueryResult,
  Column,
  DataSource,
  SecureQuery,
  WidgetFilter,
  WidgetInteraction,
  VisualizationStyle,
} from '@dashboard/core';
