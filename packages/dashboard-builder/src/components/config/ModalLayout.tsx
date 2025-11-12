import React from 'react';
import { useFormContext } from 'react-hook-form';
import { ValidationSummary } from './shared';
import { useValidation } from './useValidation';

/**
 * ModalLayout - Layout component for the configuration modal
 *
 * Handles the visual layout: sidebar navigation, content area, and preview panel.
 * Separated from modal management concerns (overlay, focus trap, keyboard shortcuts).
 */

export interface Tab {
  id: string;
  label: string;
  icon?: string;
  errorCount?: number;
  completed?: boolean;
}

export interface ModalLayoutProps {
  activeTab: string;
  tabs: Tab[];
  onTabChange: (tabId: string) => void;
  isPreviewCollapsed: boolean;
  onTogglePreview: () => void;
  renderSection: (tabId: string) => React.ReactNode;
}

export const ModalLayout: React.FC<ModalLayoutProps> = ({
  activeTab,
  tabs,
  onTabChange,
  isPreviewCollapsed,
  onTogglePreview,
  renderSection,
}) => {
  const { watch } = useFormContext();
  const formValues = watch();

  // Use consolidated validation hook
  const { allErrors } = useValidation(formValues);

  return (
    <div className="flex-1 flex overflow-hidden relative">
      {/* Sidebar: vertical section nav */}
      <nav
        aria-label="Configuration sections"
        className={`border-r border-border bg-muted/20 h-full flex-shrink-0 transition-all duration-300 relative z-10 ${
          isPreviewCollapsed ? 'w-64' : 'w-56'
        }`}
      >
        <ul
          role="tablist"
          aria-orientation="vertical"
          className="p-3 space-y-1"
        >
          {tabs.map((tab, idx) => (
            <li key={tab.id}>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                aria-controls={`section-${tab.id}`}
                onClick={() => onTabChange(tab.id)}
                title={`${tab.label} (Ctrl+${idx + 1})`}
                className={`w-full text-left px-3 py-2 rounded-md transition-colors flex items-center gap-2 ${
                  activeTab === tab.id
                    ? 'bg-background text-foreground shadow-sm border border-border'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                <span className="text-base" aria-hidden>
                  {tab.icon || '•'}
                </span>
                <span className="flex-1 truncate">{tab.label}</span>
                {tab.errorCount ? (
                  <span
                    className="text-xs px-1.5 py-0.5 rounded bg-red-100 text-red-700"
                    aria-label={`${tab.errorCount} errors`}
                  >
                    {tab.errorCount}
                  </span>
                ) : tab.completed ? (
                  <span className="text-green-600" aria-label="section complete">
                    ✓
                  </span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {/* Main content area */}
      <div className="flex-1 min-w-0 min-h-0 overflow-y-auto">
        <div className="px-6 py-6">
          {/* Inline validation summary at top for quick fixes */}
          {allErrors.length > 0 && (
            <ValidationSummary errors={allErrors} className="mb-4" />
          )}

          <section id={`section-${activeTab}`} aria-labelledby={`tab-${activeTab}`}>
            {renderSection(activeTab)}
          </section>
        </div>
      </div>
    </div>
  );
};
