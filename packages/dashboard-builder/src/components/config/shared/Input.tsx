import React from 'react';
import { cn } from '../../../utils/cn';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
  prefixIcon?: React.ReactNode;
  suffixIcon?: React.ReactNode;
  fullWidth?: boolean;
}

/**
 * Input - Unified input component with consistent styling
 *
 * Features:
 * - Error state styling
 * - Disabled state
 * - Prefix/suffix icons
 * - Focus states with ring
 * - Full width option
 *
 * Types supported: text, number, email, password, etc.
 */
export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    { error, prefixIcon, suffixIcon, fullWidth = false, className, disabled, ...props },
    ref
  ) => {
    const baseStyles =
      'flex h-10 rounded-lg border bg-background px-3 py-2 text-sm transition-all duration-200 file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground hover:border-ring/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-ring disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border';

    const errorStyles = error
      ? 'border-destructive focus-visible:ring-destructive hover:border-destructive/70'
      : 'border-border';

    const widthStyles = fullWidth ? 'w-full' : '';

    // If we have icons, wrap in a container
    if (prefixIcon || suffixIcon) {
      return (
        <div
          className={cn(
            'relative inline-flex items-center',
            fullWidth && 'w-full',
            disabled && 'opacity-50 cursor-not-allowed'
          )}
        >
          {prefixIcon && (
            <div className="absolute left-3 flex items-center pointer-events-none text-muted-foreground transition-colors duration-200 peer-focus:text-foreground">
              {prefixIcon}
            </div>
          )}
          <input
            ref={ref}
            className={cn(
              'peer',
              baseStyles,
              errorStyles,
              widthStyles,
              prefixIcon && 'pl-10',
              suffixIcon && 'pr-10',
              className
            )}
            disabled={disabled}
            {...props}
          />
          {suffixIcon && (
            <div className="absolute right-3 flex items-center pointer-events-none text-muted-foreground transition-colors duration-200 peer-focus:text-foreground">
              {suffixIcon}
            </div>
          )}
        </div>
      );
    }

    return (
      <input
        ref={ref}
        className={cn(baseStyles, errorStyles, widthStyles, className)}
        disabled={disabled}
        {...props}
      />
    );
  }
);

Input.displayName = 'Input';

/**
 * Textarea - Multiline text input variant
 */
export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
  fullWidth?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ error, fullWidth = false, className, disabled, ...props }, ref) => {
    const baseStyles =
      'flex min-h-[80px] rounded-lg border bg-background px-3 py-2 text-sm transition-all duration-200 placeholder:text-muted-foreground hover:border-ring/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-ring disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border resize-vertical';

    const errorStyles = error
      ? 'border-destructive focus-visible:ring-destructive hover:border-destructive/70'
      : 'border-border';

    const widthStyles = fullWidth ? 'w-full' : '';

    return (
      <textarea
        ref={ref}
        className={cn(baseStyles, errorStyles, widthStyles, className)}
        disabled={disabled}
        {...props}
      />
    );
  }
);

Textarea.displayName = 'Textarea';
