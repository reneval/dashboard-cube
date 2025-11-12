import type { DataContext, QueryResult } from '@dashboard/core';

export interface AccessCheckResult {
  hasAccess: boolean;
  missingAttributes: string[];
}

export interface FieldMaskPolicy {
  shouldMask: (field: string, ctx: DataContext) => boolean;
}

// Basic, replaceable ABAC check
export function checkAccess(
  requiredAttributes: string[] | undefined,
  ctx: DataContext
): AccessCheckResult {
  const userAttrs = ctx.attributes || {};
  const required = requiredAttributes || [];
  const missing = required.filter((attr) => !userAttrs[attr]);

  return {
    hasAccess: missing.length === 0,
    missingAttributes: missing,
  };
}

// Default field-mask policy demonstrating separation of concerns
export const defaultFieldMaskPolicy: FieldMaskPolicy = {
  shouldMask: (field, ctx) => {
    const canViewSensitive = Boolean((ctx.attributes as any)?.viewSensitive);
    if (canViewSensitive) return false;
    return ['email', 'phone', 'ssn'].includes(field);
  },
};

export function applyFieldMask(
  result: QueryResult,
  ctx: DataContext,
  policy: FieldMaskPolicy = defaultFieldMaskPolicy
): QueryResult {
  const masked = result.data.map((row) => {
    const copy: Record<string, unknown> = { ...row };
    for (const key of Object.keys(copy)) {
      if (policy.shouldMask(key, ctx)) {
        copy[key] = '***';
      }
    }
    return copy;
  });

  return { ...result, data: masked };
}

