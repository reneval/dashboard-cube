/**
 * Interaction System - Central exports
 */

// Event bus
export { ScopedEventBus } from './ScopedEventBus';

// Event bus manager
export { EventBusManager, eventBusManager } from './EventBusManager';

// Interaction registry
export { InteractionRegistry, interactionRegistry } from './InteractionRegistry';

// Built-in handlers
export {
  handleFilterInteraction,
  handleNavigateInteraction,
  handleHighlightInteraction,
  handleDrillDownInteraction,
  handleSelectionInteraction,
  registerDefaultInteractionHandlers,
} from './handlers';

// Auto-register default handlers
import { registerDefaultInteractionHandlers } from './handlers';
registerDefaultInteractionHandlers();
