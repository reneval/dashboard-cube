import React, { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  useDraggable,
  useDroppable,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';

/**
 * Drag and Drop Field Selector
 *
 * Provides an intuitive drag-and-drop interface for selecting fields for chart axes.
 * Users can drag fields from the available fields palette to xAxis/yAxis drop zones.
 */

interface FieldOption {
  value: string;
  label: string;
  description?: string;
  type: 'dimension' | 'measure';
}

interface DragAndDropFieldSelectorProps {
  dimensions: FieldOption[];
  measures: FieldOption[];
  xAxis: string | null;
  yAxis: string | null;
  onXAxisChange: (value: string | null) => void;
  onYAxisChange: (value: string | null) => void;
}

export const DragAndDropFieldSelector: React.FC<DragAndDropFieldSelectorProps> = ({
  dimensions,
  measures,
  xAxis,
  yAxis,
  onXAxisChange,
  onYAxisChange,
}) => {
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // 8px movement required before drag starts
      },
    }),
    useSensor(KeyboardSensor)
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over) {
      setActiveId(null);
      return;
    }

    const fieldId = active.id as string;
    const dropZoneId = over.id as string;

    if (dropZoneId === 'x-axis') {
      onXAxisChange(fieldId);
    } else if (dropZoneId === 'y-axis') {
      onYAxisChange(fieldId);
    }

    setActiveId(null);
  };

  // Find active field for drag overlay
  const activeField = activeId
    ? [...dimensions, ...measures].find(f => f.value === activeId)
    : null;

  // Filter out already assigned fields from palette
  const availableDimensions = dimensions.filter(d => d.value !== xAxis && d.value !== yAxis);
  const availableMeasures = measures.filter(m => m.value !== xAxis && m.value !== yAxis);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="space-y-6">
        {/* Drop Zones */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              X-Axis (Dimension) <span className="text-red-500">*</span>
            </label>
            <DropZone
              id="x-axis"
              field={xAxis ? dimensions.find(d => d.value === xAxis) || measures.find(m => m.value === xAxis) || null : null}
              onRemove={() => onXAxisChange(null)}
              placeholder="Drag a dimension here"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Typically a time or category field
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Y-Axis (Measure) <span className="text-red-500">*</span>
            </label>
            <DropZone
              id="y-axis"
              field={yAxis ? measures.find(m => m.value === yAxis) || dimensions.find(d => d.value === yAxis) || null : null}
              onRemove={() => onYAxisChange(null)}
              placeholder="Drag a measure here"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Numeric value to plot on the chart
            </p>
          </div>
        </div>

        {/* Field Palette */}
        <div>
          <h4 className="text-sm font-medium text-foreground mb-3">Available Fields</h4>
          <div className="space-y-3">
            {availableDimensions.length > 0 && (
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2">DIMENSIONS</p>
                <div className="space-y-2">
                  {availableDimensions.map(field => (
                    <DraggableField key={field.value} field={field} />
                  ))}
                </div>
              </div>
            )}

            {availableMeasures.length > 0 && (
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2">MEASURES</p>
                <div className="space-y-2">
                  {availableMeasures.map(field => (
                    <DraggableField key={field.value} field={field} />
                  ))}
                </div>
              </div>
            )}

            {availableDimensions.length === 0 && availableMeasures.length === 0 && (
              <div className="text-center py-8 text-sm text-muted-foreground">
                All fields have been assigned
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Drag Overlay - shows the item being dragged */}
      <DragOverlay>
        {activeField ? <FieldCard field={activeField} isDragging /> : null}
      </DragOverlay>
    </DndContext>
  );
};

/**
 * Draggable Field Component
 */
interface DraggableFieldProps {
  field: FieldOption;
}

const DraggableField: React.FC<DraggableFieldProps> = ({ field }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: field.value,
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className="cursor-grab active:cursor-grabbing"
    >
      <FieldCard field={field} />
    </div>
  );
};

/**
 * Drop Zone Component
 */
interface DropZoneProps {
  id: string;
  field: FieldOption | null;
  onRemove: () => void;
  placeholder: string;
}

const DropZone: React.FC<DropZoneProps> = ({ id, field, onRemove, placeholder }) => {
  const { setNodeRef, isOver } = useDroppable({
    id,
  });

  return (
    <div
      ref={setNodeRef}
      className={`
        min-h-[60px] rounded-lg border-2 border-dashed transition-all
        ${isOver
          ? 'border-primary bg-primary/10 scale-105'
          : field
            ? 'border-border bg-card'
            : 'border-border bg-muted/30'
        }
      `}
    >
      {field ? (
        <div className="p-3 relative group">
          <FieldCard field={field} />
          <button
            onClick={onRemove}
            className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity p-1 bg-destructive/10 hover:bg-destructive/20 text-destructive rounded"
            title="Remove"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-center h-full p-4 text-sm text-muted-foreground">
          {placeholder}
        </div>
      )}
    </div>
  );
};

/**
 * Field Card Component
 */
interface FieldCardProps {
  field: FieldOption;
  isDragging?: boolean;
}

const FieldCard: React.FC<FieldCardProps> = ({ field, isDragging = false }) => {
  const typeColors = {
    dimension: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
    measure: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  };

  return (
    <div
      className={`
        px-3 py-2 rounded-lg border border-border bg-card
        ${isDragging ? 'shadow-lg rotate-2' : 'shadow-sm'}
        transition-all
      `}
    >
      <div className="flex items-center gap-2">
        <span className={`px-1.5 py-0.5 text-[10px] font-medium rounded uppercase ${typeColors[field.type]}`}>
          {field.type === 'dimension' ? 'D' : 'M'}
        </span>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium text-foreground truncate">{field.label}</div>
          {field.description && (
            <div className="text-xs text-muted-foreground truncate">{field.description}</div>
          )}
        </div>
        <svg className="w-4 h-4 text-muted-foreground flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
        </svg>
      </div>
    </div>
  );
};
