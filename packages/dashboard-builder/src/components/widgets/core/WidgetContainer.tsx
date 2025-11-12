import React from 'react';

interface WidgetContainerProps {
  title: string;
  isEditing?: boolean;
  onRemove?: () => void;
  onEdit?: () => void;
  children: React.ReactNode;
}

export const WidgetContainer: React.FC<WidgetContainerProps> = ({
  title,
  isEditing = false,
  onRemove,
  onEdit,
  children,
}) => {
  return (
    <div className="bg-card border border-border rounded-lg overflow-hidden h-full flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/50">
        <h3 className="font-semibold text-foreground widget-drag-handle cursor-move">
          {title}
        </h3>
        {isEditing && (
          <div className="flex items-center gap-2">
            {onEdit && (
              <button
                onClick={onEdit}
                className="p-1 hover:bg-muted rounded transition-colors"
                title="Edit widget"
              >
                ✎
              </button>
            )}
            {onRemove && (
              <button
                onClick={onRemove}
                className="p-1 hover:bg-destructive/10 text-destructive rounded transition-colors"
                title="Remove widget"
              >
                ×
              </button>
            )}
          </div>
        )}
      </div>
      <div className="flex-1 p-4 overflow-hidden" style={{ minHeight: 0 }}>{children}</div>
    </div>
  );
};

