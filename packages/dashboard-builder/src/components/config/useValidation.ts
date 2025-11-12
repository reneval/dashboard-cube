import { useMemo } from 'react';
import type { Widget } from '@dashboard/core';
import { validateWidget, getSectionErrorCount, type ValidationResult } from './validation/validators';

/**
 * useValidation - Consolidated validation hook
 *
 * Provides validation results for the entire widget configuration
 * and per-section error counts. Used by both ModalLayout and ConfigForm.
 */

export interface UseValidationResult {
  /** Validation results by section */
  validation: ValidationResult;
  /** Flattened array of all errors */
  allErrors: string[];
  /** Get error count for a specific section */
  getSectionErrors: (sectionId: string) => number;
}

export function useValidation(widget: Partial<Widget>): UseValidationResult {
  // Run full widget validation
  const validation = useMemo(() => validateWidget(widget), [widget]);

  // Flatten all errors into single array
  const allErrors = useMemo(
    () => Object.values(validation).flat(),
    [validation]
  );

  // Helper to get error count for a section
  const getSectionErrors = (sectionId: string) => {
    return getSectionErrorCount(widget, sectionId as any);
  };

  return {
    validation,
    allErrors,
    getSectionErrors,
  };
}
