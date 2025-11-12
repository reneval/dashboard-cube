import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useDashboardStore } from './dashboardStore';
import type { Widget, Dashboard } from '@dashboard/core';

describe('dashboardStore', () => {
  beforeEach(() => {
    // Reset store state before each test
    const { result } = renderHook(() => useDashboardStore());
    act(() => {
      result.current.reset();
    });
  });

  it('initializes with default state', () => {
    const { result } = renderHook(() => useDashboardStore());

    expect(result.current.dashboard).toBeNull();
    expect(result.current.widgets).toEqual([]);
    expect(result.current.layout).toEqual([]);
    expect(result.current.isDirty).toBe(false);
  });

  it('sets dashboard', () => {
    const { result } = renderHook(() => useDashboardStore());

    const mockDashboard: Dashboard = {
      id: 'dashboard-1',
      name: 'Test Dashboard',
      description: 'A test dashboard',
      organizationId: 'org-123',
      createdBy: 'user-123',
      createdAt: new Date(),
      updatedAt: new Date(),
      widgets: [],
      layout: [],
      globalFilters: [],
      shareSettings: {
        isPublic: false,
        allowedUsers: [],
        allowedTeams: [],
      },
      embedSettings: {
        enabled: false,
        allowedDomains: [],
      },
      metadata: {},
    };

    act(() => {
      result.current.setDashboard(mockDashboard);
    });

    expect(result.current.dashboard).toEqual(mockDashboard);
    expect(result.current.isDirty).toBe(false);
  });

  it('adds widget', () => {
    const { result } = renderHook(() => useDashboardStore());

    const mockWidget: Widget = {
      id: 'widget-1',
      type: 'chart',
      title: 'Test Chart',
      dataSource: {
        type: 'cube',
        connectionId: 'conn-1',
        query: 'SELECT * FROM vulnerabilities',
      },
      query: {
        baseQuery: 'SELECT * FROM vulnerabilities',
        requiredAttributes: [],
        organizationField: 'organization_id',
        parameters: [],
      },
      visualization: {
        type: 'echarts',
        chartType: 'line',
        options: {},
        mapping: {
          xAxis: 'date',
          yAxis: 'count',
        },
        styling: {
          colors: [],
          theme: 'default',
        },
      },
      filters: [],
      interactions: [],
    };

    act(() => {
      result.current.addWidget(mockWidget);
    });

    expect(result.current.widgets).toHaveLength(1);
    expect(result.current.widgets[0]).toEqual(mockWidget);
    expect(result.current.isDirty).toBe(true);
  });

  it('removes widget', () => {
    const { result } = renderHook(() => useDashboardStore());

    const mockWidget: Widget = {
      id: 'widget-1',
      type: 'chart',
      title: 'Test Chart',
      dataSource: {
        type: 'cube',
        connectionId: 'conn-1',
        query: 'SELECT * FROM vulnerabilities',
      },
      query: {
        baseQuery: 'SELECT * FROM vulnerabilities',
        requiredAttributes: [],
        organizationField: 'organization_id',
        parameters: [],
      },
      visualization: {
        type: 'echarts',
        options: {},
        mapping: {
          xAxis: 'date',
          yAxis: 'count',
        },
        styling: {
          colors: [],
          theme: 'default',
        },
      },
      filters: [],
      interactions: [],
    };

    act(() => {
      result.current.addWidget(mockWidget);
    });

    expect(result.current.widgets).toHaveLength(1);

    act(() => {
      result.current.removeWidget('widget-1');
    });

    expect(result.current.widgets).toHaveLength(0);
    expect(result.current.isDirty).toBe(true);
  });

  it('updates widget', () => {
    const { result } = renderHook(() => useDashboardStore());

    const mockWidget: Widget = {
      id: 'widget-1',
      type: 'chart',
      title: 'Original Title',
      dataSource: {
        type: 'cube',
        connectionId: 'conn-1',
        query: 'SELECT * FROM vulnerabilities',
      },
      query: {
        baseQuery: 'SELECT * FROM vulnerabilities',
        requiredAttributes: [],
        organizationField: 'organization_id',
        parameters: [],
      },
      visualization: {
        type: 'echarts',
        options: {},
        mapping: {
          xAxis: 'date',
          yAxis: 'count',
        },
        styling: {
          colors: [],
          theme: 'default',
        },
      },
      filters: [],
      interactions: [],
    };

    act(() => {
      result.current.addWidget(mockWidget);
    });

    act(() => {
      result.current.updateWidget('widget-1', { title: 'Updated Title' });
    });

    expect(result.current.widgets[0].title).toBe('Updated Title');
    expect(result.current.isDirty).toBe(true);
  });

  it('updates layout', () => {
    const { result } = renderHook(() => useDashboardStore());

    const mockLayout = [
      { i: 'widget-1', x: 0, y: 0, w: 4, h: 4 },
      { i: 'widget-2', x: 4, y: 0, w: 4, h: 4 },
    ];

    act(() => {
      result.current.updateLayout(mockLayout);
    });

    expect(result.current.layout).toEqual(mockLayout);
    expect(result.current.isDirty).toBe(true);
  });

  it('sets global filters', () => {
    const { result } = renderHook(() => useDashboardStore());

    const mockFilters = [
      {
        id: 'filter-1',
        field: 'severity',
        operator: 'equals' as const,
        value: 'Critical',
        dataType: 'string' as const,
      },
    ];

    act(() => {
      result.current.setGlobalFilters(mockFilters);
    });

    expect(result.current.globalFilters).toEqual(mockFilters);
    expect(result.current.isDirty).toBe(true);
  });

  it('marks as saved', () => {
    const { result } = renderHook(() => useDashboardStore());

    const mockWidget: Widget = {
      id: 'widget-1',
      type: 'chart',
      title: 'Test Chart',
      dataSource: {
        type: 'cube',
        connectionId: 'conn-1',
        query: 'SELECT * FROM vulnerabilities',
      },
      query: {
        baseQuery: 'SELECT * FROM vulnerabilities',
        requiredAttributes: [],
        organizationField: 'organization_id',
        parameters: [],
      },
      visualization: {
        type: 'echarts',
        options: {},
        mapping: {
          xAxis: 'date',
          yAxis: 'count',
        },
        styling: {
          colors: [],
          theme: 'default',
        },
      },
      filters: [],
      interactions: [],
    };

    act(() => {
      result.current.addWidget(mockWidget);
    });

    expect(result.current.isDirty).toBe(true);

    act(() => {
      result.current.markSaved();
    });

    expect(result.current.isDirty).toBe(false);
  });

  it('resets store', () => {
    const { result } = renderHook(() => useDashboardStore());

    const mockWidget: Widget = {
      id: 'widget-1',
      type: 'chart',
      title: 'Test Chart',
      dataSource: {
        type: 'cube',
        connectionId: 'conn-1',
        query: 'SELECT * FROM vulnerabilities',
      },
      query: {
        baseQuery: 'SELECT * FROM vulnerabilities',
        requiredAttributes: [],
        organizationField: 'organization_id',
        parameters: [],
      },
      visualization: {
        type: 'echarts',
        options: {},
        mapping: {
          xAxis: 'date',
          yAxis: 'count',
        },
        styling: {
          colors: [],
          theme: 'default',
        },
      },
      filters: [],
      interactions: [],
    };

    act(() => {
      result.current.addWidget(mockWidget);
    });

    expect(result.current.widgets).toHaveLength(1);

    act(() => {
      result.current.reset();
    });

    expect(result.current.dashboard).toBeNull();
    expect(result.current.widgets).toEqual([]);
    expect(result.current.layout).toEqual([]);
    expect(result.current.isDirty).toBe(false);
  });

  it('toggles editing mode', () => {
    const { result } = renderHook(() => useDashboardStore());

    expect(result.current.isEditing).toBe(false);

    act(() => {
      result.current.setEditing(true);
    });

    expect(result.current.isEditing).toBe(true);

    act(() => {
      result.current.setEditing(false);
    });

    expect(result.current.isEditing).toBe(false);
  });
});
