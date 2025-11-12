import React from 'react';
import { cn } from '../../../utils/cn';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info' | 'secondary';
  size?: 'sm' | 'md';
  children: React.ReactNode;
}

/**
 * Badge - Status indicator component
 *
 * Variants:
 * - default: Blue, for general information
 * - success: Green, for positive states
 * - warning: Yellow/Orange, for cautionary states
 * - error: Red, for error/destructive states
 * - info: Light blue, for informational
 * - secondary: Gray, for secondary information
 *
 * Sizes:
 * - sm: Compact for inline text
 * - md: Default size
 */
export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ variant = 'default', size = 'md', className, children, ...props }, ref) => {
    const baseStyles =
      'inline-flex items-center justify-center rounded-full font-medium transition-colors';

    const variants = {
      default:
        'bg-primary/10 text-primary border border-primary/20',
      success:
        'bg-green-500/10 text-green-700 dark:text-green-400 border border-green-500/20',
      warning:
        'bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20',
      error:
        'bg-destructive/10 text-destructive border border-destructive/20',
      info:
        'bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20',
      secondary:
        'bg-secondary text-secondary-foreground border border-border',
    };

    const sizes = {
      sm: 'px-2 py-0.5 text-xs',
      md: 'px-2.5 py-1 text-sm',
    };

    return (
      <span
        ref={ref}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {children}
      </span>
    );
  }
);

Badge.displayName = 'Badge';

/**
 * DotBadge - Small dot indicator for notifications or status
 */
export interface DotBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info';
}

export const DotBadge = React.forwardRef<HTMLSpanElement, DotBadgeProps>(
  ({ variant = 'default', className, ...props }, ref) => {
    const variants = {
      default: 'bg-primary',
      success: 'bg-green-500',
      warning: 'bg-amber-500',
      error: 'bg-destructive',
      info: 'bg-blue-500',
    };

    return (
      <span
        ref={ref}
        className={cn(
          'inline-block w-2 h-2 rounded-full',
          variants[variant],
          className
        )}
        {...props}
      />
    );
  }
);

DotBadge.displayName = 'DotBadge';
