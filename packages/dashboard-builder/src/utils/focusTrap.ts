/**
 * Focus Trap Utility
 *
 * Traps keyboard focus within a modal or dialog to improve accessibility.
 * Prevents focus from leaving the modal when using Tab/Shift+Tab.
 */

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export interface FocusTrapOptions {
  initialFocusSelector?: string;
  returnFocusOnDeactivate?: boolean;
}

export class FocusTrap {
  private element: HTMLElement;
  private previousActiveElement: Element | null = null;
  private options: FocusTrapOptions;
  private isActive = false;

  constructor(element: HTMLElement, options: FocusTrapOptions = {}) {
    this.element = element;
    this.options = {
      returnFocusOnDeactivate: true,
      ...options,
    };
  }

  /**
   * Get all focusable elements within the trap container
   */
  private getFocusableElements(): HTMLElement[] {
    return Array.from(
      this.element.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
    ).filter(el => {
      // Filter out hidden elements
      return el.offsetParent !== null;
    });
  }

  /**
   * Handle keyboard events to trap focus
   */
  private handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Tab' || !this.isActive) {
      return;
    }

    const focusableElements = this.getFocusableElements();
    if (focusableElements.length === 0) {
      event.preventDefault();
      return;
    }

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    // Shift+Tab on first element - wrap to last
    if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault();
      lastElement.focus();
      return;
    }

    // Tab on last element - wrap to first
    if (!event.shiftKey && document.activeElement === lastElement) {
      event.preventDefault();
      firstElement.focus();
      return;
    }
  };

  /**
   * Activate the focus trap
   */
  activate(): void {
    if (this.isActive) {
      return;
    }

    // Store the currently focused element to restore later
    this.previousActiveElement = document.activeElement;

    // Add keyboard event listener
    document.addEventListener('keydown', this.handleKeyDown);

    // Set initial focus
    const focusableElements = this.getFocusableElements();
    if (focusableElements.length > 0) {
      if (this.options.initialFocusSelector) {
        const initialElement = this.element.querySelector<HTMLElement>(
          this.options.initialFocusSelector
        );
        if (initialElement) {
          initialElement.focus();
        } else {
          focusableElements[0].focus();
        }
      } else {
        focusableElements[0].focus();
      }
    }

    this.isActive = true;
  }

  /**
   * Deactivate the focus trap
   */
  deactivate(): void {
    if (!this.isActive) {
      return;
    }

    // Remove keyboard event listener
    document.removeEventListener('keydown', this.handleKeyDown);

    // Return focus to previous element
    if (
      this.options.returnFocusOnDeactivate &&
      this.previousActiveElement &&
      this.previousActiveElement instanceof HTMLElement
    ) {
      this.previousActiveElement.focus();
    }

    this.isActive = false;
  }

  /**
   * Check if the trap is currently active
   */
  isTrapped(): boolean {
    return this.isActive;
  }
}

/**
 * React hook for using focus trap
 *
 * @example
 * const trapRef = useFocusTrap<HTMLDivElement>(isOpen);
 * return <div ref={trapRef}>...</div>
 */
export function createFocusTrap(
  element: HTMLElement | null,
  isActive: boolean,
  options?: FocusTrapOptions
): () => void {
  if (!element) return;

  const trap = new FocusTrap(element, options);

  if (isActive) {
    // Small delay to ensure DOM is ready
    setTimeout(() => trap.activate(), 0);
  }

  // Return cleanup function
  return () => {
    trap.deactivate();
  };
}
