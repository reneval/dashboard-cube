import type {
  VisualizationConfig,
  SecureQuery,
  WidgetFilter,
  WidgetInteraction,
} from '@dashboard/core';

/**
 * Widget Template - Reusable widget configuration
 *
 * Templates allow users to save configured widgets and reuse them.
 * Templates can be private (user-only) or shared organization-wide.
 */

export type TemplateScope = 'system' | 'organization' | 'user';

export type TemplateCategory = 'chart' | 'table' | 'metric' | 'filter' | 'custom';

export interface WidgetTemplate {
  // Template identity
  id: string;
  name: string;
  description: string;
  category: TemplateCategory;
  icon: string;
  thumbnail?: string;
  tags: string[];

  // Ownership & visibility
  createdBy?: string; // User ID
  organizationId?: string; // For org-wide templates
  scope: TemplateScope; // 'system' | 'organization' | 'user'

  // Widget configuration (what gets instantiated)
  config: WidgetTemplateConfig;

  // Metadata
  version: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Widget configuration stored in template
 * Excludes instance-specific data (id, actual data source connection)
 */
export interface WidgetTemplateConfig {
  // Widget type
  type: 'chart' | 'table' | 'metric' | 'filter';

  // Basic settings
  title: string;
  refreshInterval?: number;

  // Visualization configuration
  visualization: VisualizationConfig;

  // Query configuration (structure only, no actual connection)
  query: Partial<SecureQuery>;

  // Filters
  filters: WidgetFilter[];

  // Interactions
  interactions: WidgetInteraction[];

  // Data source type (connection details assigned on instantiation)
  dataSourceType: 'clickhouse' | 'postgres' | 'api';
}

/**
 * Request body for creating a new template
 */
export interface CreateWidgetTemplateRequest {
  name: string;
  description: string;
  category: TemplateCategory;
  icon: string;
  tags: string[];
  scope: TemplateScope; // 'user' or 'organization'
  config: WidgetTemplateConfig;
}

/**
 * Request body for updating an existing template
 */
export interface UpdateWidgetTemplateRequest {
  name?: string;
  description?: string;
  category?: TemplateCategory;
  icon?: string;
  tags?: string[];
  scope?: TemplateScope;
  config?: Partial<WidgetTemplateConfig>;
}

/**
 * Query parameters for fetching templates
 */
export interface FetchTemplatesQuery {
  scope?: TemplateScope | 'all';
  category?: TemplateCategory;
  search?: string;
  tags?: string[];
}
