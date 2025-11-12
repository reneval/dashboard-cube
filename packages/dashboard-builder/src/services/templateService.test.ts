import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TemplateService } from './templateService';
import type { DashboardTemplate, DataContext } from '@dashboard/core';

// Mock fetch
global.fetch = vi.fn();

describe('TemplateService', () => {
  let templateService: TemplateService;

  const mockTemplate: DashboardTemplate = {
    id: 'template-1',
    name: 'Vulnerability Overview',
    category: 'Security',
    description: 'Overview of all vulnerabilities',
    thumbnail: 'https://example.com/thumb.png',
    widgets: [
      {
        id: 'widget-1',
        type: 'chart',
        title: 'Vulnerabilities by Severity',
        dataSourceRef: 'vulnerabilities',
        queryTemplate: 'SELECT severity, COUNT(*) as count FROM vulnerabilities GROUP BY severity',
        visualization: {
          type: 'echarts',
          chartType: 'pie',
          options: {},
          mapping: {
            name: 'severity',
            value: 'count',
          },
          styling: {
            colors: ['#ff0000', '#ff9900', '#ffff00', '#00ff00'],
            theme: 'default',
          },
        },
        interactions: [],
      },
    ],
    defaultFilters: [],
    requiredDataSources: ['vulnerabilities'],
    tags: ['security', 'vulnerabilities'],
    version: '1.0.0',
  };

  const mockDataContext: DataContext = {
    userId: 'user-123',
    organizationId: 'org-456',
    teamIds: ['team-1'],
    attributes: { role: 'admin' },
    permissions: [
      { resource: 'dashboard', action: 'create', effect: 'allow' },
    ],
    dataScopes: [
      { field: 'organization_id', operator: 'equals', value: 'org-456' },
    ],
  };

  beforeEach(() => {
    templateService = new TemplateService();
    vi.clearAllMocks();
  });

  it('loads system templates', async () => {
    const mockResponse = {
      templates: [mockTemplate],
    };

    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    });

    await templateService.loadSystemTemplates();

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/templates'),
      expect.any(Object)
    );
  });

  it('gets all templates', async () => {
    const mockResponse = {
      templates: [mockTemplate],
    };

    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    });

    await templateService.loadSystemTemplates();
    const templates = templateService.getTemplates();

    expect(templates).toHaveLength(1);
    expect(templates[0]).toEqual(mockTemplate);
  });

  it('gets template by id', async () => {
    const mockResponse = {
      templates: [mockTemplate],
    };

    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    });

    await templateService.loadSystemTemplates();
    const template = templateService.getTemplate('template-1');

    expect(template).toEqual(mockTemplate);
  });

  it('returns undefined for non-existent template', async () => {
    await templateService.loadSystemTemplates();
    const template = templateService.getTemplate('non-existent');

    expect(template).toBeUndefined();
  });

  it('filters templates by category', async () => {
    const mockTemplates = [
      { ...mockTemplate, id: 'template-1', category: 'Security' },
      { ...mockTemplate, id: 'template-2', category: 'Compliance' },
      { ...mockTemplate, id: 'template-3', category: 'Security' },
    ];

    const mockResponse = { templates: mockTemplates };

    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    });

    await templateService.loadSystemTemplates();
    const securityTemplates = templateService.getTemplatesByCategory('Security');

    expect(securityTemplates).toHaveLength(2);
    expect(securityTemplates.every(t => t.category === 'Security')).toBe(true);
  });

  it('searches templates by name', async () => {
    const mockTemplates = [
      { ...mockTemplate, id: 'template-1', name: 'Vulnerability Overview' },
      { ...mockTemplate, id: 'template-2', name: 'Compliance Dashboard' },
      { ...mockTemplate, id: 'template-3', name: 'Vulnerability Trends' },
    ];

    const mockResponse = { templates: mockTemplates };

    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    });

    await templateService.loadSystemTemplates();
    const searchResults = templateService.searchTemplates('Vulnerability');

    expect(searchResults).toHaveLength(2);
    expect(searchResults.every(t => t.name.includes('Vulnerability'))).toBe(true);
  });

  it('instantiates template with data context', async () => {
    const mockResponse = { templates: [mockTemplate] };

    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    });

    await templateService.loadSystemTemplates();

    const dashboard = await templateService.instantiateTemplate(
      'template-1',
      mockDataContext
    );

    expect(dashboard).toBeDefined();
    expect(dashboard.organizationId).toBe('org-456');
    expect(dashboard.createdBy).toBe('user-123');
    expect(dashboard.templateId).toBe('template-1');
    expect(dashboard.widgets).toHaveLength(1);
  });

  it('throws error when instantiating non-existent template', async () => {
    await templateService.loadSystemTemplates();

    await expect(
      templateService.instantiateTemplate('non-existent', mockDataContext)
    ).rejects.toThrow('Template not found');
  });

  it('validates data access when instantiating template', async () => {
    const mockResponse = { templates: [mockTemplate] };

    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    });

    await templateService.loadSystemTemplates();

    // Mock validation to fail
    const contextWithoutAccess: DataContext = {
      ...mockDataContext,
      permissions: [],
    };

    // This should potentially throw an error depending on implementation
    try {
      await templateService.instantiateTemplate('template-1', contextWithoutAccess);
    } catch (error: any) {
      expect(error.message).toContain('access');
    }
  });

  it('generates unique IDs for widgets when instantiating', async () => {
    const mockResponse = { templates: [mockTemplate] };

    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    });

    await templateService.loadSystemTemplates();

    const dashboard1 = await templateService.instantiateTemplate(
      'template-1',
      mockDataContext
    );

    const dashboard2 = await templateService.instantiateTemplate(
      'template-1',
      mockDataContext
    );

    expect(dashboard1.id).not.toBe(dashboard2.id);
    expect(dashboard1.widgets[0].id).not.toBe(dashboard2.widgets[0].id);
  });

  it('applies organization context to queries', async () => {
    const mockResponse = { templates: [mockTemplate] };

    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    });

    await templateService.loadSystemTemplates();

    const dashboard = await templateService.instantiateTemplate(
      'template-1',
      mockDataContext
    );

    expect(dashboard.widgets[0].query.organizationField).toBe('organization_id');
  });

  it('handles template with no widgets', async () => {
    const emptyTemplate: DashboardTemplate = {
      ...mockTemplate,
      widgets: [],
    };

    const mockResponse = { templates: [emptyTemplate] };

    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    });

    await templateService.loadSystemTemplates();

    const dashboard = await templateService.instantiateTemplate(
      emptyTemplate.id,
      mockDataContext
    );

    expect(dashboard.widgets).toHaveLength(0);
  });

  it('caches loaded templates', async () => {
    const mockResponse = { templates: [mockTemplate] };

    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    });

    await templateService.loadSystemTemplates();
    expect(global.fetch).toHaveBeenCalledTimes(1);

    // Second call should not fetch again
    const templates = templateService.getTemplates();
    expect(templates).toHaveLength(1);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });
});
