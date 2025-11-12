/**
 * Event Bus Manager
 *
 * Manages multiple scoped event buses for different dashboards
 */

import type { EventBusManager as IEventBusManager, ScopedEventBus, EventBusConfig } from '../types/interactions';
import { ScopedEventBus as ScopedEventBusImpl } from './ScopedEventBus';

/**
 * Event Bus Manager
 *
 * Central manager for creating and managing dashboard-scoped event buses
 *
 * Features:
 * - Automatic bus creation and cleanup
 * - Dashboard-level event isolation
 * - Global bus for cross-dashboard events
 * - Memory leak prevention
 *
 * @example
 * ```typescript
 * const manager = new EventBusManager();
 *
 * // Get bus for dashboard
 * const bus = manager.getBus('dashboard-123');
 *
 * // Subscribe to events
 * bus.subscribe((event) => console.log(event));
 *
 * // Cleanup when dashboard unmounts
 * manager.removeBus('dashboard-123');
 * ```
 */
export class EventBusManager implements IEventBusManager {
  private buses = new Map<string, ScopedEventBus>();
  private config?: EventBusConfig;

  constructor(config?: EventBusConfig) {
    this.config = config;
  }

  /**
   * Get or create event bus for a dashboard
   */
  getBus(dashboardId: string): ScopedEventBus {
    let bus = this.buses.get(dashboardId);

    if (!bus) {
      bus = new ScopedEventBusImpl(dashboardId, this.config);
      this.buses.set(dashboardId, bus);
    }

    return bus;
  }

  /**
   * Remove event bus for a dashboard
   */
  removeBus(dashboardId: string): void {
    const bus = this.buses.get(dashboardId);

    if (bus) {
      bus.clear();
      this.buses.delete(dashboardId);
    }
  }

  /**
   * Get all active buses
   */
  getAllBuses(): Map<string, ScopedEventBus> {
    return new Map(this.buses);
  }

  /**
   * Clear all buses
   */
  clearAll(): void {
    for (const bus of this.buses.values()) {
      bus.clear();
    }
    this.buses.clear();
  }

  /**
   * Get statistics about active buses
   */
  getStats() {
    const stats = {
      totalBuses: this.buses.size,
      totalSubscriptions: 0,
      busDetails: [] as Array<{
        dashboardId: string;
        subscriptions: number;
        events: number;
      }>,
    };

    for (const [dashboardId, bus] of this.buses.entries()) {
      const subscriptions = bus.getSubscriptionCount();
      const events = bus.getHistory?.()?.length || 0;

      stats.totalSubscriptions += subscriptions;
      stats.busDetails.push({
        dashboardId,
        subscriptions,
        events,
      });
    }

    return stats;
  }
}

/**
 * Singleton instance
 */
export const eventBusManager = new EventBusManager();
