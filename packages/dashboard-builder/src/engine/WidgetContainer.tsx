/**
 * Widget Container
 *
 * Wrapper component for all widgets providing consistent UI
 */

import React from 'react';

export interface WidgetContainerProps {
  title: string;
  isEditing: boolean;
  onRemove?: () => void;
  onEdit?: () => void;
  onRefresh?: () => void;
  children: React.ReactNode;
}

/**
 * Widget Container Component
 *
 * Provides:
 * - Widget header with title
 * - Edit/remove actions in edit mode
 * - Drag handle for grid layout
 * - Consistent styling
 */
export const WidgetContainer: React.FC<WidgetContainerProps> = ({
  title,
  isEditing,
  onRemove,
  onEdit,
  onRefresh,
  children,
}) => {
  return (
    <div className="bg-card border border-border rounded-lg overflow-hidden h-full flex flex-col shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/50">
        <h3
          className={`font-semibold text-foreground ${
            isEditing ? 'widget-drag-handle cursor-move' : ''
          }`}
          title={title}
        >
          {title}
        </h3>

        <div className="flex items-center gap-2">
          {/* Refresh button (always visible if handler provided) */}
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="p-1 hover:bg-muted rounded transition-colors text-muted-foreground hover:text-foreground"
              title="Refresh widget"
              aria-label="Refresh widget"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2" />
              </svg>
            </button>
          )}

          {/* Edit mode actions */}
          {isEditing && (
            <>
              {onEdit && (
                <button
                  onClick={onEdit}
                  className="p-1 hover:bg-muted rounded transition-colors text-muted-foreground hover:text-foreground"
                  title="Edit widget"
                  aria-label="Edit widget"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                </button>
              )}

              {onRemove && (
                <button
                  onClick={onRemove}
                  className="p-1 hover:bg-destructive/10 text-destructive rounded transition-colors"
                  title="Remove widget"
                  aria-label="Remove widget"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 p-4 overflow-hidden" style={{ minHeight: 0 }}>
        {children}
      </div>
    </div>
  );
};

WidgetContainer.displayName = 'WidgetContainer';
