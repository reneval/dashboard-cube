import { z } from 'zod';
import { FilterOperator } from '@dashboard/core';

// Basic validation schemas
export const dataSourceSchema = z.object({
  id: z.string().min(1, 'Data source ID is required'),
  name: z.string().min(1, 'Data source name is required'),
  type: z.enum(['clickhouse', 'postgres', 'api']),
  connection: z.object({
    host: z.string().optional(),
    port: z.number().optional(),
    database: z.string().optional(),
    table: z.string().optional(),
    endpoint: z.string().url().optional(),
  }),
});

export const queryParameterSchema = z.object({
  name: z.string().min(1, 'Parameter name is required'),
  type: z.enum(['string', 'number', 'date', 'boolean', 'array']),
  value: z.any(),
  required: z.boolean(),
  defaultValue: z.any().optional(),
});

export const aggregationSchema = z.object({
  field: z.string().min(1, 'Field is required'),
  function: z.enum(['sum', 'avg', 'count', 'min', 'max', 'distinct']),
  alias: z.string().optional(),
});

export const timeRangeSchema = z.object({
  start: z.union([z.date(), z.string()]),
  end: z.union([z.date(), z.string()]),
  granularity: z.enum(['hour', 'day', 'week', 'month', 'year']).optional(),
});

export const secureQuerySchema = z.object({
  baseQuery: z.string().min(1, 'Query is required'),
  cube: z.string().optional(),
  requiredAttributes: z.array(z.string()).default([]),
  organizationField: z.string().min(1, 'Organization field is required'),
  teamFields: z.array(z.string()).optional(),
  parameters: z.array(queryParameterSchema).default([]),
  aggregations: z.array(aggregationSchema).optional(),
  timeRange: timeRangeSchema.optional(),
});

// Data mapping schemas
export const dataMappingSchema = z.object({
  xAxis: z.string().optional(),
  yAxis: z.union([z.string(), z.array(z.string())]).optional(),
  series: z.string().optional(),
  value: z.string().optional(),
  category: z.string().optional(),
  size: z.string().optional(),
  label: z.string().optional(),
  dimensions: z.array(z.string()).optional(),
  metrics: z.array(z.string()).optional(),
});

// Visualization schemas
export const visualizationStyleSchema = z.object({
  colors: z.array(z.string()).optional(),
  fontSize: z.number().min(8).max(72).optional(),
  fontFamily: z.string().optional(),
  backgroundColor: z.string().optional(),
  borderRadius: z.number().min(0).max(100).optional(),
  customCSS: z.string().optional(),
});

export const chartTypeSchema = z.enum(['line', 'bar', 'pie', 'scatter', 'heatmap', 'gauge', 'd3bar', 'bubble', 'sunburst']);

export const visualizationConfigSchema = z.object({
  type: z.string().min(1, 'Visualization type is required'),
  chartType: chartTypeSchema.optional(),
  options: z.record(z.any()).default({}),
  mapping: dataMappingSchema,
  styling: visualizationStyleSchema,
});

// Filter schemas
export const filterOperatorSchema = z.nativeEnum(FilterOperator);

export const widgetFilterSchema = z.object({
  id: z.string(),
  field: z.string().min(1, 'Field is required'),
  operator: filterOperatorSchema,
  value: z.any(),
  dataType: z.enum(['string', 'number', 'date', 'boolean']),
  source: z.enum(['user', 'global', 'widget']),
  isLocked: z.boolean().optional(),
});

// Interaction schemas
export const widgetInteractionSchema = z.object({
  type: z.enum(['click', 'hover', 'select']),
  action: z.enum(['filter', 'navigate', 'highlight', 'drill-down']),
  target: z.string().optional(),
  parameters: z.record(z.any()).optional(),
});

// Main widget schema
export const widgetConfigSchema = z.object({
  id: z.string().min(1, 'Widget ID is required'),
  type: z.enum(['chart', 'table', 'metric', 'filter'], {
    errorMap: () => ({ message: 'Invalid widget type' }),
  }),
  title: z.string().min(1, 'Title is required').max(100, 'Title must be less than 100 characters'),
  dataSource: dataSourceSchema,
  query: secureQuerySchema,
  visualization: visualizationConfigSchema,
  filters: z.array(widgetFilterSchema).default([]),
  refreshInterval: z.number().min(0).max(3600).optional(),
  interactions: z.array(widgetInteractionSchema).default([]),
});

// Section-specific schemas for progressive validation
export const basicSectionSchema = widgetConfigSchema.pick({
  title: true,
  type: true,
  refreshInterval: true,
});

export const dataSourceSectionSchema = widgetConfigSchema.pick({
  dataSource: true,
  query: true,
});

export const visualizationSectionSchema = widgetConfigSchema.pick({
  visualization: true,
});

export const filtersSectionSchema = widgetConfigSchema.pick({
  filters: true,
});

export const interactionsSectionSchema = widgetConfigSchema.pick({
  interactions: true,
});

export const stylingSectionSchema = z.object({
  styling: visualizationStyleSchema,
});

export const advancedSectionSchema = z.object({
  requiredAttributes: z.array(z.string()),
  organizationField: z.string(),
  teamFields: z.array(z.string()).optional(),
});

// Type exports for TypeScript
export type WidgetConfigFormData = z.infer<typeof widgetConfigSchema>;
export type BasicSectionData = z.infer<typeof basicSectionSchema>;
export type DataSourceSectionData = z.infer<typeof dataSourceSectionSchema>;
export type VisualizationSectionData = z.infer<typeof visualizationSectionSchema>;
export type FiltersSectionData = z.infer<typeof filtersSectionSchema>;
export type InteractionsSectionData = z.infer<typeof interactionsSectionSchema>;
export type StylingSectionData = z.infer<typeof stylingSectionSchema>;
export type AdvancedSectionData = z.infer<typeof advancedSectionSchema>;
