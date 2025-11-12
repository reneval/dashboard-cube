import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import type { Dashboard, Widget, LayoutConfig, Filter } from '@dashboard/core';
import { generateId } from '@dashboard/core';
import {
  fetchDashboards,
  fetchDashboardById,
  createDashboard as apiCreateDashboard,
  updateDashboard as apiUpdateDashboard,
  deleteDashboard as apiDeleteDashboard,
  cloneDashboard as apiCloneDashboard,
  type ListDashboardsOptions,
  type ListDashboardsResult,
} from '../services/dashboardService';

interface DashboardState {
  // Current dashboard
  currentDashboard: Dashboard | null;

  // Widgets
  widgets: Widget[];

  // Layout
  layout: LayoutConfig[];

  // Global filters
  globalFilters: Filter[];

  // Dashboard list
  dashboards: Dashboard[];
  dashboardsTotal: number;

  // UI state
  isEditing: boolean;
  selectedWidgetId: string | null;
  isDirty: boolean;
  isLoading: boolean;
  isSaving: boolean;
  isDragging: boolean;

  // Actions - Dashboard management
  loadDashboard: (id: string) => Promise<void>;
  createNewDashboard: (name: string, description?: string) => Promise<Dashboard>;
  listDashboards: (options?: ListDashboardsOptions) => Promise<void>;
  deleteDashboardById: (id: string) => Promise<void>;
  cloneDashboardById: (id: string) => Promise<Dashboard>;
  saveDashboard: () => Promise<void>;

  // Actions - Current dashboard
  setCurrentDashboard: (dashboard: Dashboard) => void;
  addWidget: (widget: Omit<Widget, 'id'>, layoutConfig?: Partial<LayoutConfig>) => void;
  updateWidget: (id: string, updates: Partial<Widget>) => void;
  removeWidget: (id: string) => void;
  updateLayout: (layout: LayoutConfig[]) => void;
  addGlobalFilter: (filter: Filter) => void;
  updateGlobalFilter: (id: string, updates: Partial<Filter>) => void;
  removeGlobalFilter: (id: string) => void;
  setIsEditing: (isEditing: boolean) => void;
  setSelectedWidget: (id: string | null) => void;
  setIsDragging: (isDragging: boolean) => void;
  reset: () => void;
}

export const useDashboardStore = create<DashboardState>()(
  devtools(
    persist(
      (set, get) => ({
        // Initial state
        currentDashboard: null,
        widgets: [],
        layout: [],
        globalFilters: [],
        dashboards: [],
        dashboardsTotal: 0,
        isEditing: false,
        selectedWidgetId: null,
        isDirty: false,
        isLoading: false,
        isSaving: false,
        isDragging: false,

        // Set current dashboard
        setCurrentDashboard: (dashboard) =>
          set({
            currentDashboard: dashboard,
            widgets: dashboard.widgets,
            layout: dashboard.layout,
            globalFilters: dashboard.globalFilters,
            isDirty: false,
          }),

        // Add widget
        addWidget: (widgetData, layoutConfig) => {
          const widget: Widget = {
            ...widgetData,
            id: generateId(),
          };

          const newLayout: LayoutConfig = {
            i: widget.id,
            x: layoutConfig?.x ?? 0,
            y: layoutConfig?.y ?? Infinity, // Will be placed at the bottom if not specified
            w: layoutConfig?.w ?? 6,
            h: layoutConfig?.h ?? 4,
            ...layoutConfig, // Spread any other layout properties (minW, maxW, etc.)
          };

          set((state) => ({
            widgets: [...state.widgets, widget],
            layout: [...state.layout, newLayout],
            isDirty: true,
          }));
        },

        // Update widget
        updateWidget: (id, updates) =>
          set((state) => ({
            widgets: state.widgets.map((w) =>
              w.id === id ? { ...w, ...updates } : w
            ),
            isDirty: true,
          })),

        // Remove widget
        removeWidget: (id) =>
          set((state) => ({
            widgets: state.widgets.filter((w) => w.id !== id),
            layout: state.layout.filter((l) => l.i !== id),
            isDirty: true,
          })),

        // Update layout
        updateLayout: (layout) =>
          set({
            layout,
            isDirty: true,
          }),

        // Add global filter
        addGlobalFilter: (filter) =>
          set((state) => ({
            globalFilters: [...state.globalFilters, filter],
            isDirty: true,
          })),

        // Update global filter
        updateGlobalFilter: (id, updates) =>
          set((state) => ({
            globalFilters: state.globalFilters.map((f) =>
              f.id === id ? { ...f, ...updates } : f
            ),
            isDirty: true,
          })),

        // Remove global filter
        removeGlobalFilter: (id) =>
          set((state) => ({
            globalFilters: state.globalFilters.filter((f) => f.id !== id),
            isDirty: true,
          })),

        // Set editing mode
        setIsEditing: (isEditing) => set({ isEditing }),

        // Set selected widget
        setSelectedWidget: (id) => set({ selectedWidgetId: id }),

        // Set dragging state
        setIsDragging: (isDragging) => set({ isDragging }),

        // Load dashboard by ID
        loadDashboard: async (id: string) => {
          set({ isLoading: true });
          try {
            const dashboard = await fetchDashboardById(id);
            set({
              currentDashboard: dashboard,
              widgets: dashboard.widgets,
              layout: dashboard.layout,
              globalFilters: dashboard.globalFilters,
              isDirty: false,
              isLoading: false,
            });
          } catch (error) {
            set({ isLoading: false });
            throw error;
          }
        },

        // Create new dashboard
        createNewDashboard: async (name: string, description?: string) => {
          set({ isSaving: true });
          try {
            const dashboard = await apiCreateDashboard({
              name,
              description: description || '',
              widgets: [],
              layout: [],
              globalFilters: [],
            });
            set({
              currentDashboard: dashboard,
              widgets: dashboard.widgets,
              layout: dashboard.layout,
              globalFilters: dashboard.globalFilters,
              isDirty: false,
              isSaving: false,
            });
            return dashboard;
          } catch (error) {
            set({ isSaving: false });
            throw error;
          }
        },

        // List dashboards
        listDashboards: async (options?: ListDashboardsOptions) => {
          set({ isLoading: true });
          try {
            const result = await fetchDashboards(options);
            set({
              dashboards: result.dashboards,
              dashboardsTotal: result.total,
              isLoading: false,
            });
          } catch (error) {
            set({ isLoading: false });
            throw error;
          }
        },

        // Delete dashboard
        deleteDashboardById: async (id: string) => {
          try {
            await apiDeleteDashboard(id);
            // Remove from list if present
            set((state) => ({
              dashboards: state.dashboards.filter(d => d.id !== id),
              dashboardsTotal: state.dashboardsTotal - 1,
              // Clear current dashboard if it was deleted
              currentDashboard: state.currentDashboard?.id === id ? null : state.currentDashboard,
              widgets: state.currentDashboard?.id === id ? [] : state.widgets,
              layout: state.currentDashboard?.id === id ? [] : state.layout,
              globalFilters: state.currentDashboard?.id === id ? [] : state.globalFilters,
            }));
          } catch (error) {
            throw error;
          }
        },

        // Clone dashboard
        cloneDashboardById: async (id: string) => {
          try {
            const clonedDashboard = await apiCloneDashboard(id);
            // Add to dashboard list
            set((state) => ({
              dashboards: [clonedDashboard, ...state.dashboards],
              dashboardsTotal: state.dashboardsTotal + 1,
            }));
            return clonedDashboard;
          } catch (error) {
            throw error;
          }
        },

        // Save dashboard
        saveDashboard: async () => {
          const state = get();
          if (!state.currentDashboard) return;

          set({ isSaving: true });
          try {
            const updates = {
              widgets: state.widgets,
              layout: state.layout,
              globalFilters: state.globalFilters,
            };

            const updatedDashboard = await apiUpdateDashboard(
              state.currentDashboard.id,
              updates
            );

            set({
              currentDashboard: updatedDashboard,
              isDirty: false,
              isSaving: false,
            });
          } catch (error) {
            set({ isSaving: false });
            throw error;
          }
        },

        // Reset state
        reset: () =>
          set({
            currentDashboard: null,
            widgets: [],
            layout: [],
            globalFilters: [],
            dashboards: [],
            dashboardsTotal: 0,
            isEditing: false,
            selectedWidgetId: null,
            isDirty: false,
            isLoading: false,
            isSaving: false,
            isDragging: false,
          }),
      }),
      {
        name: 'dashboard-storage',
        partialize: (state) => ({
          currentDashboard: state.currentDashboard,
        }),
      }
    )
  )
);
