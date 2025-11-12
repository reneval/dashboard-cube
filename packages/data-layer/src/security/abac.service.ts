import { newModel, newEnforcer, Enforcer } from 'casbin';
import type { DataContext, AccessCheckResult } from '@dashboard/core';

export class ABACService {
  private enforcer: Enforcer | null = null;
  private initialized: boolean = false;

  async initialize() {
    if (this.initialized) {
      return;
    }

    // Define the ABAC model
    const model = await newModel(`
      [request_definition]
      r = sub, obj, act, ctx

      [policy_definition]
      p = sub, obj, act, conditions

      [role_definition]
      g = _, _

      [policy_effect]
      e = some(where (p.eft == allow))

      [matchers]
      m = g(r.sub, p.sub) && r.obj == p.obj && r.act == p.act && eval(p.conditions)
    `);

    // In production, this would use a database adapter
    // For now, we'll use the memory adapter
    this.enforcer = await newEnforcer(model);

    // Add default policies
    await this.addDefaultPolicies();

    this.initialized = true;
    console.log('✓ ABAC Service initialized');
  }

  private async addDefaultPolicies() {
    if (!this.enforcer) return;

    // Organization admin can do everything within their org
    await this.enforcer.addPolicy(
      'org_admin',
      'dashboard',
      '*',
      'r.ctx.organizationId == p.ctx.organizationId'
    );

    // Team member can read dashboards in their teams
    await this.enforcer.addPolicy(
      'team_member',
      'dashboard',
      'read',
      'r.ctx.teamIds.includes(p.ctx.teamId)'
    );

    // Dashboard creator can manage their own dashboards
    await this.enforcer.addPolicy(
      'user',
      'dashboard',
      'update',
      'r.ctx.userId == p.ctx.createdBy'
    );

    await this.enforcer.addPolicy(
      'user',
      'dashboard',
      'delete',
      'r.ctx.userId == p.ctx.createdBy'
    );

    // All authenticated users can create dashboards
    await this.enforcer.addPolicy('user', 'dashboard', 'create', 'true');

    // Add role assignments (these would come from the database in production)
    await this.enforcer.addGroupingPolicy('user', 'team_member');
  }

  async checkAccess(
    context: DataContext,
    resource: string,
    action: string
  ): Promise<AccessCheckResult> {
    if (!this.enforcer || !this.initialized) {
      await this.initialize();
    }

    try {
      const allowed = await this.enforcer!.enforce(
        context.userId,
        resource,
        action,
        context
      );

      return {
        allowed,
        reason: allowed ? undefined : 'Permission denied by ABAC policy',
      };
    } catch (error) {
      console.error('ABAC check failed:', error);
      return {
        allowed: false,
        reason: 'Internal error during permission check',
      };
    }
  }

  async getDataFilters(context: DataContext): Promise<string[]> {
    const filters: string[] = [];

    // Organization filter (always applied)
    filters.push(`organization_id = '${context.organizationId}'`);

    // Team filters if user is scoped to specific teams
    if (context.teamIds && context.teamIds.length > 0) {
      const teamFilter = context.teamIds.map((id) => `'${id}'`).join(',');
      filters.push(`team_id IN (${teamFilter})`);
    }

    // Apply data scopes (row-level security)
    for (const scope of context.dataScopes || []) {
      filters.push(this.buildScopeFilter(scope));
    }

    // Apply attribute-based filters
    for (const [key, value] of Object.entries(context.attributes || {})) {
      const filter = this.buildAttributeFilter(key, value);
      if (filter) {
        filters.push(filter);
      }
    }

    return filters;
  }

  private buildScopeFilter(scope: { field: string; operator: string; value: any }): string {
    const { field, operator, value } = scope;

    switch (operator) {
      case 'equals':
        return `${field} = '${value}'`;
      case 'in':
        const values = Array.isArray(value) ? value : [value];
        return `${field} IN (${values.map((v) => `'${v}'`).join(',')})`;
      case 'greater_than':
        return `${field} > ${value}`;
      case 'less_than':
        return `${field} < ${value}`;
      default:
        return `${field} = '${value}'`;
    }
  }

  private buildAttributeFilter(key: string, value: any): string | null {
    // Map attributes to database fields
    // This is a simplified example - in production, you'd have a proper mapping
    const attributeMap: Record<string, string> = {
      region: 'region',
      department: 'department',
      sensitivity_level: 'sensitivity_level',
    };

    const field = attributeMap[key];
    if (!field) {
      return null;
    }

    if (Array.isArray(value)) {
      return `${field} IN (${value.map((v) => `'${v}'`).join(',')})`;
    }

    return `${field} = '${value}'`;
  }

  async getMaskedFields(context: DataContext): Promise<string[]> {
    const maskedFields: string[] = [];

    // Check if user has permission to view sensitive data
    const hasSensitiveAccess = context.attributes?.viewSensitive === true;

    if (!hasSensitiveAccess) {
      // Mask sensitive fields
      maskedFields.push('email', 'phone', 'ssn', 'credit_card', 'api_key');
    }

    return maskedFields;
  }

  async addPolicy(
    subject: string,
    object: string,
    action: string,
    conditions: string
  ): Promise<boolean> {
    if (!this.enforcer) {
      await this.initialize();
    }

    return await this.enforcer!.addPolicy(subject, object, action, conditions);
  }

  async removePolicy(
    subject: string,
    object: string,
    action: string
  ): Promise<boolean> {
    if (!this.enforcer) {
      await this.initialize();
    }

    return await this.enforcer!.removePolicy(subject, object, action);
  }

  async addRoleForUser(user: string, role: string): Promise<boolean> {
    if (!this.enforcer) {
      await this.initialize();
    }

    return await this.enforcer!.addGroupingPolicy(user, role);
  }

  async removeRoleForUser(user: string, role: string): Promise<boolean> {
    if (!this.enforcer) {
      await this.initialize();
    }

    return await this.enforcer!.removeGroupingPolicy(user, role);
  }
}

// Singleton instance
export const abacService = new ABACService();
