import type { WidgetEvent } from './types';

type Listener = (event: WidgetEvent) => void;

export class WidgetEventBus {
  private listeners: Set<Listener> = new Set();

  publish(event: WidgetEvent): void {
    for (const listener of this.listeners) {
      try {
        listener(event);
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error('[WidgetEventBus] listener error', e);
      }
    }
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}

export const widgetEventBus = new WidgetEventBus();

