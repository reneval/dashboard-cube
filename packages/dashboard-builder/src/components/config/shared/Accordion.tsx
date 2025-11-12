import React from 'react';

/**
 * Accordion - Collapsible section component
 *
 * Supports dropdowns and other absolutely positioned elements by avoiding overflow-hidden.
 * Now controlled externally for better state management in forms.
 *
 * @example
 * <Accordion
 *   title="Advanced Options"
 *   isOpen={isOpen}
 *   onToggle={() => setIsOpen(!isOpen)}
 * >
 *   <div>Advanced configuration content...</div>
 * </Accordion>
 */

export interface AccordionProps {
  title: string | React.ReactNode;
  children: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  variant?: 'default' | 'error' | 'success';
  className?: string;
}

export const Accordion: React.FC<AccordionProps> = ({
  title,
  children,
  isOpen,
  onToggle,
  variant = 'default',
  className = '',
}) => {
  const variantStyles = {
    default: 'border-border',
    error: 'border-red-300 bg-red-50/50',
    success: 'border-green-300 bg-green-50/50',
  };

  return (
    <div className={`accordion border rounded-lg ${variantStyles[variant]} ${className}`}>
      {/* Accordion Header */}
      <button
        type="button"
        onClick={onToggle}
        className={`
          w-full px-4 py-3 text-left flex items-center justify-between
          bg-muted/30 hover:bg-muted/60 transition-all duration-200
          ${isOpen ? 'rounded-t-lg' : 'rounded-lg'}
        `}
        aria-expanded={isOpen}
        aria-controls={typeof title === 'string' ? `accordion-content-${title}` : undefined}
      >
        {typeof title === 'string' ? (
          <span className="font-medium text-foreground">{title}</span>
        ) : (
          title
        )}
        <span className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}>
          ▼
        </span>
      </button>

      {/* Accordion Content - NO overflow-hidden to allow dropdowns */}
      {isOpen && (
        <div
          id={typeof title === 'string' ? `accordion-content-${title}` : undefined}
          className="bg-background animate-in fade-in slide-in-from-top-2 duration-200"
        >
          {children}
        </div>
      )}
    </div>
  );
};
