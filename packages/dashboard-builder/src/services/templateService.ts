import type { Dashboard, DashboardTemplate, DataContext, Widget, User } from '@dashboard/core';
import { generateId } from '@dashboard/core';

export class TemplateService {
  private templates: Map<string, DashboardTemplate> = new Map();
  private apiBaseUrl: string;

  constructor(apiBaseUrl: string = '/api') {
    this.apiBaseUrl = apiBaseUrl;
  }

  /**
   * Load system templates from the API
   */
  async loadSystemTemplates(): Promise<void> {
    try {
      const response = await fetch(`${this.apiBaseUrl}/templates?type=system`);
      if (!response.ok) {
        throw new Error('Failed to load system templates');
      }

      const templates: DashboardTemplate[] = await response.json();
      templates.forEach((t) => this.templates.set(t.id, t));

      console.log(`✓ Loaded ${templates.length} system templates`);
    } catch (error) {
      console.error('Failed to load system templates:', error);
      // Load default templates as fallback
      this.loadDefaultTemplates();
    }
  }

  /**
   * Load default templates (fallback when API is unavailable)
   */
  private loadDefaultTemplates(): void {
    // This would contain hardcoded default templates
    console.log('Using default templates');
  }

  /**
   * Get all available templates
   */
  getTemplates(): DashboardTemplate[] {
    return Array.from(this.templates.values());
  }

  /**
   * Get template by ID
   */
  getTemplate(templateId: string): DashboardTemplate | null {
    return this.templates.get(templateId) || null;
  }

  /**
   * Instantiate a template into a dashboard
   */
  async instantiateTemplate(
    templateId: string,
    context: DataContext,
    customName?: string
  ): Promise<Dashboard> {
    const template = this.templates.get(templateId);
    if (!template) {
      throw new Error(`Template not found: ${templateId}`);
    }

    // Check if user has access to required data sources
    const hasAccess = await this.validateDataAccess(template, context);
    if (!hasAccess) {
      throw new Error('Insufficient data access for this template');
    }

    // Create dashboard instance
    const dashboard: Dashboard = {
      id: generateId(),
      name: customName || `${template.name} - ${new Date().toLocaleDateString()}`,
      description: template.description,
      organizationId: context.organizationId,
      createdBy: context.userId,
      createdAt: new Date(),
      updatedAt: new Date(),
      templateId: template.id,
      widgets: await this.instantiateWidgets(template, context),
      layout: this.generateLayout(template),
      globalFilters: this.adaptFilters(template.defaultFilters, context),
      shareSettings: {
        isPublic: false,
        sharedWith: [],
        allowExport: false,
        allowClone: false,
      },
      embedSettings: {
        enabled: false,
        allowedOrigins: [],
        hideControls: false,
        autoRefresh: false,
      },
      metadata: {
        source: 'template',
        templateVersion: template.version,
        tags: template.tags,
      },
    };

    return dashboard;
  }

  /**
   * Validate that user has access to required data sources
   */
  private async validateDataAccess(
    template: DashboardTemplate,
    context: DataContext
  ): Promise<boolean> {
    // Check if user has permissions to access required data sources
    const requiredSources = template.requiredDataSources || [];

    for (const source of requiredSources) {
      // In production, this would check against actual ABAC policies
      const hasPermission = context.permissions.some(
        (p) => p.resource === source && p.actions.includes('read')
      );

      if (!hasPermission) {
        console.warn(`Missing permission for data source: ${source}`);
        return false;
      }
    }

    return true;
  }

  /**
   * Instantiate template widgets with user's context
   */
  private async instantiateWidgets(
    template: DashboardTemplate,
    context: DataContext
  ): Promise<Widget[]> {
    return Promise.all(
      template.widgets.map(async (templateWidget) => {
        const widget: Widget = {
          id: generateId(),
          type: templateWidget.type,
          title: templateWidget.title,
          dataSource: {
            id: templateWidget.dataSourceRef,
            name: templateWidget.dataSourceRef,
            type: 'clickhouse',
            connection: {},
          },
          query: {
            baseQuery: templateWidget.queryTemplate,
            requiredAttributes: [],
            organizationField: 'organization_id',
            teamFields: ['team_id'],
            parameters: [],
          },
          visualization: templateWidget.visualization,
          filters: [],
          interactions: templateWidget.interactions || [],
        };

        return widget;
      })
    );
  }

  /**
   * Generate layout configuration from template
   */
  private generateLayout(template: DashboardTemplate): any[] {
    return template.widgets.map((widget, index) => {
      const defaultPos = widget.defaultPosition || {
        x: (index % 2) * 6,
        y: Math.floor(index / 2) * 4,
        w: 6,
        h: 4,
      };

      return {
        i: generateId(), // Will be replaced with actual widget ID
        ...defaultPos,
      };
    });
  }

  /**
   * Adapt template filters to user context
   */
  private adaptFilters(templateFilters: any[], context: DataContext): any[] {
    return templateFilters.map((filter) => ({
      ...filter,
      id: generateId(),
      // Apply any context-specific modifications
    }));
  }

  /**
   * Save a custom template
   */
  async saveCustomTemplate(
    dashboard: Dashboard,
    templateData: Partial<DashboardTemplate>
  ): Promise<DashboardTemplate> {
    const template: DashboardTemplate = {
      id: generateId(),
      name: templateData.name || dashboard.name,
      category: templateData.category || 'custom',
      description: templateData.description || dashboard.description || '',
      thumbnail: templateData.thumbnail,
      widgets: dashboard.widgets.map((w) => ({
        id: w.id,
        type: w.type,
        title: w.title,
        dataSourceRef: w.dataSource.id,
        queryTemplate: w.query.baseQuery,
        visualization: w.visualization,
        interactions: w.interactions,
        defaultPosition: dashboard.layout.find((l) => l.i === w.id),
      })),
      defaultFilters: dashboard.globalFilters,
      requiredDataSources: Array.from(
        new Set(dashboard.widgets.map((w) => w.dataSource.id))
      ),
      tags: templateData.tags || [],
      version: '1.0.0',
    };

    // Save to API
    try {
      const response = await fetch(`${this.apiBaseUrl}/templates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(template),
      });

      if (!response.ok) {
        throw new Error('Failed to save template');
      }

      const savedTemplate = await response.json();
      this.templates.set(savedTemplate.id, savedTemplate);

      return savedTemplate;
    } catch (error) {
      console.error('Failed to save custom template:', error);
      throw error;
    }
  }
}

// Singleton instance
export const templateService = new TemplateService();

/**
 * Helper function to instantiate a template with a User object
 * Creates a dashboard directly from a template without requiring it to be in the service's Map
 */
export async function instantiateTemplate(
  template: DashboardTemplate,
  user: User
): Promise<Dashboard> {
  // Convert User to DataContext
  const dataContext: DataContext = {
    userId: user.id,
    organizationId: user.organizationId,
    teamIds: user.teamIds || [],
    attributes: user.attributes || {},
    permissions: user.roles?.map((role: string) => ({
      resource: '*',
      actions: ['read', 'create', 'update', 'delete', 'share'],
      conditions: [],
    })) || [
      {
        resource: '*',
        actions: ['read', 'create', 'update', 'delete', 'share'],
        conditions: [],
      },
    ],
    dataScopes: [
      {
        scope: 'organization',
        value: user.organizationId,
      },
    ],
  };

  // Create dashboard directly from template
  const dashboard: Dashboard = {
    id: generateId(),
    name: template.name,
    description: template.description,
    organizationId: dataContext.organizationId,
    createdBy: dataContext.userId,
    createdAt: new Date(),
    updatedAt: new Date(),
    templateId: template.id,
    widgets: template.widgets.map((templateWidget) => ({
      id: generateId(),
      type: templateWidget.type,
      title: templateWidget.title,
      dataSource: {
        id: templateWidget.dataSourceRef,
        name: templateWidget.dataSourceRef,
        type: 'clickhouse',
        connection: {},
      },
      query: {
        baseQuery: templateWidget.queryTemplate,
        requiredAttributes: [],
        organizationField: 'organization_id',
        teamFields: ['team_id'],
        parameters: [],
      },
      visualization: templateWidget.visualization,
      filters: [],
      interactions: templateWidget.interactions || [],
    })),
    layout: template.widgets.map((widget, index) => {
      const defaultPos = widget.defaultPosition || {
        x: (index % 2) * 6,
        y: Math.floor(index / 2) * 4,
        w: 6,
        h: 4,
      };

      return {
        i: generateId(),
        ...defaultPos,
      };
    }),
    globalFilters: (template.defaultFilters || []).map((filter: any) => ({
      ...filter,
      id: generateId(),
    })),
    shareSettings: {
      isPublic: false,
      sharedWith: [],
      allowExport: false,
      allowClone: false,
    },
    embedSettings: {
      enabled: false,
      allowedOrigins: [],
      hideControls: false,
      autoRefresh: false,
    },
    metadata: {
      source: 'template',
      templateVersion: template.version,
      tags: template.tags,
    },
  };

  return dashboard;
}
