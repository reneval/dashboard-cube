/**
 * Interaction System Types
 *
 * Types for widget-to-widget interactions, events, and handlers
 */

import type { Filter } from '@dashboard/core';
import type { Widget } from './widgets';

// ============================================================================
// Event Types
// ============================================================================

/**
 * Base event interface
 */
export interface BaseWidgetEvent {
  sourceWidgetId: string;
  dashboardId?: string;
  timestamp: number;
}

/**
 * Filter event - apply filters to other widgets
 */
export interface FilterEvent extends BaseWidgetEvent {
  type: 'filter';
  payload: {
    dataSourceId: string;
    filters: Filter[];
    mode: 'replace' | 'merge' | 'remove';
    targetWidgets?: string[]; // Specific widget IDs, or undefined for all
  };
}

/**
 * Navigate event - navigate to another dashboard or URL
 */
export interface NavigateEvent extends BaseWidgetEvent {
  type: 'navigate';
  payload: {
    target: string; // dashboard ID or URL
    openInNewTab?: boolean;
    parameters?: Record<string, any>;
  };
}

/**
 * Highlight event - highlight related data in other widgets
 */
export interface HighlightEvent extends BaseWidgetEvent {
  type: 'highlight';
  payload: {
    dataSourceId: string;
    field: string;
    value: any;
    targetWidgets?: string[];
  };
}

/**
 * Drill-down event - navigate to more detailed view
 */
export interface DrillDownEvent extends BaseWidgetEvent {
  type: 'drill-down';
  payload: {
    level: number;
    dimension: string;
    value: any;
    filters?: Filter[];
    targetWidgets?: string[];
  };
}

/**
 * Selection event - select data points in widget
 */
export interface SelectionEvent extends BaseWidgetEvent {
  type: 'selection';
  payload: {
    dataSourceId: string;
    selectedRows?: any[];
    selectedFields?: Record<string, any>;
    targetWidgets?: string[];
  };
}

/**
 * Custom event - extensible for custom interactions
 */
export interface CustomEvent extends BaseWidgetEvent {
  type: 'custom';
  customType: string;
  payload: Record<string, any>;
}

/**
 * Union of all event types
 */
export type WidgetEvent =
  | FilterEvent
  | NavigateEvent
  | HighlightEvent
  | DrillDownEvent
  | SelectionEvent
  | CustomEvent;

// ============================================================================
// Event Handler Types
// ============================================================================

/**
 * Event handler function
 */
export type EventHandler = (event: WidgetEvent) => void | Promise<void>;

/**
 * Event handler configuration
 */
export interface EventHandlerConfig {
  id: string;
  eventType: WidgetEvent['type'] | '*'; // '*' for all events
  handler: EventHandler;
  filter?: (event: WidgetEvent) => boolean;
  priority?: number;
}

/**
 * Event subscription
 */
export interface EventSubscription {
  id: string;
  unsubscribe: () => void;
}

// ============================================================================
// Interaction Configuration Types
// ============================================================================

/**
 * Interaction trigger types
 */
export type InteractionTrigger = 'click' | 'dblclick' | 'hover' | 'select' | 'contextmenu' | 'custom';

/**
 * Base interaction configuration
 */
export interface BaseInteractionConfig {
  id: string;
  trigger: InteractionTrigger;
  enabled?: boolean;
  debounce?: number; // milliseconds
  throttle?: number; // milliseconds
}

/**
 * Filter interaction configuration
 */
export interface FilterInteractionConfig extends BaseInteractionConfig {
  action: 'filter';
  targetWidgets?: string[]; // Undefined = all widgets with same data source
  filterField: string;
  filterOperator?: 'equals' | 'in' | 'contains' | 'custom';
  mode: 'replace' | 'merge' | 'remove';
  valueMapping?: Record<string, any>; // Map clicked value to filter value
}

/**
 * Navigate interaction configuration
 */
export interface NavigateInteractionConfig extends BaseInteractionConfig {
  action: 'navigate';
  targetType: 'dashboard' | 'url' | 'external';
  target: string;
  openInNewTab?: boolean;
  parameterMapping?: Record<string, string>; // Map widget data to URL parameters
}

/**
 * Highlight interaction configuration
 */
export interface HighlightInteractionConfig extends BaseInteractionConfig {
  action: 'highlight';
  targetWidgets?: string[];
  highlightField: string;
  highlightDuration?: number; // milliseconds, 0 = until next interaction
}

/**
 * Drill-down interaction configuration
 */
export interface DrillDownInteractionConfig extends BaseInteractionConfig {
  action: 'drill-down';
  targetWidgets?: string[];
  drillPath: Array<{
    dimension: string;
    title?: string;
  }>;
  maxDepth?: number;
}

/**
 * Selection interaction configuration
 */
export interface SelectionInteractionConfig extends BaseInteractionConfig {
  action: 'selection';
  targetWidgets?: string[];
  selectionMode: 'single' | 'multiple' | 'range';
  allowDeselect?: boolean;
}

/**
 * Custom interaction configuration
 */
export interface CustomInteractionConfig extends BaseInteractionConfig {
  action: 'custom';
  customAction: string;
  config?: Record<string, any>;
}

/**
 * Union of all interaction configurations
 */
export type InteractionConfig =
  | FilterInteractionConfig
  | NavigateInteractionConfig
  | HighlightInteractionConfig
  | DrillDownInteractionConfig
  | SelectionInteractionConfig
  | CustomInteractionConfig;

// ============================================================================
// Event Bus Types
// ============================================================================

/**
 * Event bus configuration
 */
export interface EventBusConfig {
  maxListeners?: number;
  warnOnMaxListeners?: boolean;
  enableLogging?: boolean;
  logLevel?: 'debug' | 'info' | 'warn' | 'error';
}

/**
 * Event bus interface
 */
export interface EventBus {
  /**
   * Publish an event
   */
  publish(event: WidgetEvent): void;

  /**
   * Subscribe to events
   */
  subscribe(handler: EventHandler, options?: SubscriptionOptions): EventSubscription;

  /**
   * Unsubscribe from events
   */
  unsubscribe(subscriptionId: string): void;

  /**
   * Clear all subscriptions
   */
  clear(): void;

  /**
   * Get active subscription count
   */
  getSubscriptionCount(): number;

  /**
   * Get event history (if enabled)
   */
  getHistory?(): WidgetEvent[];
}

/**
 * Subscription options
 */
export interface SubscriptionOptions {
  /**
   * Filter events by type
   */
  eventType?: WidgetEvent['type'] | WidgetEvent['type'][];

  /**
   * Filter events by source widget
   */
  sourceWidgetId?: string | string[];

  /**
   * Filter events by dashboard
   */
  dashboardId?: string;

  /**
   * Custom filter function
   */
  filter?: (event: WidgetEvent) => boolean;

  /**
   * Priority (higher = executed first)
   */
  priority?: number;

  /**
   * Only receive once, then auto-unsubscribe
   */
  once?: boolean;
}

// ============================================================================
// Scoped Event Bus Types
// ============================================================================

/**
 * Scoped event bus for dashboard-level event isolation
 */
export interface ScopedEventBus extends EventBus {
  /**
   * Get the scope (dashboard ID)
   */
  getScope(): string;

  /**
   * Create a child scope
   */
  createChildScope?(scopeId: string): ScopedEventBus;
}

/**
 * Event bus manager for managing multiple scopes
 */
export interface EventBusManager {
  /**
   * Get or create event bus for a dashboard
   */
  getBus(dashboardId: string): ScopedEventBus;

  /**
   * Remove event bus for a dashboard
   */
  removeBus(dashboardId: string): void;

  /**
   * Get all active buses
   */
  getAllBuses(): Map<string, ScopedEventBus>;

  /**
   * Clear all buses
   */
  clearAll(): void;
}

// ============================================================================
// Interaction Context Types
// ============================================================================

/**
 * Context passed to interaction handlers
 */
export interface InteractionContext {
  /**
   * Source widget
   */
  sourceWidget: Widget;

  /**
   * Original DOM event (if triggered by user interaction)
   */
  originalEvent?: Event;

  /**
   * Data that triggered the interaction
   */
  data: any;

  /**
   * Event bus for publishing follow-up events
   */
  eventBus: EventBus;

  /**
   * Cancel the interaction
   */
  cancel: () => void;

  /**
   * Mark as handled to prevent further propagation
   */
  stopPropagation: () => void;
}

/**
 * Interaction handler with context
 */
export type InteractionHandler = (
  interaction: InteractionConfig,
  context: InteractionContext
) => void | Promise<void>;

// ============================================================================
// Interaction Registry Types
// ============================================================================

/**
 * Registered interaction handler
 */
export interface RegisteredInteractionHandler {
  id: string;
  action: InteractionConfig['action'];
  handler: InteractionHandler;
  priority?: number;
}

/**
 * Interaction registry for registering custom interaction handlers
 */
export interface InteractionRegistry {
  /**
   * Register an interaction handler
   */
  register(handler: RegisteredInteractionHandler): void;

  /**
   * Unregister an interaction handler
   */
  unregister(handlerId: string): void;

  /**
   * Get handler for an interaction action
   */
  getHandler(action: string): InteractionHandler | undefined;

  /**
   * Get all registered handlers
   */
  getAllHandlers(): RegisteredInteractionHandler[];
}

// ============================================================================
// Built-in Interaction Handlers
// ============================================================================

/**
 * Filter interaction handler
 */
export type FilterInteractionHandler = (
  config: FilterInteractionConfig,
  context: InteractionContext
) => void;

/**
 * Navigate interaction handler
 */
export type NavigateInteractionHandler = (
  config: NavigateInteractionConfig,
  context: InteractionContext
) => void;

/**
 * Highlight interaction handler
 */
export type HighlightInteractionHandler = (
  config: HighlightInteractionConfig,
  context: InteractionContext
) => void;

/**
 * Drill-down interaction handler
 */
export type DrillDownInteractionHandler = (
  config: DrillDownInteractionConfig,
  context: InteractionContext
) => void;

/**
 * Selection interaction handler
 */
export type SelectionInteractionHandler = (
  config: SelectionInteractionConfig,
  context: InteractionContext
) => void;
