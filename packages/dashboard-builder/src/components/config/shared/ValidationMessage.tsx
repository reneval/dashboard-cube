import React from 'react';
import { cn } from '../../../utils/cn';

/**
 * ValidationMessage - Inline validation feedback component
 *
 * Features:
 * - Error, warning, success, and info states
 * - Smooth slide-in animation
 * - Icon with message
 * - Accessible with ARIA attributes
 *
 * @example
 * <ValidationMessage
 *   type="error"
 *   message="Title is required"
 * />
 */

export type ValidationMessageType = 'error' | 'warning' | 'success' | 'info';

export interface ValidationMessageProps {
  type: ValidationMessageType;
  message: string;
  className?: string;
}

export const ValidationMessage: React.FC<ValidationMessageProps> = ({
  type,
  message,
  className,
}) => {
  const getStyles = () => {
    switch (type) {
      case 'error':
        return {
          container: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800',
          icon: 'text-red-600 dark:text-red-400',
        };
      case 'warning':
        return {
          container: 'text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800',
          icon: 'text-yellow-600 dark:text-yellow-400',
        };
      case 'success':
        return {
          container: 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800',
          icon: 'text-green-600 dark:text-green-400',
        };
      case 'info':
        return {
          container: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800',
          icon: 'text-blue-600 dark:text-blue-400',
        };
    }
  };

  const getIcon = () => {
    switch (type) {
      case 'error':
        return (
          <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
              clipRule="evenodd"
            />
          </svg>
        );
      case 'warning':
        return (
          <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
        );
      case 'success':
        return (
          <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
              clipRule="evenodd"
            />
          </svg>
        );
      case 'info':
        return (
          <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
              clipRule="evenodd"
            />
          </svg>
        );
    }
  };

  const styles = getStyles();

  return (
    <div
      role="alert"
      aria-live={type === 'error' ? 'assertive' : 'polite'}
      className={cn(
        'flex items-start gap-2 p-2.5 text-xs border rounded-lg',
        'animate-in slide-in-from-top-2 fade-in duration-200',
        styles.container,
        className
      )}
    >
      <div className={styles.icon}>
        {getIcon()}
      </div>
      <span className="flex-1 leading-relaxed">{message}</span>
    </div>
  );
};

/**
 * ValidationSummary - Summary of all validation messages
 *
 * @example
 * <ValidationSummary
 *   errors={['Title is required', 'Invalid email']}
 *   warnings={['Title is too long']}
 * />
 */

export interface ValidationSummaryProps {
  errors?: string[];
  warnings?: string[];
  className?: string;
}

export const ValidationSummary: React.FC<ValidationSummaryProps> = ({
  errors = [],
  warnings = [],
  className,
}) => {
  if (errors.length === 0 && warnings.length === 0) {
    return null;
  }

  return (
    <div className={cn('space-y-2', className)}>
      {errors.length > 0 && (
        <div className="space-y-1.5">
          {errors.map((error, index) => (
            <ValidationMessage
              key={`error-${index}`}
              type="error"
              message={error}
            />
          ))}
        </div>
      )}
      {warnings.length > 0 && (
        <div className="space-y-1.5">
          {warnings.map((warning, index) => (
            <ValidationMessage
              key={`warning-${index}`}
              type="warning"
              message={warning}
            />
          ))}
        </div>
      )}
    </div>
  );
};
