// Validation Utilities

import type { Dashboard, Widget, Filter } from '../types';

export function validateDashboard(dashboard: Partial<Dashboard>): string[] {
  const errors: string[] = [];

  if (!dashboard.name || dashboard.name.trim().length === 0) {
    errors.push('Dashboard name is required');
  }

  if (!dashboard.organizationId) {
    errors.push('Organization ID is required');
  }

  if (dashboard.widgets && !Array.isArray(dashboard.widgets)) {
    errors.push('Widgets must be an array');
  }

  return errors;
}

export function validateWidget(widget: Partial<Widget>): string[] {
  const errors: string[] = [];

  if (!widget.title || widget.title.trim().length === 0) {
    errors.push('Widget title is required');
  }

  if (!widget.type) {
    errors.push('Widget type is required');
  }

  if (widget.type && !['chart', 'table', 'metric', 'filter'].includes(widget.type)) {
    errors.push('Invalid widget type');
  }

  return errors;
}

export function validateFilter(filter: Partial<Filter>): string[] {
  const errors: string[] = [];

  if (!filter.field) {
    errors.push('Filter field is required');
  }

  if (!filter.operator) {
    errors.push('Filter operator is required');
  }

  if (filter.value === undefined || filter.value === null) {
    if (filter.operator !== 'is_null' && filter.operator !== 'is_not_null') {
      errors.push('Filter value is required');
    }
  }

  return errors;
}

export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}
