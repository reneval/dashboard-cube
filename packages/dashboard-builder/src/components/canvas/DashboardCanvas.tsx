import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Responsive, WidthProvider, type Layout } from 'react-grid-layout';
import { useDashboardStore } from '../../stores/dashboardStore';
import { useDataContextStore } from '../../stores/dataContextStore';
import { SecureWidget } from '../widgets/SecureWidget';
import { WidgetConfigModal } from '../config';
import { GRID_CONFIG } from '@dashboard/core';
import type { Widget } from '@dashboard/core';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';

const ResponsiveGridLayout = WidthProvider(Responsive);

// Default widget sizes for different types
const DEFAULT_WIDGET_SIZE = {
  chart: { w: 4, h: 3 },
  table: { w: 12, h: 6 },
  metric: { w: 3, h: 2 },
  filter: { w: 4, h: 2 },
} as const;

// Memoized SecureWidget to prevent re-renders during drag
const MemoizedSecureWidget = React.memo(SecureWidget, (prevProps, nextProps) => {
  // Only re-render if widget data, dataContext, or isEditing changes
  // Don't re-render if callbacks change (they're memoized with useCallback)
  return (
    prevProps.widget.id === nextProps.widget.id &&
    prevProps.widget === nextProps.widget &&
    prevProps.dataContext === nextProps.dataContext &&
    prevProps.isEditing === nextProps.isEditing
  );
});

interface DashboardCanvasProps {
  className?: string;
  onShowWidgetPalette?: () => void; // Kept for backwards compatibility
}

export const DashboardCanvas: React.FC<DashboardCanvasProps> = ({
  className = '',
}) => {
  // Selective subscriptions to prevent unnecessary re-renders
  const widgets = useDashboardStore((state) => state.widgets);
  const layout = useDashboardStore((state) => state.layout);
  const isEditing = useDashboardStore((state) => state.isEditing);

  // Actions don't cause re-renders
  const updateLayout = useDashboardStore((state) => state.updateLayout);
  const removeWidget = useDashboardStore((state) => state.removeWidget);
  const updateWidget = useDashboardStore((state) => state.updateWidget);
  const setSelectedWidget = useDashboardStore((state) => state.setSelectedWidget);
  const addWidget = useDashboardStore((state) => state.addWidget);
  const setIsDragging = useDashboardStore((state) => state.setIsDragging);

  const { dataContext } = useDataContextStore();

  // State for dropping placeholder
  const [droppingItem] = useState({
    i: '__dropping-elem__',
    w: 6,
    h: 4,
  });

  // State for widget configuration modal
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [widgetToEdit, setWidgetToEdit] = useState<Widget | null>(null);

  // Debug validation: Check widget/layout sync
  useEffect(() => {
    if (widgets.length === 0) return;

    const widgetIds = new Set(widgets.map(w => w.id));
    const layoutIds = new Set(layout.map(l => l.i));

    const missingInLayout = widgets.filter(w => !layoutIds.has(w.id));
    const missingInWidgets = layout.filter(l => !widgetIds.has(l.i));

    if (missingInLayout.length > 0) {
      console.error('[DashboardCanvas] Widgets missing from layout:', missingInLayout.map(w => w.id));
    }
    if (missingInWidgets.length > 0) {
      console.error('[DashboardCanvas] Layout items missing widgets:', missingInWidgets.map(l => l.i));
    }
  }, [widgets, layout]);

  const isInteracting = useRef(false);
  const pendingLayoutRef = useRef<Layout[] | null>(null);

  const commitLayout = useCallback(
    (nextLayout: Layout[]) => {
      const layoutConfig = nextLayout.map((item) => ({
        i: item.i,
        x: item.x,
        y: item.y,
        w: item.w,
        h: item.h,
        minW: item.minW,
        minH: item.minH,
        maxW: item.maxW,
        maxH: item.maxH,
        static: item.static,
      }));

      updateLayout(layoutConfig);
    },
    [updateLayout]
  );

  const handleLayoutChange = useCallback(
    (newLayout: Layout[]) => {
      if (isInteracting.current) {
        pendingLayoutRef.current = newLayout;
        return;
      }

      pendingLayoutRef.current = null;
      commitLayout(newLayout);
    },
    [commitLayout]
  );

  const handleInteractionStart = useCallback(() => {
    isInteracting.current = true;
    setIsDragging(true);
  }, [setIsDragging]);

  const handleInteractionStop = useCallback(
    (updatedLayout: Layout[]) => {
      isInteracting.current = false;
      setIsDragging(false);
      const nextLayout = pendingLayoutRef.current ?? updatedLayout;
      pendingLayoutRef.current = null;
      commitLayout(nextLayout);
    },
    [commitLayout, setIsDragging]
  );

  const handleDropDragOver = useCallback((e: { nativeEvent: { layerX: number; layerY: number } }) => {
    // Extract widget type from drag data to size the placeholder dynamically
    try {
      // Type assertion needed for react-grid-layout compatibility
      const dragEvent = e as unknown as React.DragEvent;
      const dragData = dragEvent.dataTransfer?.getData('application/json');
      if (!dragData) return undefined;

      const { template } = JSON.parse(dragData);
      if (template?.type) {
        const size = DEFAULT_WIDGET_SIZE[template.type as keyof typeof DEFAULT_WIDGET_SIZE] || { w: 6, h: 4 };
        return { w: size.w, h: size.h };
      }
    } catch (error) {
      console.warn('[DashboardCanvas] Error parsing drag data:', error);
    }
    return undefined;
  }, []);

  const handleDrop = useCallback(
    (_layout: Layout[], layoutItem: Layout, event: Event) => {
      // Handle widget drop from palette
      console.log('[DashboardCanvas] Widget dropped:', layoutItem);

      try {
        // Cast event to DragEvent to access dataTransfer
        const dragEvent = event as DragEvent;
        const dragData = dragEvent.dataTransfer?.getData('application/json');
        if (!dragData) {
          console.warn('[DashboardCanvas] No drag data found');
          return;
        }

        const { type, template } = JSON.parse(dragData);
        if (type === '__widget_template__') {
          console.log('[DashboardCanvas] Creating widget from template:', template.name);
          console.log('[DashboardCanvas] Drop position:', { x: layoutItem.x, y: layoutItem.y, w: layoutItem.w, h: layoutItem.h });

          // Use the addWidget action from the store
          // Pass layoutItem coordinates so widget appears where preview was shown
          addWidget(
            {
              ...template.defaultConfig,
              dataSource: {
                id: 'default',
                name: 'Default Data Source',
                type: 'clickhouse',
                connection: {},
              },
              query: {
                baseQuery: `SELECT * FROM ${template.type}`,
                requiredAttributes: [],
                organizationField: 'organization_id',
                parameters: [],
              },
              filters: [],
              interactions: [],
            },
            {
              x: layoutItem.x,
              y: layoutItem.y,
              w: layoutItem.w,
              h: layoutItem.h,
            }
          );
        }
      } catch (error) {
        console.error('[DashboardCanvas] Error handling drop:', error);
      }
    },
    [addWidget]
  );


  if (!dataContext) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="text-4xl mb-4">🔒</div>
          <div className="text-lg font-medium">Please log in to view dashboards</div>
        </div>
      </div>
    );
  }

  return (
    <div className={`dashboard-canvas ${className} relative`}>
      <ResponsiveGridLayout
        className={`layout ${isEditing ? 'grid-edit-mode' : ''}`}
        layouts={{
          lg: layout,
          md: layout,
          sm: layout,
          xs: layout,
          xxs: layout,
        }}
        breakpoints={GRID_CONFIG.breakpoints}
        cols={GRID_CONFIG.cols}
        rowHeight={GRID_CONFIG.rowHeight}
        margin={GRID_CONFIG.margin}
        containerPadding={[0, 0]}
        onLayoutChange={handleLayoutChange}
        onDrop={handleDrop}
        onDropDragOver={handleDropDragOver}
        isDraggable={isEditing}
        isResizable={isEditing}
        isDroppable={isEditing}
        droppingItem={droppingItem}
        draggableHandle=".widget-drag-handle"
        onDragStart={handleInteractionStart}
        onDragStop={handleInteractionStop}
        onResizeStart={handleInteractionStart}
        onResizeStop={handleInteractionStop}
        compactType="vertical"
        preventCollision={false}
        style={{ minHeight: '500px' }}
      >
        {widgets.map((widget) => (
          <div
            key={widget.id}
            className="widget-wrapper"
            style={{ height: '100%', width: '100%' }}
          >
            <MemoizedSecureWidget
              widget={widget}
              dataContext={dataContext}
              isEditing={isEditing}
              onRemove={() => removeWidget(widget.id)}
              onEdit={() => {
                setSelectedWidget(widget.id);
                setWidgetToEdit(widget);
                setConfigModalOpen(true);
              }}
            />
          </div>
        ))}
      </ResponsiveGridLayout>

      {/* Empty state overlay - only shown when no widgets and NOT in edit mode */}
      {widgets.length === 0 && !isEditing && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center max-w-md pointer-events-auto">
            <div className="text-6xl mb-4">📊</div>
            <h2 className="text-2xl font-bold mb-2">No widgets yet</h2>
            <p className="text-muted-foreground mb-4">
              This dashboard is empty. Enable editing mode to add widgets.
            </p>
          </div>
        </div>
      )}

      {/* Widget Configuration Modal */}
      <WidgetConfigModal
        widget={widgetToEdit}
        isOpen={configModalOpen}
        onClose={() => {
          setConfigModalOpen(false);
          setWidgetToEdit(null);
          setSelectedWidget(null);
        }}
        onSave={(updatedWidget) => {
          updateWidget(updatedWidget.id, updatedWidget);
          setConfigModalOpen(false);
          setWidgetToEdit(null);
          setSelectedWidget(null);
        }}
      />
    </div>
  );
};
