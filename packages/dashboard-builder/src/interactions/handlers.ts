/**
 * Built-in Interaction Handlers
 *
 * Default implementations for common interaction types
 */

import type {
  FilterInteractionConfig,
  NavigateInteractionConfig,
  HighlightInteractionConfig,
  DrillDownInteractionConfig,
  SelectionInteractionConfig,
  InteractionContext,
  FilterEvent,
  NavigateEvent,
  HighlightEvent,
  DrillDownEvent,
  SelectionEvent,
} from '../types/interactions';
import type { Filter, FilterOperator } from '@dashboard/core';

// ============================================================================
// Filter Interaction Handler
// ============================================================================

export function handleFilterInteraction(
  config: FilterInteractionConfig,
  context: InteractionContext
): void {
  if (!config.enabled) return;

  const { sourceWidget, data, eventBus } = context;

  // Extract filter value from interaction data
  let filterValue = data;

  // Apply value mapping if configured
  if (config.valueMapping && data in config.valueMapping) {
    filterValue = config.valueMapping[data];
  }

  // Create filter
  const filter: Filter = {
    id: `filter-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    field: config.filterField,
    operator: (config.filterOperator || 'equals') as FilterOperator,
    value: filterValue,
    dataType: typeof filterValue as any,
  };

  // Create filter event
  const event: FilterEvent = {
    sourceWidgetId: sourceWidget.id,
    type: 'filter',
    timestamp: Date.now(),
    dashboardId: context.dashboardId,
    payload: {
      dataSourceId: sourceWidget.dataSource.id,
      filters: [filter],
      mode: config.mode,
      targetWidgets: config.targetWidgets,
    },
  };

  // Publish event
  eventBus.publish(event);
}

// ============================================================================
// Navigate Interaction Handler
// ============================================================================

export function handleNavigateInteraction(
  config: NavigateInteractionConfig,
  context: InteractionContext
): void {
  if (!config.enabled) return;

  const { sourceWidget, data, eventBus } = context;

  // Build target URL with parameters
  let targetUrl = config.target;

  if (config.parameterMapping) {
    const params = new URLSearchParams();

    for (const [paramKey, dataKey] of Object.entries(config.parameterMapping)) {
      const value = data[dataKey] ?? data;
      if (value !== undefined) {
        params.set(paramKey, String(value));
      }
    }

    // Append parameters to URL
    const separator = targetUrl.includes('?') ? '&' : '?';
    targetUrl = `${targetUrl}${separator}${params.toString()}`;
  }

  // Create navigate event
  const event: NavigateEvent = {
    sourceWidgetId: sourceWidget.id,
    type: 'navigate',
    timestamp: Date.now(),
    dashboardId: context.dashboardId,
    payload: {
      target: targetUrl,
      openInNewTab: config.openInNewTab,
      parameters: config.parameterMapping,
    },
  };

  // Publish event (listeners can handle actual navigation)
  eventBus.publish(event);

  // Perform navigation
  if (config.targetType === 'url' || config.targetType === 'external') {
    if (config.openInNewTab) {
      window.open(targetUrl, '_blank');
    } else {
      window.location.href = targetUrl;
    }
  } else if (config.targetType === 'dashboard') {
    // Dashboard navigation would be handled by the app router
    // Just publish the event for now
  }
}

// ============================================================================
// Highlight Interaction Handler
// ============================================================================

export function handleHighlightInteraction(
  config: HighlightInteractionConfig,
  context: InteractionContext
): void {
  if (!config.enabled) return;

  const { sourceWidget, data, eventBus } = context;

  // Create highlight event
  const event: HighlightEvent = {
    sourceWidgetId: sourceWidget.id,
    type: 'highlight',
    timestamp: Date.now(),
    dashboardId: context.dashboardId,
    payload: {
      dataSourceId: sourceWidget.dataSource.id,
      field: config.highlightField,
      value: data,
      targetWidgets: config.targetWidgets,
    },
  };

  // Publish event
  eventBus.publish(event);

  // Auto-clear highlight after duration
  if (config.highlightDuration && config.highlightDuration > 0) {
    setTimeout(() => {
      // Publish clear highlight event
      eventBus.publish({
        ...event,
        payload: {
          ...event.payload,
          value: null, // null value = clear highlight
        },
      });
    }, config.highlightDuration);
  }
}

// ============================================================================
// Drill-down Interaction Handler
// ============================================================================

export function handleDrillDownInteraction(
  config: DrillDownInteractionConfig,
  context: InteractionContext
): void {
  if (!config.enabled) return;

  const { sourceWidget, data, eventBus } = context;

  // Determine current drill level (would need state management in real app)
  const currentLevel = 0; // Placeholder

  // Check if we've reached max depth
  if (config.maxDepth && currentLevel >= config.maxDepth) {
    console.warn('[DrillDown] Max drill depth reached');
    return;
  }

  // Get next dimension in drill path
  const nextDimension = config.drillPath[currentLevel];

  if (!nextDimension) {
    console.warn('[DrillDown] No more dimensions in drill path');
    return;
  }

  // Create filter for drill-down
  const filter: Filter = {
    id: `drilldown-${Date.now()}`,
    field: nextDimension.dimension,
    operator: FilterOperator.EQUALS,
    value: data,
    dataType: 'string',
  };

  // Create drill-down event
  const event: DrillDownEvent = {
    sourceWidgetId: sourceWidget.id,
    type: 'drill-down',
    timestamp: Date.now(),
    dashboardId: context.dashboardId,
    payload: {
      level: currentLevel + 1,
      dimension: nextDimension.dimension,
      value: data,
      filters: [filter],
      targetWidgets: config.targetWidgets,
    },
  };

  // Publish event
  eventBus.publish(event);
}

// ============================================================================
// Selection Interaction Handler
// ============================================================================

export function handleSelectionInteraction(
  config: SelectionInteractionConfig,
  context: InteractionContext
): void {
  if (!config.enabled) return;

  const { sourceWidget, data, eventBus } = context;

  // Create selection event
  const event: SelectionEvent = {
    sourceWidgetId: sourceWidget.id,
    type: 'selection',
    timestamp: Date.now(),
    dashboardId: context.dashboardId,
    payload: {
      dataSourceId: sourceWidget.dataSource.id,
      selectedRows: Array.isArray(data) ? data : [data],
      selectedFields: !Array.isArray(data) ? data : undefined,
      targetWidgets: config.targetWidgets,
    },
  };

  // Publish event
  eventBus.publish(event);
}

// ============================================================================
// Register Default Handlers
// ============================================================================

import { interactionRegistry } from './InteractionRegistry';

/**
 * Register all built-in interaction handlers
 */
export function registerDefaultInteractionHandlers(): void {
  interactionRegistry.register({
    id: 'core.filter',
    action: 'filter',
    handler: handleFilterInteraction as any,
    priority: 100,
  });

  interactionRegistry.register({
    id: 'core.navigate',
    action: 'navigate',
    handler: handleNavigateInteraction as any,
    priority: 100,
  });

  interactionRegistry.register({
    id: 'core.highlight',
    action: 'highlight',
    handler: handleHighlightInteraction as any,
    priority: 100,
  });

  interactionRegistry.register({
    id: 'core.drill-down',
    action: 'drill-down',
    handler: handleDrillDownInteraction as any,
    priority: 100,
  });

  interactionRegistry.register({
    id: 'core.selection',
    action: 'selection',
    handler: handleSelectionInteraction as any,
    priority: 100,
  });
}
