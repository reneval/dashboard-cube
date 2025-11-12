import React, { useEffect, useRef, useState } from 'react';
import type { Widget } from '@dashboard/core';
import { createFocusTrap } from '../../utils/focusTrap';
import { ConfigForm } from './ConfigForm';

/**
 * WidgetConfigModal - Main configuration modal for widgets
 *
 * Features:
 * - Split-view layout (60% config / 40% preview)
 * - Tabbed interface for different configuration sections
 * - Live preview of widget changes
 * - Manual save/cancel workflow
 * - Change detection for dirty state
 *
 * @example
 * <WidgetConfigModal
 *   widget={selectedWidget}
 *   isOpen={isConfigModalOpen}
 *   onClose={() => setIsConfigModalOpen(false)}
 *   onSave={handleSaveWidget}
 * />
 */

export interface WidgetConfigModalProps {
  widget: Widget | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (widget: Widget) => void;
}

export const WidgetConfigModal: React.FC<WidgetConfigModalProps> = ({
  widget,
  isOpen,
  onClose,
  onSave,
}) => {
  // Refs for accessibility
  const modalRef = useRef<HTMLDivElement>(null);
  const triggerElementRef = useRef<HTMLElement | null>(null);

  // Preview panel state
  const [isPreviewCollapsed, setIsPreviewCollapsed] = useState(() => {
    const stored = localStorage.getItem('widgetConfigPreviewCollapsed');
    return stored === 'true';
  });

  const handleCancel = () => {
    onClose();
  };

  // Toggle preview panel and save to localStorage
  const togglePreview = () => {
    const newState = !isPreviewCollapsed;
    setIsPreviewCollapsed(newState);
    localStorage.setItem('widgetConfigPreviewCollapsed', String(newState));
  };

  // Handle keyboard shortcuts (preview toggle + esc close)
  useEffect(() => {
    const handleKeyboard = (e: KeyboardEvent) => {
      if (!isOpen) return;

      // Escape - Cancel/Close
      if (e.key === 'Escape') {
        handleCancel();
        return;
      }

      // Ctrl/Cmd + P - Toggle Preview
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        togglePreview();
        return;
      }
    };

    document.addEventListener('keydown', handleKeyboard);
    return () => document.removeEventListener('keydown', handleKeyboard);
  }, [isOpen, isPreviewCollapsed]);

  // Focus trap and focus management
  useEffect(() => {
    if (!isOpen || !modalRef.current) {
      return;
    }

    // Store the element that opened the modal to return focus to it later
    triggerElementRef.current = document.activeElement as HTMLElement;

    // Create focus trap
    const cleanup = createFocusTrap(modalRef.current, isOpen, {
      initialFocusSelector: '[data-autofocus]',
      returnFocusOnDeactivate: true,
    });

    return cleanup;
  }, [isOpen]);

  if (!isOpen || !widget) {
    return null;
  }

  return (
    <>
      {/* Modal Overlay */}
      <div
        className="fixed inset-0 bg-black/50 z-40"
        onClick={handleCancel}
      />

      {/* Modal Container */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <div
          ref={modalRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
          aria-describedby="modal-description"
          className="bg-background border border-border rounded-lg shadow-2xl w-full max-w-7xl h-[90vh] flex flex-col pointer-events-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Modal Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-background/95">
            <div className="min-w-0">
              <h2 id="modal-title" className="text-xl font-semibold text-foreground truncate">
                Configure Widget
              </h2>
              <p id="modal-description" className="text-sm text-muted-foreground mt-0.5 truncate">
                {widget.title} <span className="opacity-70">({widget.type})</span>
              </p>
            </div>
            <button
              data-autofocus
              onClick={handleCancel}
              className="p-2 hover:bg-muted rounded transition-colors"
              title="Close (Esc)"
              aria-label="Close configuration modal"
            >
              ✕
            </button>
          </div>

          {/* Modal Body - ConfigForm with integrated layout */}
          <ConfigForm
            widget={widget}
            onSave={(w) => {
              onSave(w);
              onClose();
            }}
            onCancel={handleCancel}
            isPreviewCollapsed={isPreviewCollapsed}
            onTogglePreview={togglePreview}
          />
        </div>
      </div>
    </>
  );
};
