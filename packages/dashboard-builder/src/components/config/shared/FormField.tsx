import React from 'react';
import { cn } from '../../../utils/cn';

/**
 * FormField - Reusable form field wrapper with label, error message, and help text
 *
 * Enhanced with:
 * - Consistent spacing (space-y-1.5 pattern)
 * - Optional badge for field status
 * - Better error styling with icon
 * - Improved accessibility with ARIA attributes
 *
 * @example
 * <FormField label="Widget Title" error={errors.title} helpText="Give your widget a descriptive name">
 *   <Input type="text" value={title} onChange={e => setTitle(e.target.value)} />
 * </FormField>
 */

export interface FormFieldProps {
  label?: string;
  error?: string;
  warning?: string;
  success?: string;
  helpText?: string;
  required?: boolean;
  optional?: boolean;
  className?: string;
  children: React.ReactNode;
  htmlFor?: string;
  id?: string;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  error,
  warning,
  success,
  helpText,
  required = false,
  optional = false,
  className,
  children,
  htmlFor,
  id,
}) => {
  // Generate a unique ID if not provided
  const fieldId = id || htmlFor || React.useId();

  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label
          htmlFor={fieldId}
          className="block text-sm font-medium text-foreground"
        >
          {label}
          {required && (
            <span className="text-destructive ml-1" aria-label="required">
              *
            </span>
          )}
          {optional && !required && (
            <span className="text-muted-foreground text-xs font-normal ml-1.5">
              (optional)
            </span>
          )}
        </label>
      )}

      <div className="form-field-input">
        {React.Children.map(children, (child) => {
          if (React.isValidElement(child)) {
            // Pass validation state and ID to input components
            return React.cloneElement(child, {
              ...child.props,
              id: child.props.id || fieldId,
              error: error ? true : child.props.error,
              'aria-invalid': error ? true : undefined,
              'aria-describedby': error
                ? `${fieldId}-error`
                : warning
                ? `${fieldId}-warning`
                : success
                ? `${fieldId}-success`
                : helpText
                ? `${fieldId}-help`
                : undefined,
            } as any);
          }
          return child;
        })}
      </div>

      {/* Error message */}
      {error && (
        <div
          id={`${fieldId}-error`}
          className="text-xs text-red-600 dark:text-red-400 mt-1.5 flex items-center gap-1.5 animate-in slide-in-from-top-2 fade-in duration-200"
          role="alert"
        >
          <svg
            className="w-3.5 h-3.5 flex-shrink-0"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
              clipRule="evenodd"
            />
          </svg>
          <span>{error}</span>
        </div>
      )}

      {/* Warning message */}
      {warning && !error && (
        <div
          id={`${fieldId}-warning`}
          className="text-xs text-yellow-600 dark:text-yellow-400 mt-1.5 flex items-center gap-1.5 animate-in slide-in-from-top-2 fade-in duration-200"
          role="alert"
          aria-live="polite"
        >
          <svg
            className="w-3.5 h-3.5 flex-shrink-0"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
          <span>{warning}</span>
        </div>
      )}

      {/* Success message */}
      {success && !error && !warning && (
        <div
          id={`${fieldId}-success`}
          className="text-xs text-green-600 dark:text-green-400 mt-1.5 flex items-center gap-1.5 animate-in slide-in-from-top-2 fade-in duration-200"
          role="status"
        >
          <svg
            className="w-3.5 h-3.5 flex-shrink-0"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
              clipRule="evenodd"
            />
          </svg>
          <span>{success}</span>
        </div>
      )}

      {/* Help text */}
      {helpText && !error && !warning && !success && (
        <div
          id={`${fieldId}-help`}
          className="text-xs text-muted-foreground mt-1.5"
        >
          {helpText}
        </div>
      )}
    </div>
  );
};
