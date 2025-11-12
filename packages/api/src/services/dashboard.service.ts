import type { Dashboard } from '@dashboard/core';
import { getDBClient } from './db.service';

/**
 * Dashboard Service
 *
 * Handles CRUD operations for dashboards with PostgreSQL
 */

/**
 * Get dashboard by ID
 */
export async function getDashboardById(
  dashboardId: string,
  organizationId: string
): Promise<Dashboard | null> {
  const db = getDBClient();

  try {
    const result = await db.query(
      `SELECT * FROM dashboards WHERE id = $1 AND organization_id = $2`,
      [dashboardId, organizationId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];

    // Transform database row to Dashboard type
    const dashboard: Dashboard = {
      id: row.id,
      name: row.name,
      description: row.description,
      organizationId: row.organization_id,
      createdBy: row.created_by,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      templateId: row.template_id,
      widgets: row.widgets || [],
      layout: row.layout || [],
      globalFilters: row.global_filters || [],
      shareSettings: row.share_settings || {
        isPublic: false,
        sharedWith: [],
        allowExport: false,
        allowClone: false,
      },
      embedSettings: row.embed_settings || {
        enabled: false,
        allowedOrigins: [],
        hideControls: false,
        autoRefresh: false,
      },
      metadata: row.metadata || {},
    };

    return dashboard;
  } catch (error) {
    console.error('Error fetching dashboard:', error);
    throw error;
  }
}

/**
 * List dashboards for an organization
 */
export async function listDashboards(
  organizationId: string,
  options?: {
    limit?: number;
    offset?: number;
    search?: string;
  }
): Promise<{ dashboards: Dashboard[]; total: number }> {
  const db = getDBClient();
  const limit = options?.limit || 50;
  const offset = options?.offset || 0;

  try {
    let query = `
      SELECT * FROM dashboards
      WHERE organization_id = $1
    `;
    const params: any[] = [organizationId];

    // Add search filter
    if (options?.search) {
      query += ` AND (name ILIKE $${params.length + 1} OR description ILIKE $${params.length + 1})`;
      params.push(`%${options.search}%`);
    }

    // Add pagination
    query += ` ORDER BY updated_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await db.query(query, params);

    // Get total count
    const countResult = await db.query(
      `SELECT COUNT(*) FROM dashboards WHERE organization_id = $1`,
      [organizationId]
    );
    const total = parseInt(countResult.rows[0].count);

    const dashboards = result.rows.map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      organizationId: row.organization_id,
      createdBy: row.created_by,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      templateId: row.template_id,
      widgets: row.widgets || [],
      layout: row.layout || [],
      globalFilters: row.global_filters || [],
      shareSettings: row.share_settings || {},
      embedSettings: row.embed_settings || {},
      metadata: row.metadata || {},
    }));

    return { dashboards, total };
  } catch (error) {
    console.error('Error listing dashboards:', error);
    throw error;
  }
}

/**
 * Create a new dashboard
 */
export async function createDashboard(
  dashboard: Omit<Dashboard, 'id' | 'createdAt' | 'updatedAt'>
): Promise<Dashboard> {
  const db = getDBClient();

  try {
    const result = await db.query(
      `INSERT INTO dashboards (
        name, description, organization_id, created_by, template_id,
        widgets, layout, global_filters, share_settings, embed_settings, metadata
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *`,
      [
        dashboard.name,
        dashboard.description,
        dashboard.organizationId,
        dashboard.createdBy,
        dashboard.templateId,
        JSON.stringify(dashboard.widgets),
        JSON.stringify(dashboard.layout),
        JSON.stringify(dashboard.globalFilters),
        JSON.stringify(dashboard.shareSettings),
        JSON.stringify(dashboard.embedSettings),
        JSON.stringify(dashboard.metadata),
      ]
    );

    const row = result.rows[0];
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      organizationId: row.organization_id,
      createdBy: row.created_by,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      templateId: row.template_id,
      widgets: row.widgets,
      layout: row.layout,
      globalFilters: row.global_filters,
      shareSettings: row.share_settings,
      embedSettings: row.embed_settings,
      metadata: row.metadata,
    };
  } catch (error) {
    console.error('Error creating dashboard:', error);
    throw error;
  }
}

/**
 * Update dashboard
 */
export async function updateDashboard(
  dashboardId: string,
  organizationId: string,
  updates: Partial<Dashboard>
): Promise<Dashboard | null> {
  const db = getDBClient();

  try {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    // Build dynamic UPDATE query
    if (updates.name !== undefined) {
      fields.push(`name = $${paramIndex++}`);
      values.push(updates.name);
    }
    if (updates.description !== undefined) {
      fields.push(`description = $${paramIndex++}`);
      values.push(updates.description);
    }
    if (updates.widgets !== undefined) {
      fields.push(`widgets = $${paramIndex++}`);
      values.push(JSON.stringify(updates.widgets));
    }
    if (updates.layout !== undefined) {
      fields.push(`layout = $${paramIndex++}`);
      values.push(JSON.stringify(updates.layout));
    }
    if (updates.globalFilters !== undefined) {
      fields.push(`global_filters = $${paramIndex++}`);
      values.push(JSON.stringify(updates.globalFilters));
    }
    if (updates.shareSettings !== undefined) {
      fields.push(`share_settings = $${paramIndex++}`);
      values.push(JSON.stringify(updates.shareSettings));
    }
    if (updates.embedSettings !== undefined) {
      fields.push(`embed_settings = $${paramIndex++}`);
      values.push(JSON.stringify(updates.embedSettings));
    }

    fields.push(`updated_at = NOW()`);

    if (fields.length === 1) {
      // Only updated_at, nothing to update
      return getDashboardById(dashboardId, organizationId);
    }

    values.push(dashboardId, organizationId);

    const query = `
      UPDATE dashboards
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex++} AND organization_id = $${paramIndex++}
      RETURNING *
    `;

    const result = await db.query(query, values);

    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      organizationId: row.organization_id,
      createdBy: row.created_by,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      templateId: row.template_id,
      widgets: row.widgets,
      layout: row.layout,
      globalFilters: row.global_filters,
      shareSettings: row.share_settings,
      embedSettings: row.embed_settings,
      metadata: row.metadata,
    };
  } catch (error) {
    console.error('Error updating dashboard:', error);
    throw error;
  }
}

/**
 * Delete dashboard
 */
export async function deleteDashboard(
  dashboardId: string,
  organizationId: string
): Promise<boolean> {
  const db = getDBClient();

  try {
    const result = await db.query(
      `DELETE FROM dashboards WHERE id = $1 AND organization_id = $2`,
      [dashboardId, organizationId]
    );

    return result.rowCount !== null && result.rowCount > 0;
  } catch (error) {
    console.error('Error deleting dashboard:', error);
    throw error;
  }
}
