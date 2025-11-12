/**
 * Scoped Event Bus
 *
 * Event bus with dashboard-level scoping to prevent event leakage
 */

import type {
  WidgetEvent,
  EventHandler,
  EventBus,
  ScopedEventBus as IScopedEventBus,
  SubscriptionOptions,
  EventSubscription,
  EventBusConfig,
} from '../types/interactions';

/**
 * Default event bus configuration
 */
const DEFAULT_CONFIG: Required<EventBusConfig> = {
  maxListeners: 100,
  warnOnMaxListeners: true,
  enableLogging: false,
  logLevel: 'warn',
};

/**
 * Subscription entry
 */
interface SubscriptionEntry {
  id: string;
  handler: EventHandler;
  options?: SubscriptionOptions;
  priority: number;
}

/**
 * Scoped Event Bus Implementation
 *
 * Features:
 * - Dashboard-level event scoping
 * - Event filtering by type, source, etc.
 * - Priority-based handler execution
 * - Once-only subscriptions
 * - Event history (optional)
 * - Max listener warnings
 *
 * @example
 * ```typescript
 * const bus = new ScopedEventBus('dashboard-123');
 *
 * // Subscribe to filter events
 * const unsub = bus.subscribe((event) => {
 *   if (event.type === 'filter') {
 *     console.log('Filter applied:', event.payload);
 *   }
 * }, { eventType: 'filter' });
 *
 * // Publish event
 * bus.publish({
 *   sourceWidgetId: 'widget-1',
 *   type: 'filter',
 *   timestamp: Date.now(),
 *   payload: { dataSourceId: 'db-1', filters: [], mode: 'replace' }
 * });
 * ```
 */
export class ScopedEventBus implements IScopedEventBus {
  private scope: string;
  private config: Required<EventBusConfig>;
  private subscriptions = new Map<string, SubscriptionEntry>();
  private history: WidgetEvent[] = [];
  private subscriptionCounter = 0;

  constructor(scope: string, config?: EventBusConfig) {
    this.scope = scope;
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Get the scope (dashboard ID)
   */
  getScope(): string {
    return this.scope;
  }

  /**
   * Publish an event
   */
  publish(event: WidgetEvent): void {
    // Add dashboard ID to event
    const scopedEvent = {
      ...event,
      dashboardId: this.scope,
      timestamp: event.timestamp || Date.now(),
    };

    // Log if enabled
    if (this.config.enableLogging && this.config.logLevel === 'debug') {
      console.log(`[ScopedEventBus:${this.scope}] Publishing event:`, scopedEvent);
    }

    // Store in history
    if (this.history.length >= 100) {
      this.history.shift(); // Keep only last 100 events
    }
    this.history.push(scopedEvent);

    // Get sorted subscriptions (by priority, descending)
    const sortedSubs = Array.from(this.subscriptions.values()).sort(
      (a, b) => b.priority - a.priority
    );

    // Execute handlers
    for (const sub of sortedSubs) {
      // Check if handler should be called
      if (!this.shouldExecuteHandler(scopedEvent, sub.options)) {
        continue;
      }

      try {
        sub.handler(scopedEvent);
      } catch (error) {
        if (this.config.enableLogging) {
          console.error(
            `[ScopedEventBus:${this.scope}] Handler error:`,
            error
          );
        }
      }

      // Remove if once-only
      if (sub.options?.once) {
        this.subscriptions.delete(sub.id);
      }
    }
  }

  /**
   * Subscribe to events
   */
  subscribe(handler: EventHandler, options?: SubscriptionOptions): EventSubscription {
    // Check max listeners
    if (
      this.subscriptions.size >= this.config.maxListeners &&
      this.config.warnOnMaxListeners
    ) {
      console.warn(
        `[ScopedEventBus:${this.scope}] Max listeners (${this.config.maxListeners}) reached`
      );
    }

    // Generate subscription ID
    const id = `sub-${++this.subscriptionCounter}-${Date.now()}`;

    // Create subscription entry
    const entry: SubscriptionEntry = {
      id,
      handler,
      options,
      priority: options?.priority || 0,
    };

    this.subscriptions.set(id, entry);

    // Return subscription object
    return {
      id,
      unsubscribe: () => this.unsubscribe(id),
    };
  }

  /**
   * Unsubscribe from events
   */
  unsubscribe(subscriptionId: string): void {
    this.subscriptions.delete(subscriptionId);
  }

  /**
   * Clear all subscriptions
   */
  clear(): void {
    this.subscriptions.clear();
    this.history = [];
  }

  /**
   * Get active subscription count
   */
  getSubscriptionCount(): number {
    return this.subscriptions.size;
  }

  /**
   * Get event history
   */
  getHistory(): WidgetEvent[] {
    return [...this.history];
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  /**
   * Check if handler should be executed for event
   */
  private shouldExecuteHandler(
    event: WidgetEvent,
    options?: SubscriptionOptions
  ): boolean {
    if (!options) return true;

    // Filter by event type
    if (options.eventType) {
      const types = Array.isArray(options.eventType)
        ? options.eventType
        : [options.eventType];

      if (!types.includes(event.type)) {
        return false;
      }
    }

    // Filter by source widget
    if (options.sourceWidgetId) {
      const sources = Array.isArray(options.sourceWidgetId)
        ? options.sourceWidgetId
        : [options.sourceWidgetId];

      if (!sources.includes(event.sourceWidgetId)) {
        return false;
      }
    }

    // Filter by dashboard
    if (options.dashboardId && event.dashboardId !== options.dashboardId) {
      return false;
    }

    // Custom filter
    if (options.filter && !options.filter(event)) {
      return false;
    }

    return true;
  }
}
