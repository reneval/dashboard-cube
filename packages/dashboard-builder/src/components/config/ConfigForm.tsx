import React, { useState, useEffect } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Widget } from '@dashboard/core';
import { widgetConfigSchema, type WidgetConfigFormData } from './validation/widgetSchema';
import { useValidation } from './useValidation';
import { ModalLayout } from './ModalLayout';
import { WidgetPreview } from './WidgetPreview';
import { BasicConfigSection } from './sections/BasicConfigSection';
import { DataSourceConfigSection } from './sections/DataSourceConfigSection';
import { VisualizationConfigSection } from './sections/VisualizationConfigSection';
import { FiltersConfigSection } from './sections/FiltersConfigSection';
import { InteractionsConfigSection } from './sections/InteractionsConfigSection';
import { StylingConfigSection } from './sections/StylingConfigSection';

export interface ConfigFormProps {
  widget: Widget;
  onSave: (widget: Widget) => void;
  onCancel: () => void;
  isPreviewCollapsed: boolean;
  onTogglePreview: () => void;
}

export interface Tab {
  id: string;
  label: string;
  icon?: string;
  errorCount?: number;
  completed?: boolean;
}

const DEFAULT_TABS: Tab[] = [
  { id: 'basic', label: 'Basic', icon: '⚙️' },
  { id: 'data', label: 'Data Source', icon: '🗄️' },
  { id: 'visualization', label: 'Visualization', icon: '📊' },
  { id: 'filters', label: 'Filters', icon: '🔍' },
  { id: 'interactions', label: 'Interactions', icon: '🔗' },
  { id: 'styling', label: 'Styling', icon: '🎨' },
];

export const ConfigForm: React.FC<ConfigFormProps> = ({
  widget,
  onSave,
  onCancel,
  isPreviewCollapsed,
  onTogglePreview,
}) => {
  const [activeTab, setActiveTab] = useState('basic');

  // Initialize react-hook-form with Zod validation
  const methods = useForm<WidgetConfigFormData>({
    resolver: zodResolver(widgetConfigSchema),
    defaultValues: widget,
    mode: 'onChange', // Validate on every change for immediate feedback
  });

  const {
    handleSubmit,
    watch,
    formState: { errors, isDirty, isSubmitting },
    reset,
  } = methods;

  // Watch all form values for validation
  const formValues = watch();

  // Use consolidated validation hook
  const { getSectionErrors } = useValidation(formValues as Partial<Widget>);

  // Calculate error counts per tab for indicators
  const tabs = DEFAULT_TABS.map((tab) => {
    const errorCount = getSectionErrors(tab.id);

    // Check if section is completed (has required values)
    let completed = false;
    switch (tab.id) {
      case 'basic':
        completed = !!formValues.title && !!formValues.type;
        break;
      case 'data':
        completed = !!formValues.query?.cube;
        break;
      case 'visualization':
        completed = !!formValues.visualization?.chartType || formValues.type === 'table';
        break;
      default:
        completed = errorCount === 0;
    }

    return {
      ...tab,
      errorCount,
      completed,
    };
  });

  // Render the appropriate section based on active tab
  const renderSection = (tabId: string) => {
    switch (tabId) {
      case 'basic':
        return <BasicConfigSection />;
      case 'data':
        return <DataSourceConfigSection />;
      case 'visualization':
        return <VisualizationConfigSection />;
      case 'filters':
        return <FiltersConfigSection />;
      case 'interactions':
        return <InteractionsConfigSection />;
      case 'styling':
        return <StylingConfigSection />;
      default:
        return null;
    }
  };

  // Handle form submission
  const onSubmit = (data: WidgetConfigFormData) => {
    onSave(data as Widget);
  };

  // Handle cancel with confirmation if dirty
  const handleCancel = () => {
    if (isDirty) {
      const confirmed = window.confirm(
        'You have unsaved changes. Are you sure you want to discard them?'
      );
      if (!confirmed) {
        return;
      }
    }
    reset();
    onCancel();
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl/Cmd + S to save
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSubmit(onSubmit)();
      }

      // Escape to cancel
      if (e.key === 'Escape') {
        e.preventDefault();
        handleCancel();
      }

      // Ctrl/Cmd + 1-7 to switch tabs
      if ((e.ctrlKey || e.metaKey) && /^[1-7]$/.test(e.key)) {
        e.preventDefault();
        const tabIndex = parseInt(e.key, 10) - 1;
        if (tabIndex < tabs.length) {
          setActiveTab(tabs[tabIndex].id);
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isDirty]);

  // Render tabs mode content
  const renderFormContent = () => {
    return (
      <div className="flex-1 flex flex-col min-h-0">
        <ModalLayout
          activeTab={activeTab}
          tabs={tabs}
          onTabChange={setActiveTab}
          isPreviewCollapsed={isPreviewCollapsed}
          onTogglePreview={onTogglePreview}
          renderSection={renderSection}
        />
      </div>
    );
  };

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit(onSubmit)} className="config-form h-full flex flex-col">
        {/* Modal Body: Content with preview */}
        <div className="flex-1 flex overflow-hidden">
          {renderFormContent()}

          {/* Live Preview (always visible, size adjusts) */}
          {!isPreviewCollapsed && (
            <aside
              className="w-[38%] border-l border-border bg-muted/10 flex flex-col transition-all duration-300"
              aria-label="Live preview"
            >
              <div className="sticky top-0 z-10 px-4 py-3 border-b border-border bg-background/80 flex-shrink-0">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-foreground">Live Preview</h3>
                  <button
                    onClick={onTogglePreview}
                    className="p-1.5 hover:bg-muted rounded transition-colors"
                    title="Hide preview (Ctrl+P)"
                  >
                    ✕
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                <WidgetPreview widget={formValues} />
              </div>
            </aside>
          )}

          {/* Show Preview button when collapsed */}
          {isPreviewCollapsed && (
            <button
              onClick={onTogglePreview}
              className="absolute right-4 top-20 p-2 bg-background border border-border rounded-lg shadow-lg hover:bg-muted transition-all z-10"
              title="Show preview (Ctrl+P)"
            >
              👁️
            </button>
          )}
        </div>

        {/* Validation Errors Display - Shows what's preventing save */}
        {Object.keys(errors).length > 0 && (
          <div className="border-t border-gray-200 bg-red-50 px-6 py-4">
            <div className="flex gap-3">
              <div className="flex-shrink-0">
                <svg className="w-5 h-5 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-semibold text-red-900 mb-2">
                  Please fix these errors before saving:
                </h4>
                <ul className="text-sm text-red-800 space-y-1">
                  {Object.entries(errors).map(([field, error]: [string, any]) => (
                    <li key={field} className="flex items-start gap-2">
                      <span className="text-red-600 flex-shrink-0">•</span>
                      <span>
                        <strong className="font-medium">{field.replace(/\./g, ' → ')}:</strong>{' '}
                        {error?.message?.toString() || 'Invalid value'}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Form Actions Footer with enhanced feedback */}
        <div className="border-t border-gray-200 bg-white px-6 py-4 transition-all duration-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* Dirty indicator with animation */}
              {isDirty && (
                <span className="text-sm text-orange-600 flex items-center gap-1.5 animate-in fade-in slide-in-from-left-2 duration-200">
                  <span className="inline-block w-2 h-2 bg-orange-500 rounded-full animate-pulse" />
                  Unsaved changes
                </span>
              )}

              {/* Validation summary with better visual feedback */}
              {Object.keys(errors).length > 0 && (
                <span className="text-sm text-red-600 flex items-center gap-1.5 animate-in fade-in slide-in-from-left-2 duration-200">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                  {Object.keys(errors).length} error{Object.keys(errors).length > 1 ? 's' : ''}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleCancel}
                disabled={isSubmitting}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 transition-all duration-200"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSubmitting || Object.keys(errors).length > 0}
                className={`px-4 py-2 text-sm font-medium text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 ${
                  isSubmitting
                    ? 'bg-blue-500 cursor-wait'
                    : Object.keys(errors).length > 0
                    ? 'bg-gray-400'
                    : 'bg-blue-600 hover:bg-blue-700 hover:shadow-lg hover:scale-105'
                }`}
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Saving...
                  </span>
                ) : (
                  'Save Changes'
                )}
              </button>
            </div>
          </div>

          {/* Keyboard shortcuts hint */}
          <div className="mt-2 text-xs text-gray-500">
            <kbd className="px-1.5 py-0.5 bg-gray-100 border border-gray-300 rounded text-xs">⌘/Ctrl+S</kbd> to save
            {' • '}
            <kbd className="px-1.5 py-0.5 bg-gray-100 border border-gray-300 rounded text-xs">Esc</kbd> to cancel
            {' • '}
            <kbd className="px-1.5 py-0.5 bg-gray-100 border border-gray-300 rounded text-xs">⌘/Ctrl+1-7</kbd> to switch tabs
          </div>
        </div>
      </form>
    </FormProvider>
  );
};
