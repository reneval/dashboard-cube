import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import type {
  WidgetTemplate,
  CreateWidgetTemplateRequest,
  UpdateWidgetTemplateRequest,
  FetchTemplatesQuery,
  TemplateScope,
} from '../types/widgetTemplate';
import * as templateService from '../services/widgetTemplateService';

interface WidgetTemplateState {
  // Templates by scope
  systemTemplates: WidgetTemplate[];
  organizationTemplates: WidgetTemplate[];
  userTemplates: WidgetTemplate[];

  // UI state
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchTemplates: (query?: FetchTemplatesQuery) => Promise<void>;
  fetchTemplatesByScope: (scope: TemplateScope) => Promise<void>;
  createTemplate: (request: CreateWidgetTemplateRequest) => Promise<WidgetTemplate>;
  updateTemplate: (id: string, updates: UpdateWidgetTemplateRequest) => Promise<WidgetTemplate>;
  deleteTemplate: (id: string) => Promise<void>;
  duplicateTemplate: (id: string, newName?: string) => Promise<WidgetTemplate>;
  getTemplateById: (id: string) => WidgetTemplate | null;
  getAllTemplates: () => WidgetTemplate[];
  clearError: () => void;
}

export const useWidgetTemplateStore = create<WidgetTemplateState>()(
  devtools(
    persist(
      (set, get) => ({
        // Initial state
        systemTemplates: [],
        organizationTemplates: [],
        userTemplates: [],
        isLoading: false,
        error: null,

        // Fetch all templates
        fetchTemplates: async (query?: FetchTemplatesQuery) => {
          set({ isLoading: true, error: null });
          try {
            const templates = await templateService.fetchTemplates(query);

            // Organize by scope
            const byScope = templates.reduce(
              (acc, template) => {
                acc[template.scope].push(template);
                return acc;
              },
              {
                system: [] as WidgetTemplate[],
                organization: [] as WidgetTemplate[],
                user: [] as WidgetTemplate[],
              }
            );

            set({
              systemTemplates: byScope.system,
              organizationTemplates: byScope.organization,
              userTemplates: byScope.user,
              isLoading: false,
            });
          } catch (error) {
            const errorMessage =
              error instanceof Error ? error.message : 'Failed to load templates';
            set({ error: errorMessage, isLoading: false });
            throw error;
          }
        },

        // Fetch templates by specific scope
        fetchTemplatesByScope: async (scope: TemplateScope) => {
          set({ isLoading: true, error: null });
          try {
            const templates = await templateService.fetchTemplatesByScope(scope);

            set((state) => ({
              ...state,
              [`${scope}Templates`]: templates,
              isLoading: false,
            }));
          } catch (error) {
            const errorMessage =
              error instanceof Error ? error.message : 'Failed to load templates';
            set({ error: errorMessage, isLoading: false });
            throw error;
          }
        },

        // Create a new template
        createTemplate: async (request: CreateWidgetTemplateRequest) => {
          set({ isLoading: true, error: null });
          try {
            const template = await templateService.createTemplate(request);

            // Add to appropriate scope
            const scopeKey = `${template.scope}Templates` as
              | 'systemTemplates'
              | 'organizationTemplates'
              | 'userTemplates';

            set((state) => ({
              ...state,
              [scopeKey]: [...state[scopeKey], template],
              isLoading: false,
            }));

            return template;
          } catch (error) {
            const errorMessage =
              error instanceof Error ? error.message : 'Failed to create template';
            set({ error: errorMessage, isLoading: false });
            throw error;
          }
        },

        // Update a template
        updateTemplate: async (id: string, updates: UpdateWidgetTemplateRequest) => {
          set({ isLoading: true, error: null });
          try {
            const updatedTemplate = await templateService.updateTemplate(id, updates);

            // Find and update in the appropriate scope
            const scopes: Array<'systemTemplates' | 'organizationTemplates' | 'userTemplates'> =
              ['systemTemplates', 'organizationTemplates', 'userTemplates'];

            set((state) => {
              const newState = { ...state };

              scopes.forEach((scopeKey) => {
                newState[scopeKey] = state[scopeKey].map((t) =>
                  t.id === id ? updatedTemplate : t
                );
              });

              return {
                ...newState,
                isLoading: false,
              };
            });

            return updatedTemplate;
          } catch (error) {
            const errorMessage =
              error instanceof Error ? error.message : 'Failed to update template';
            set({ error: errorMessage, isLoading: false });
            throw error;
          }
        },

        // Delete a template
        deleteTemplate: async (id: string) => {
          set({ isLoading: true, error: null });
          try {
            await templateService.deleteTemplate(id);

            // Remove from all scopes (it'll only exist in one)
            set((state) => ({
              systemTemplates: state.systemTemplates.filter((t) => t.id !== id),
              organizationTemplates: state.organizationTemplates.filter((t) => t.id !== id),
              userTemplates: state.userTemplates.filter((t) => t.id !== id),
              isLoading: false,
            }));
          } catch (error) {
            const errorMessage =
              error instanceof Error ? error.message : 'Failed to delete template';
            set({ error: errorMessage, isLoading: false });
            throw error;
          }
        },

        // Duplicate a template
        duplicateTemplate: async (id: string, newName?: string) => {
          set({ isLoading: true, error: null });
          try {
            const duplicated = await templateService.duplicateTemplate(id, newName);

            // Add to user templates (duplicates are always user-scoped)
            set((state) => ({
              userTemplates: [...state.userTemplates, duplicated],
              isLoading: false,
            }));

            return duplicated;
          } catch (error) {
            const errorMessage =
              error instanceof Error ? error.message : 'Failed to duplicate template';
            set({ error: errorMessage, isLoading: false });
            throw error;
          }
        },

        // Get template by ID (search all scopes)
        getTemplateById: (id: string) => {
          const state = get();
          const allTemplates = [
            ...state.systemTemplates,
            ...state.organizationTemplates,
            ...state.userTemplates,
          ];
          return allTemplates.find((t) => t.id === id) || null;
        },

        // Get all templates (all scopes combined)
        getAllTemplates: () => {
          const state = get();
          return [
            ...state.systemTemplates,
            ...state.organizationTemplates,
            ...state.userTemplates,
          ];
        },

        // Clear error
        clearError: () => set({ error: null }),
      }),
      {
        name: 'widget-templates',
        partialize: (state) => ({
          systemTemplates: state.systemTemplates,
          organizationTemplates: state.organizationTemplates,
          userTemplates: state.userTemplates,
        }),
      }
    )
  )
);
