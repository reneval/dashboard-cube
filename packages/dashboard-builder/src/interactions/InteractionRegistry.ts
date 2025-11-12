/**
 * Interaction Registry
 *
 * Registry for interaction handlers
 */

import type {
  InteractionRegistry as IInteractionRegistry,
  RegisteredInteractionHandler,
  InteractionHandler,
} from '../types/interactions';

/**
 * Interaction Registry Implementation
 *
 * Manages registration and resolution of interaction handlers
 *
 * @example
 * ```typescript
 * const registry = new InteractionRegistry();
 *
 * // Register a handler
 * registry.register({
 *   id: 'filter-handler',
 *   action: 'filter',
 *   handler: (interaction, context) => {
 *     // Handle filter interaction
 *   }
 * });
 *
 * // Get handler
 * const handler = registry.getHandler('filter');
 * ```
 */
export class InteractionRegistry implements IInteractionRegistry {
  private handlers = new Map<string, RegisteredInteractionHandler>();

  /**
   * Register an interaction handler
   */
  register(handler: RegisteredInteractionHandler): void {
    if (this.handlers.has(handler.id)) {
      console.warn(`[InteractionRegistry] Handler "${handler.id}" already registered`);
      return;
    }

    this.handlers.set(handler.id, handler);
  }

  /**
   * Unregister an interaction handler
   */
  unregister(handlerId: string): void {
    this.handlers.delete(handlerId);
  }

  /**
   * Get handler for an interaction action
   */
  getHandler(action: string): InteractionHandler | undefined {
    // Find handlers for this action, sorted by priority
    const matches = Array.from(this.handlers.values())
      .filter((h) => h.action === action)
      .sort((a, b) => (b.priority || 0) - (a.priority || 0));

    return matches[0]?.handler;
  }

  /**
   * Get all registered handlers
   */
  getAllHandlers(): RegisteredInteractionHandler[] {
    return Array.from(this.handlers.values());
  }

  /**
   * Clear all handlers
   */
  clear(): void {
    this.handlers.clear();
  }
}

/**
 * Singleton instance
 */
export const interactionRegistry = new InteractionRegistry();
