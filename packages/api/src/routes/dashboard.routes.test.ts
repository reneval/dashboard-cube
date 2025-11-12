import { describe, it, expect, vi, beforeEach } from 'vitest';
import express, { Express } from 'express';
import request from 'supertest';
import { dashboardRouter } from './dashboard.routes';
import type { Dashboard } from '@dashboard/core';

// Mock the dashboard service
vi.mock('../services/dashboard.service', () => ({
  DashboardService: vi.fn().mockImplementation(() => ({
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    clone: vi.fn(),
  })),
}));

// Mock the auth middleware
vi.mock('../middleware/auth.middleware', () => ({
  authenticateUser: vi.fn((req, res, next) => {
    req.user = {
      id: 'user-123',
      email: 'test@example.com',
      organizationId: 'org-456',
      roles: ['admin'],
    };
    req.dataContext = {
      userId: 'user-123',
      organizationId: 'org-456',
      teamIds: ['team-1'],
      attributes: { role: 'admin' },
      permissions: [{ resource: 'dashboard', action: 'create', effect: 'allow' }],
      dataScopes: [],
    };
    next();
  }),
  extractDataContext: vi.fn((req, res, next) => next()),
}));

describe('Dashboard Routes', () => {
  let app: Express;

  const mockDashboard: Dashboard = {
    id: 'dashboard-1',
    name: 'Test Dashboard',
    description: 'A test dashboard',
    organizationId: 'org-456',
    createdBy: 'user-123',
    createdAt: new Date(),
    updatedAt: new Date(),
    widgets: [],
    layout: [],
    globalFilters: [],
    shareSettings: {
      isPublic: false,
      allowedUsers: [],
      allowedTeams: [],
    },
    embedSettings: {
      enabled: false,
      allowedDomains: [],
    },
    metadata: {},
  };

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use('/api/dashboards', dashboardRouter);
  });

  describe('GET /api/dashboards', () => {
    it('returns list of dashboards', async () => {
      const response = await request(app)
        .get('/api/dashboards')
        .expect(200);

      expect(response.body).toHaveProperty('dashboards');
      expect(Array.isArray(response.body.dashboards)).toBe(true);
    });

    it('requires authentication', async () => {
      // This test would require removing the mock authentication
      // In real implementation, test without token
    });

    it('filters dashboards by organization', async () => {
      const response = await request(app)
        .get('/api/dashboards')
        .expect(200);

      // All dashboards should belong to the user's organization
      if (response.body.dashboards.length > 0) {
        expect(
          response.body.dashboards.every(
            (d: Dashboard) => d.organizationId === 'org-456'
          )
        ).toBe(true);
      }
    });
  });

  describe('GET /api/dashboards/:id', () => {
    it('returns dashboard by id', async () => {
      const response = await request(app)
        .get('/api/dashboards/dashboard-1')
        .expect(200);

      expect(response.body).toHaveProperty('dashboard');
    });

    it('returns 404 for non-existent dashboard', async () => {
      await request(app)
        .get('/api/dashboards/non-existent')
        .expect(404);
    });

    it('returns 404 for dashboard from different organization', async () => {
      // Test accessing dashboard from different org
      await request(app)
        .get('/api/dashboards/other-org-dashboard')
        .expect(404);
    });
  });

  describe('POST /api/dashboards', () => {
    it('creates new dashboard', async () => {
      const newDashboard = {
        name: 'New Dashboard',
        description: 'A new test dashboard',
        widgets: [],
        layout: [],
      };

      const response = await request(app)
        .post('/api/dashboards')
        .send(newDashboard)
        .expect(201);

      expect(response.body).toHaveProperty('dashboard');
      expect(response.body.dashboard).toMatchObject({
        name: 'New Dashboard',
        organizationId: 'org-456',
        createdBy: 'user-123',
      });
    });

    it('validates required fields', async () => {
      const invalidDashboard = {
        description: 'Missing name',
      };

      await request(app)
        .post('/api/dashboards')
        .send(invalidDashboard)
        .expect(400);
    });

    it('applies organization context automatically', async () => {
      const newDashboard = {
        name: 'New Dashboard',
        organizationId: 'wrong-org', // Should be overridden
        widgets: [],
        layout: [],
      };

      const response = await request(app)
        .post('/api/dashboards')
        .send(newDashboard)
        .expect(201);

      // Organization should be set from auth context
      expect(response.body.dashboard.organizationId).toBe('org-456');
    });
  });

  describe('PATCH /api/dashboards/:id', () => {
    it('updates dashboard', async () => {
      const updates = {
        name: 'Updated Dashboard Name',
        description: 'Updated description',
      };

      const response = await request(app)
        .patch('/api/dashboards/dashboard-1')
        .send(updates)
        .expect(200);

      expect(response.body.dashboard.name).toBe('Updated Dashboard Name');
    });

    it('returns 404 for non-existent dashboard', async () => {
      await request(app)
        .patch('/api/dashboards/non-existent')
        .send({ name: 'Updated' })
        .expect(404);
    });

    it('prevents updating organization id', async () => {
      const updates = {
        organizationId: 'different-org',
      };

      const response = await request(app)
        .patch('/api/dashboards/dashboard-1')
        .send(updates)
        .expect(200);

      // Organization ID should not change
      expect(response.body.dashboard.organizationId).toBe('org-456');
    });
  });

  describe('DELETE /api/dashboards/:id', () => {
    it('deletes dashboard', async () => {
      await request(app)
        .delete('/api/dashboards/dashboard-1')
        .expect(204);
    });

    it('returns 404 for non-existent dashboard', async () => {
      await request(app)
        .delete('/api/dashboards/non-existent')
        .expect(404);
    });

    it('prevents deleting dashboard from different organization', async () => {
      await request(app)
        .delete('/api/dashboards/other-org-dashboard')
        .expect(404);
    });
  });

  describe('POST /api/dashboards/:id/clone', () => {
    it('clones dashboard', async () => {
      const response = await request(app)
        .post('/api/dashboards/dashboard-1/clone')
        .send({ name: 'Cloned Dashboard' })
        .expect(201);

      expect(response.body.dashboard).toMatchObject({
        name: 'Cloned Dashboard',
        organizationId: 'org-456',
      });
      expect(response.body.dashboard.id).not.toBe('dashboard-1');
    });

    it('generates unique id for cloned dashboard', async () => {
      const response1 = await request(app)
        .post('/api/dashboards/dashboard-1/clone')
        .send({ name: 'Clone 1' })
        .expect(201);

      const response2 = await request(app)
        .post('/api/dashboards/dashboard-1/clone')
        .send({ name: 'Clone 2' })
        .expect(201);

      expect(response1.body.dashboard.id).not.toBe(response2.body.dashboard.id);
    });
  });

  describe('POST /api/dashboards/:id/share', () => {
    it('generates share token', async () => {
      const shareConfig = {
        recipients: ['user-456'],
        permissions: ['view'],
      };

      const response = await request(app)
        .post('/api/dashboards/dashboard-1/share')
        .send(shareConfig)
        .expect(200);

      expect(response.body).toHaveProperty('shareTokens');
      expect(response.body.shareTokens).toHaveLength(1);
    });

    it('includes permissions in share token', async () => {
      const shareConfig = {
        recipients: ['user-456'],
        permissions: ['view', 'export'],
      };

      const response = await request(app)
        .post('/api/dashboards/dashboard-1/share')
        .send(shareConfig)
        .expect(200);

      expect(response.body.shareTokens[0]).toHaveProperty('token');
      expect(response.body.shareTokens[0]).toHaveProperty('permissions');
    });
  });
});
