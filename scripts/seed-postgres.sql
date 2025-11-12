-- Seed Data for PostgreSQL (Transactional Data)
-- Run: docker exec -i dashboard-postgres psql -U admin -d vulnerabilities < scripts/seed-postgres.sql

-- Clear existing data (careful in production!)
TRUNCATE TABLE notifications, embed_tokens, shares, widgets, dashboards, templates,
  user_preferences, teams, users, abac_policies, data_sources, audit_logs, organizations CASCADE;

-- Seed Organizations (matching ClickHouse org IDs: org-1, org-2, org-3, org-4)
INSERT INTO organizations (id, name, domain, plan_type, max_users, settings, created_at, updated_at) VALUES
('org-1', 'Acme Corporation', 'acme.com', 'enterprise', 1000, '{"features": ["advanced_analytics", "custom_branding", "api_access"]}', NOW(), NOW()),
('org-2', 'TechVentures Inc', 'techventures.io', 'professional', 250, '{"features": ["basic_analytics", "integrations"]}', NOW(), NOW()),
('org-3', 'SecureCloud Systems', 'securecloud.com', 'enterprise', 500, '{"features": ["advanced_analytics", "compliance", "sso"]}', NOW(), NOW()),
('org-4', 'DataFlow Analytics', 'dataflow.io', 'professional', 100, '{"features": ["basic_analytics"]}', NOW(), NOW());

-- Seed Users (distributed across organizations)
INSERT INTO users (id, email, password_hash, first_name, last_name, organization_id, roles, is_active, last_login_at, created_at, updated_at) VALUES
-- Org-1 users (largest org, more users)
('user-1', 'admin@acme.com', '$2b$10$abcdefghijklmnopqrstuvwxyz1234567890', 'John', 'Doe', 'org-1', ARRAY['admin', 'user'], true, NOW() - INTERVAL '2 hours', NOW() - INTERVAL '180 days', NOW()),
('user-2', 'analyst@acme.com', '$2b$10$abcdefghijklmnopqrstuvwxyz1234567890', 'Jane', 'Smith', 'org-1', ARRAY['user'], true, NOW() - INTERVAL '1 day', NOW() - INTERVAL '150 days', NOW()),
('user-3', 'security@acme.com', '$2b$10$abcdefghijklmnopqrstuvwxyz1234567890', 'Bob', 'Johnson', 'org-1', ARRAY['security', 'user'], true, NOW() - INTERVAL '3 hours', NOW() - INTERVAL '120 days', NOW()),
('user-4', 'compliance@acme.com', '$2b$10$abcdefghijklmnopqrstuvwxyz1234567890', 'Sarah', 'Williams', 'org-1', ARRAY['compliance', 'user'], true, NOW() - INTERVAL '5 hours', NOW() - INTERVAL '90 days', NOW()),
('user-5', 'viewer@acme.com', '$2b$10$abcdefghijklmnopqrstuvwxyz1234567890', 'Mike', 'Brown', 'org-1', ARRAY['user'], true, NOW() - INTERVAL '1 day', NOW() - INTERVAL '60 days', NOW()),
('user-6', 'auditor@acme.com', '$2b$10$abcdefghijklmnopqrstuvwxyz1234567890', 'Lisa', 'Davis', 'org-1', ARRAY['auditor', 'user'], true, NOW() - INTERVAL '2 days', NOW() - INTERVAL '45 days', NOW()),
-- Org-2 users (medium org)
('user-7', 'admin@techventures.io', '$2b$10$abcdefghijklmnopqrstuvwxyz1234567890', 'David', 'Martinez', 'org-2', ARRAY['admin', 'user'], true, NOW() - INTERVAL '4 hours', NOW() - INTERVAL '200 days', NOW()),
('user-8', 'engineer@techventures.io', '$2b$10$abcdefghijklmnopqrstuvwxyz1234567890', 'Emily', 'Garcia', 'org-2', ARRAY['user'], true, NOW() - INTERVAL '6 hours', NOW() - INTERVAL '100 days', NOW()),
('user-9', 'security@techventures.io', '$2b$10$abcdefghijklmnopqrstuvwxyz1234567890', 'Chris', 'Wilson', 'org-2', ARRAY['security', 'user'], true, NOW() - INTERVAL '12 hours', NOW() - INTERVAL '75 days', NOW()),
('user-10', 'analyst@techventures.io', '$2b$10$abcdefghijklmnopqrstuvwxyz1234567890', 'Amanda', 'Taylor', 'org-2', ARRAY['user'], false, NOW() - INTERVAL '30 days', NOW() - INTERVAL '50 days', NOW()),
-- Org-3 users (medium org)
('user-11', 'admin@securecloud.com', '$2b$10$abcdefghijklmnopqrstuvwxyz1234567890', 'James', 'Anderson', 'org-3', ARRAY['admin', 'user'], true, NOW() - INTERVAL '1 hour', NOW() - INTERVAL '220 days', NOW()),
('user-12', 'security@securecloud.com', '$2b$10$abcdefghijklmnopqrstuvwxyz1234567890', 'Patricia', 'Thomas', 'org-3', ARRAY['security', 'user'], true, NOW() - INTERVAL '8 hours', NOW() - INTERVAL '110 days', NOW()),
('user-13', 'compliance@securecloud.com', '$2b$10$abcdefghijklmnopqrstuvwxyz1234567890', 'Robert', 'Moore', 'org-3', ARRAY['compliance', 'user'], true, NOW() - INTERVAL '10 hours', NOW() - INTERVAL '80 days', NOW()),
-- Org-4 users (smallest org, fewer users)
('user-14', 'admin@dataflow.io', '$2b$10$abcdefghijklmnopqrstuvwxyz1234567890', 'Jennifer', 'Jackson', 'org-4', ARRAY['admin', 'user'], true, NOW() - INTERVAL '7 hours', NOW() - INTERVAL '95 days', NOW()),
('user-15', 'analyst@dataflow.io', '$2b$10$abcdefghijklmnopqrstuvwxyz1234567890', 'Michael', 'White', 'org-4', ARRAY['user'], true, NOW() - INTERVAL '2 days', NOW() - INTERVAL '40 days', NOW());

-- Seed Teams (distributed across organizations)
INSERT INTO teams (id, name, organization_id, parent_team_id, description, member_count, created_at, updated_at) VALUES
-- Org-1 teams
('team-1', 'Security Operations', 'org-1', NULL, 'Handles all security operations and incident response', 8, NOW() - INTERVAL '150 days', NOW()),
('team-2', 'Compliance & Risk', 'org-1', NULL, 'Ensures regulatory compliance and risk management', 5, NOW() - INTERVAL '140 days', NOW()),
('team-3', 'Infrastructure Team', 'org-1', NULL, 'Manages cloud and on-premise infrastructure', 12, NOW() - INTERVAL '130 days', NOW()),
('team-4', 'Security Engineering', 'org-1', 'team-1', 'Security tools and automation', 4, NOW() - INTERVAL '100 days', NOW()),
-- Org-2 teams
('team-5', 'Security Team', 'org-2', NULL, 'Security monitoring and response', 4, NOW() - INTERVAL '120 days', NOW()),
('team-6', 'DevOps Team', 'org-2', NULL, 'Development and operations', 7, NOW() - INTERVAL '110 days', NOW()),
-- Org-3 teams
('team-7', 'InfoSec', 'org-3', NULL, 'Information security and compliance', 6, NOW() - INTERVAL '180 days', NOW()),
('team-8', 'Cloud Security', 'org-3', 'team-7', 'Cloud infrastructure security', 3, NOW() - INTERVAL '90 days', NOW()),
-- Org-4 teams
('team-9', 'Security & Ops', 'org-4', NULL, 'Combined security and operations team', 3, NOW() - INTERVAL '80 days', NOW());

-- Seed ABAC Policies
INSERT INTO abac_policies (id, organization_id, name, resource, action, conditions, effect, priority, is_active, created_by, created_at, updated_at) VALUES
('policy-1', 'org-1', 'Admin Full Access', 'dashboard', 'create,read,update,delete', '{"role": "admin"}', 'allow', 100, true, 'user-1', NOW() - INTERVAL '100 days', NOW()),
('policy-2', 'org-1', 'User Read Access', 'dashboard', 'read', '{"role": "user"}', 'allow', 50, true, 'user-1', NOW() - INTERVAL '100 days', NOW()),
('policy-3', 'org-1', 'Security Team Access', 'vulnerability', 'read,update', '{"team": "team-1"}', 'allow', 75, true, 'user-1', NOW() - INTERVAL '90 days', NOW()),
('policy-4', 'org-1', 'Compliance Team Access', 'compliance', 'read,export', '{"team": "team-2"}', 'allow', 80, true, 'user-1', NOW() - INTERVAL '85 days', NOW()),
('policy-5', 'org-2', 'Admin Full Access', 'dashboard', 'create,read,update,delete', '{"role": "admin"}', 'allow', 100, true, 'user-7', NOW() - INTERVAL '70 days', NOW()),
('policy-6', 'org-2', 'Security Access', 'vulnerability', 'read,update', '{"role": "security"}', 'allow', 75, true, 'user-7', NOW() - INTERVAL '60 days', NOW()),
('policy-7', 'org-3', 'Admin Full Access', 'dashboard', 'create,read,update,delete', '{"role": "admin"}', 'allow', 100, true, 'user-11', NOW() - INTERVAL '80 days', NOW()),
('policy-8', 'org-4', 'Admin Full Access', 'dashboard', 'create,read,update,delete', '{"role": "admin"}', 'allow', 100, true, 'user-14', NOW() - INTERVAL '50 days', NOW());

-- Seed Data Sources (distributed across organizations)
INSERT INTO data_sources (id, name, type, organization_id, connection_config, is_active, created_by, created_at, updated_at) VALUES
('ds-1', 'Vulnerabilities Analytics', 'clickhouse', 'org-1', '{"host": "localhost", "port": 8123, "database": "analytics"}', true, 'user-1', NOW() - INTERVAL '90 days', NOW()),
('ds-2', 'Security Metrics', 'clickhouse', 'org-1', '{"host": "localhost", "port": 8123, "database": "analytics"}', true, 'user-1', NOW() - INTERVAL '85 days', NOW()),
('ds-3', 'Compliance Data', 'clickhouse', 'org-1', '{"host": "localhost", "port": 8123, "database": "analytics"}', true, 'user-1', NOW() - INTERVAL '80 days', NOW()),
('ds-4', 'Security Analytics', 'clickhouse', 'org-2', '{"host": "localhost", "port": 8123, "database": "analytics"}', true, 'user-7', NOW() - INTERVAL '70 days', NOW()),
('ds-5', 'Asset Inventory', 'clickhouse', 'org-2', '{"host": "localhost", "port": 8123, "database": "analytics"}', true, 'user-7', NOW() - INTERVAL '65 days', NOW()),
('ds-6', 'Security Dashboard Data', 'clickhouse', 'org-3', '{"host": "localhost", "port": 8123, "database": "analytics"}', true, 'user-11', NOW() - INTERVAL '75 days', NOW()),
('ds-7', 'Analytics DB', 'clickhouse', 'org-4', '{"host": "localhost", "port": 8123, "database": "analytics"}', true, 'user-14', NOW() - INTERVAL '50 days', NOW());

-- Seed Dashboard Templates (system-wide and org-specific)
INSERT INTO templates (id, name, category, description, thumbnail_url, definition, tags, is_system, organization_id, created_by, created_at, updated_at) VALUES
('template-1', 'Vulnerability Overview', 'Security', 'Comprehensive view of all vulnerabilities', 'https://via.placeholder.com/300x200', '{"widgets": [], "layout": []}', ARRAY['security', 'vulnerabilities'], true, NULL, 'user-1', NOW() - INTERVAL '120 days', NOW()),
('template-2', 'Compliance Dashboard', 'Compliance', 'Track compliance metrics and status', 'https://via.placeholder.com/300x200', '{"widgets": [], "layout": []}', ARRAY['compliance', 'regulatory'], true, NULL, 'user-1', NOW() - INTERVAL '115 days', NOW()),
('template-3', 'Executive Summary', 'Executive', 'High-level security posture overview', 'https://via.placeholder.com/300x200', '{"widgets": [], "layout": []}', ARRAY['executive', 'summary'], true, NULL, 'user-1', NOW() - INTERVAL '110 days', NOW()),
('template-4', 'Asset Management', 'Operations', 'Track and manage all organizational assets', 'https://via.placeholder.com/300x200', '{"widgets": [], "layout": []}', ARRAY['assets', 'inventory'], true, NULL, 'user-1', NOW() - INTERVAL '100 days', NOW()),
('template-5', 'Custom Security View', 'Security', 'Customized security dashboard for Acme Corp', 'https://via.placeholder.com/300x200', '{"widgets": [], "layout": []}', ARRAY['security', 'custom'], false, 'org-1', 'user-1', NOW() - INTERVAL '90 days', NOW());

-- Seed Dashboards (distributed across organizations with varied counts)
INSERT INTO dashboards (id, name, description, organization_id, template_id, created_by, layout, global_filters, share_settings, embed_settings, metadata, created_at, updated_at) VALUES
-- Org-1 dashboards (most active org, more dashboards)
('dashboard-1', 'Security Overview', 'Main security dashboard for monitoring vulnerabilities', 'org-1', 'template-1', 'user-1',
  '[{"i": "widget-1", "x": 0, "y": 0, "w": 6, "h": 4}, {"i": "widget-2", "x": 6, "y": 0, "w": 6, "h": 4}]',
  '[{"field": "severity", "operator": "in", "value": ["critical", "high"]}]',
  '{"is_public": false, "allowed_users": ["user-2", "user-3"], "allowed_teams": ["team-1"]}',
  '{"enabled": true, "allowed_domains": ["acme.com"]}',
  '{"version": "1.0", "tags": ["production"]}',
  NOW() - INTERVAL '80 days', NOW() - INTERVAL '1 day'),
('dashboard-2', 'Compliance Tracker', 'Track compliance status and regulatory requirements', 'org-1', 'template-2', 'user-1',
  '[{"i": "widget-3", "x": 0, "y": 0, "w": 12, "h": 6}]',
  '[]',
  '{"is_public": false, "allowed_users": ["user-4"], "allowed_teams": ["team-2"]}',
  '{"enabled": true, "allowed_domains": ["acme.com"]}',
  '{"version": "1.0", "tags": ["compliance"]}',
  NOW() - INTERVAL '75 days', NOW() - INTERVAL '2 days'),
('dashboard-3', 'Executive Dashboard', 'High-level overview for executives', 'org-1', 'template-3', 'user-1',
  '[{"i": "widget-4", "x": 0, "y": 0, "w": 4, "h": 3}, {"i": "widget-5", "x": 4, "y": 0, "w": 4, "h": 3}, {"i": "widget-6", "x": 8, "y": 0, "w": 4, "h": 3}]',
  '[]',
  '{"is_public": false, "allowed_users": ["user-5", "user-6"]}',
  '{"enabled": false}',
  '{"version": "1.0", "tags": ["executive"]}',
  NOW() - INTERVAL '60 days', NOW() - INTERVAL '5 days'),
('dashboard-4', 'Asset Inventory', 'Complete asset tracking and management', 'org-1', 'template-4', 'user-3',
  '[{"i": "widget-7", "x": 0, "y": 0, "w": 12, "h": 8}]',
  '[{"field": "environment", "operator": "eq", "value": "prod"}]',
  '{"is_public": false, "allowed_teams": ["team-3"]}',
  '{"enabled": true, "allowed_domains": ["acme.com"]}',
  '{"version": "1.0", "tags": ["assets", "inventory"]}',
  NOW() - INTERVAL '50 days', NOW()),
-- Org-2 dashboards
('dashboard-5', 'Security Dashboard', 'Primary security monitoring dashboard', 'org-2', 'template-1', 'user-7',
  '[{"i": "widget-8", "x": 0, "y": 0, "w": 6, "h": 4}, {"i": "widget-9", "x": 6, "y": 0, "w": 6, "h": 4}]',
  '[{"field": "status", "operator": "eq", "value": "open"}]',
  '{"is_public": false, "allowed_users": ["user-8", "user-9"]}',
  '{"enabled": true, "allowed_domains": ["techventures.io"]}',
  '{"version": "1.0"}',
  NOW() - INTERVAL '65 days', NOW() - INTERVAL '3 days'),
('dashboard-6', 'DevOps Metrics', 'Infrastructure and deployment metrics', 'org-2', 'template-4', 'user-7',
  '[{"i": "widget-10", "x": 0, "y": 0, "w": 12, "h": 6}]',
  '[]',
  '{"is_public": false, "allowed_teams": ["team-6"]}',
  '{"enabled": false}',
  '{"version": "1.0", "tags": ["devops"]}',
  NOW() - INTERVAL '45 days', NOW() - INTERVAL '10 days'),
-- Org-3 dashboards
('dashboard-7', 'InfoSec Dashboard', 'Information security monitoring', 'org-3', 'template-1', 'user-11',
  '[{"i": "widget-11", "x": 0, "y": 0, "w": 8, "h": 5}, {"i": "widget-12", "x": 8, "y": 0, "w": 4, "h": 5}]',
  '[{"field": "severity", "operator": "in", "value": ["critical", "high"]}]',
  '{"is_public": false, "allowed_teams": ["team-7", "team-8"]}',
  '{"enabled": true, "allowed_domains": ["securecloud.com"]}',
  '{"version": "1.0", "tags": ["security"]}',
  NOW() - INTERVAL '70 days', NOW() - INTERVAL '1 day'),
('dashboard-8', 'Compliance Overview', 'Regulatory compliance tracking', 'org-3', 'template-2', 'user-13',
  '[{"i": "widget-13", "x": 0, "y": 0, "w": 12, "h": 6}]',
  '[]',
  '{"is_public": false, "allowed_users": ["user-11", "user-12"]}',
  '{"enabled": true, "allowed_domains": ["securecloud.com"]}',
  '{"version": "1.0", "tags": ["compliance"]}',
  NOW() - INTERVAL '55 days', NOW()),
-- Org-4 dashboards
('dashboard-9', 'Security & Operations', 'Combined security and ops dashboard', 'org-4', 'template-1', 'user-14',
  '[{"i": "widget-14", "x": 0, "y": 0, "w": 12, "h": 6}]',
  '[]',
  '{"is_public": false, "allowed_users": ["user-15"]}',
  '{"enabled": true, "allowed_domains": ["dataflow.io"]}',
  '{"version": "1.0"}',
  NOW() - INTERVAL '40 days', NOW() - INTERVAL '2 days');

-- Seed Widgets (varied across dashboards)
INSERT INTO widgets (id, dashboard_id, type, title, data_source_id, query_config, visualization_config, filters, position, size, refresh_interval, created_at, updated_at) VALUES
-- Dashboard 1 widgets
('widget-1', 'dashboard-1', 'chart', 'Vulnerabilities by Severity', 'ds-1',
  '{"query": "SELECT severity, COUNT(*) as count FROM analytics.vulnerabilities WHERE organization_id = ''org-1'' GROUP BY severity", "parameters": {}}',
  '{"type": "pie", "options": {"responsive": true, "legend": {"position": "bottom"}}}',
  '[]',
  '{"x": 0, "y": 0}',
  '{"w": 6, "h": 4}',
  300, NOW() - INTERVAL '70 days', NOW()),
('widget-2', 'dashboard-1', 'metric', 'Total Critical Issues', 'ds-1',
  '{"query": "SELECT COUNT(*) as count FROM analytics.vulnerabilities WHERE organization_id = ''org-1'' AND severity = ''critical''", "parameters": {}}',
  '{"type": "number", "options": {"format": "integer", "color": "#dc3545"}}',
  '[]',
  '{"x": 6, "y": 0}',
  '{"w": 6, "h": 4}',
  300, NOW() - INTERVAL '70 days', NOW()),
-- Dashboard 2 widgets
('widget-3', 'dashboard-2', 'table', 'Compliance Status', 'ds-3',
  '{"query": "SELECT framework, control_id, status, timestamp FROM analytics.compliance_events WHERE organization_id = ''org-1'' ORDER BY timestamp DESC LIMIT 100", "parameters": {}}',
  '{"type": "table", "options": {"pagination": true, "pageSize": 20}}',
  '[]',
  '{"x": 0, "y": 0}',
  '{"w": 12, "h": 6}',
  600, NOW() - INTERVAL '65 days', NOW()),
-- Dashboard 3 widgets
('widget-4', 'dashboard-3', 'metric', 'Security Score', 'ds-2',
  '{"query": "SELECT AVG(score) as score FROM analytics.security_scores WHERE organization_id = ''org-1'' AND category = ''overall''", "parameters": {}}',
  '{"type": "number", "options": {"format": "decimal", "decimals": 1, "suffix": "/100"}}',
  '[]',
  '{"x": 0, "y": 0}',
  '{"w": 4, "h": 3}',
  900, NOW() - INTERVAL '55 days', NOW()),
('widget-5', 'dashboard-3', 'metric', 'Open Vulnerabilities', 'ds-1',
  '{"query": "SELECT COUNT(*) as count FROM analytics.vulnerabilities WHERE organization_id = ''org-1'' AND status = ''open''", "parameters": {}}',
  '{"type": "number", "options": {"format": "integer"}}',
  '[]',
  '{"x": 4, "y": 0}',
  '{"w": 4, "h": 3}',
  900, NOW() - INTERVAL '55 days', NOW()),
('widget-6', 'dashboard-3', 'chart', 'Compliance Rate', 'ds-3',
  '{"query": "SELECT status, COUNT(*) as count FROM analytics.compliance_events WHERE organization_id = ''org-1'' GROUP BY status", "parameters": {}}',
  '{"type": "donut", "options": {"responsive": true}}',
  '[]',
  '{"x": 8, "y": 0}',
  '{"w": 4, "h": 3}',
  900, NOW() - INTERVAL '55 days', NOW()),
-- Dashboard 4 widgets
('widget-7', 'dashboard-4', 'table', 'Asset Inventory', 'ds-1',
  '{"query": "SELECT id, name, type, environment, criticality, last_scan_at FROM analytics.assets WHERE organization_id = ''org-1'' ORDER BY criticality DESC, last_scan_at DESC", "parameters": {}}',
  '{"type": "table", "options": {"pagination": true, "pageSize": 50, "sortable": true}}',
  '[]',
  '{"x": 0, "y": 0}',
  '{"w": 12, "h": 8}',
  1200, NOW() - INTERVAL '45 days', NOW()),
-- Dashboard 5 widgets
('widget-8', 'dashboard-5', 'chart', 'Vulnerability Trends', 'ds-4',
  '{"query": "SELECT toStartOfWeek(discovered_at) as week, COUNT(*) as count FROM analytics.vulnerabilities WHERE organization_id = ''org-2'' GROUP BY week ORDER BY week", "parameters": {}}',
  '{"type": "line", "options": {"responsive": true}}',
  '[]',
  '{"x": 0, "y": 0}',
  '{"w": 6, "h": 4}',
  600, NOW() - INTERVAL '60 days', NOW()),
('widget-9', 'dashboard-5', 'metric', 'Critical Vulnerabilities', 'ds-4',
  '{"query": "SELECT COUNT(*) as count FROM analytics.vulnerabilities WHERE organization_id = ''org-2'' AND severity = ''critical''", "parameters": {}}',
  '{"type": "number", "options": {"format": "integer"}}',
  '[]',
  '{"x": 6, "y": 0}',
  '{"w": 6, "h": 4}',
  300, NOW() - INTERVAL '60 days', NOW()),
-- Dashboard 6 widgets
('widget-10', 'dashboard-6', 'chart', 'Asset Distribution', 'ds-5',
  '{"query": "SELECT type, COUNT(*) as count FROM analytics.assets WHERE organization_id = ''org-2'' GROUP BY type", "parameters": {}}',
  '{"type": "bar", "options": {"responsive": true, "horizontal": true}}',
  '[]',
  '{"x": 0, "y": 0}',
  '{"w": 12, "h": 6}',
  1800, NOW() - INTERVAL '40 days', NOW()),
-- Dashboard 7 widgets
('widget-11', 'dashboard-7', 'table', 'Recent Vulnerabilities', 'ds-6',
  '{"query": "SELECT id, cve_id, title, severity, status, discovered_at FROM analytics.vulnerabilities WHERE organization_id = ''org-3'' ORDER BY discovered_at DESC LIMIT 50", "parameters": {}}',
  '{"type": "table", "options": {"pagination": true}}',
  '[]',
  '{"x": 0, "y": 0}',
  '{"w": 8, "h": 5}',
  600, NOW() - INTERVAL '65 days', NOW()),
('widget-12', 'dashboard-7', 'metric', 'High Priority Issues', 'ds-6',
  '{"query": "SELECT COUNT(*) as count FROM analytics.vulnerabilities WHERE organization_id = ''org-3'' AND severity IN (''critical'', ''high'') AND status = ''open''", "parameters": {}}',
  '{"type": "number", "options": {"format": "integer", "color": "#ff6b6b"}}',
  '[]',
  '{"x": 8, "y": 0}',
  '{"w": 4, "h": 5}',
  300, NOW() - INTERVAL '65 days', NOW()),
-- Dashboard 8 widgets
('widget-13', 'dashboard-8', 'chart', 'Compliance by Framework', 'ds-6',
  '{"query": "SELECT framework, status, COUNT(*) as count FROM analytics.compliance_events WHERE organization_id = ''org-3'' GROUP BY framework, status", "parameters": {}}',
  '{"type": "stacked-bar", "options": {"responsive": true}}',
  '[]',
  '{"x": 0, "y": 0}',
  '{"w": 12, "h": 6}',
  900, NOW() - INTERVAL '50 days', NOW()),
-- Dashboard 9 widgets
('widget-14', 'dashboard-9', 'chart', 'Security Overview', 'ds-7',
  '{"query": "SELECT severity, COUNT(*) as count FROM analytics.vulnerabilities WHERE organization_id = ''org-4'' GROUP BY severity", "parameters": {}}',
  '{"type": "bar", "options": {"responsive": true}}',
  '[]',
  '{"x": 0, "y": 0}',
  '{"w": 12, "h": 6}',
  600, NOW() - INTERVAL '35 days', NOW());

-- Seed Shares (various sharing patterns)
INSERT INTO shares (id, dashboard_id, shared_by, shared_with_user_id, permissions, expires_at, created_at) VALUES
('share-1', 'dashboard-1', 'user-1', 'user-2', ARRAY['read', 'export'], NOW() + INTERVAL '60 days', NOW() - INTERVAL '30 days'),
('share-2', 'dashboard-1', 'user-1', 'user-5', ARRAY['read'], NOW() + INTERVAL '30 days', NOW() - INTERVAL '25 days'),
('share-3', 'dashboard-2', 'user-1', 'user-4', ARRAY['read', 'export'], NOW() + INTERVAL '90 days', NOW() - INTERVAL '40 days'),
('share-4', 'dashboard-5', 'user-7', 'user-8', ARRAY['read', 'export'], NOW() + INTERVAL '45 days', NOW() - INTERVAL '20 days'),
('share-5', 'dashboard-7', 'user-11', 'user-12', ARRAY['read'], NOW() + INTERVAL '14 days', NOW() - INTERVAL '5 days');

-- Seed Embed Tokens (various tokens with different expiration)
INSERT INTO embed_tokens (id, dashboard_id, token_hash, payload, expires_at, revoked_at, created_by, created_at) VALUES
('token-1', 'dashboard-1', 'hash_abc123_secure', '{"dashboardId": "dashboard-1", "filters": {"severity": ["critical", "high"]}}', NOW() + INTERVAL '6 hours', NULL, 'user-1', NOW() - INTERVAL '2 hours'),
('token-2', 'dashboard-2', 'hash_def456_secure', '{"dashboardId": "dashboard-2", "filters": {}}', NOW() + INTERVAL '24 hours', NULL, 'user-1', NOW() - INTERVAL '12 hours'),
('token-3', 'dashboard-5', 'hash_ghi789_secure', '{"dashboardId": "dashboard-5", "filters": {"status": "open"}}', NOW() + INTERVAL '12 hours', NULL, 'user-7', NOW() - INTERVAL '4 hours'),
('token-4', 'dashboard-1', 'hash_jkl012_revoked', '{"dashboardId": "dashboard-1", "filters": {}}', NOW() - INTERVAL '1 day', NOW() - INTERVAL '2 days', 'user-1', NOW() - INTERVAL '10 days');

-- Seed User Preferences (varied preferences)
INSERT INTO user_preferences (user_id, theme, language, timezone, notifications_enabled, dashboard_settings, created_at, updated_at) VALUES
('user-1', 'dark', 'en', 'America/New_York', true, '{"defaultView": "grid", "refreshInterval": 300}', NOW() - INTERVAL '150 days', NOW() - INTERVAL '10 days'),
('user-2', 'light', 'en', 'America/New_York', true, '{"defaultView": "list"}', NOW() - INTERVAL '140 days', NOW() - INTERVAL '5 days'),
('user-3', 'dark', 'en', 'America/New_York', true, '{"defaultView": "grid", "compactMode": true}', NOW() - INTERVAL '110 days', NOW() - INTERVAL '3 days'),
('user-4', 'light', 'en', 'America/New_York', true, '{"defaultView": "grid"}', NOW() - INTERVAL '85 days', NOW()),
('user-5', 'auto', 'en', 'America/Los_Angeles', false, '{"defaultView": "list"}', NOW() - INTERVAL '55 days', NOW() - INTERVAL '20 days'),
('user-7', 'dark', 'en', 'America/Chicago', true, '{"defaultView": "grid", "refreshInterval": 600}', NOW() - INTERVAL '180 days', NOW() - INTERVAL '7 days'),
('user-8', 'light', 'en', 'America/Chicago', true, '{"defaultView": "grid"}', NOW() - INTERVAL '95 days', NOW()),
('user-9', 'dark', 'en', 'America/Chicago', true, '{"defaultView": "list", "compactMode": true}', NOW() - INTERVAL '70 days', NOW() - INTERVAL '15 days'),
('user-11', 'dark', 'en', 'America/Los_Angeles', true, '{"defaultView": "grid"}', NOW() - INTERVAL '200 days', NOW() - INTERVAL '2 days'),
('user-12', 'light', 'en', 'America/Los_Angeles', false, '{"defaultView": "list"}', NOW() - INTERVAL '105 days', NOW()),
('user-14', 'auto', 'en', 'UTC', true, '{"defaultView": "grid"}', NOW() - INTERVAL '90 days', NOW() - INTERVAL '8 days');

-- Seed Audit Logs (various activities across organizations)
INSERT INTO audit_logs (id, user_id, organization_id, action, resource_type, resource_id, details, ip_address, user_agent, created_at) VALUES
('audit-1', 'user-1', 'org-1', 'dashboard.create', 'dashboard', 'dashboard-1', '{"name": "Security Overview"}', '192.168.1.10', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', NOW() - INTERVAL '80 days'),
('audit-2', 'user-1', 'org-1', 'dashboard.share', 'dashboard', 'dashboard-1', '{"sharedWith": "user-2"}', '192.168.1.10', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', NOW() - INTERVAL '30 days'),
('audit-3', 'user-2', 'org-1', 'dashboard.view', 'dashboard', 'dashboard-1', '{}', '192.168.1.15', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', NOW() - INTERVAL '28 days'),
('audit-4', 'user-1', 'org-1', 'dashboard.create', 'dashboard', 'dashboard-2', '{"name": "Compliance Tracker"}', '192.168.1.10', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', NOW() - INTERVAL '75 days'),
('audit-5', 'user-3', 'org-1', 'widget.create', 'widget', 'widget-1', '{"dashboardId": "dashboard-1", "type": "chart"}', '192.168.1.22', 'Mozilla/5.0 (X11; Linux x86_64)', NOW() - INTERVAL '70 days'),
('audit-6', 'user-7', 'org-2', 'dashboard.create', 'dashboard', 'dashboard-5', '{"name": "Security Dashboard"}', '10.0.1.50', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', NOW() - INTERVAL '65 days'),
('audit-7', 'user-7', 'org-2', 'dashboard.update', 'dashboard', 'dashboard-5', '{"field": "layout"}', '10.0.1.50', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', NOW() - INTERVAL '3 days'),
('audit-8', 'user-8', 'org-2', 'dashboard.view', 'dashboard', 'dashboard-5', '{}', '10.0.1.55', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', NOW() - INTERVAL '1 day'),
('audit-9', 'user-11', 'org-3', 'dashboard.create', 'dashboard', 'dashboard-7', '{"name": "InfoSec Dashboard"}', '172.16.5.100', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', NOW() - INTERVAL '70 days'),
('audit-10', 'user-11', 'org-3', 'user.login', 'user', 'user-11', '{"method": "password"}', '172.16.5.100', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', NOW() - INTERVAL '1 hour'),
('audit-11', 'user-12', 'org-3', 'dashboard.view', 'dashboard', 'dashboard-7', '{}', '172.16.5.105', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', NOW() - INTERVAL '8 hours'),
('audit-12', 'user-14', 'org-4', 'dashboard.create', 'dashboard', 'dashboard-9', '{"name": "Security & Operations"}', '192.168.100.20', 'Mozilla/5.0 (X11; Ubuntu; Linux x86_64)', NOW() - INTERVAL '40 days'),
('audit-13', 'user-1', 'org-1', 'policy.create', 'abac_policy', 'policy-1', '{"name": "Admin Full Access"}', '192.168.1.10', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', NOW() - INTERVAL '100 days'),
('audit-14', 'user-1', 'org-1', 'datasource.create', 'data_source', 'ds-1', '{"name": "Vulnerabilities Analytics"}', '192.168.1.10', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', NOW() - INTERVAL '90 days'),
('audit-15', 'user-15', 'org-4', 'dashboard.view', 'dashboard', 'dashboard-9', '{}', '192.168.100.25', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', NOW() - INTERVAL '2 days');

-- Seed Notifications (varied types and read status)
INSERT INTO notifications (id, user_id, type, title, message, link, is_read, created_at) VALUES
('notif-1', 'user-1', 'info', 'Dashboard Shared', 'Your dashboard "Security Overview" has been viewed by user-2', '/dashboards/dashboard-1', false, NOW() - INTERVAL '2 hours'),
('notif-2', 'user-2', 'success', 'Access Granted', 'You now have access to "Security Overview"', '/dashboards/dashboard-1', true, NOW() - INTERVAL '30 days'),
('notif-3', 'user-1', 'warning', 'Critical Vulnerabilities Detected', '5 new critical vulnerabilities found in your environment', '/dashboards/dashboard-1', false, NOW() - INTERVAL '5 hours'),
('notif-4', 'user-3', 'success', 'Scan Complete', 'Asset scan completed successfully. 15 issues found.', '/dashboards/dashboard-4', true, NOW() - INTERVAL '1 day'),
('notif-5', 'user-4', 'info', 'Compliance Report Ready', 'Your monthly compliance report is ready for review', '/dashboards/dashboard-2', false, NOW() - INTERVAL '3 hours'),
('notif-6', 'user-7', 'warning', 'High Severity Issues', '12 high severity vulnerabilities require attention', '/dashboards/dashboard-5', false, NOW() - INTERVAL '8 hours'),
('notif-7', 'user-8', 'success', 'Access Granted', 'You now have access to "Security Dashboard"', '/dashboards/dashboard-5', true, NOW() - INTERVAL '20 days'),
('notif-8', 'user-11', 'error', 'Scan Failed', 'Asset scan failed for production environment', '/dashboards/dashboard-7', false, NOW() - INTERVAL '1 hour'),
('notif-9', 'user-11', 'info', 'Dashboard Updated', 'InfoSec Dashboard has been updated with new widgets', '/dashboards/dashboard-7', true, NOW() - INTERVAL '2 days'),
('notif-10', 'user-12', 'success', 'Remediation Complete', '8 vulnerabilities have been successfully remediated', '/dashboards/dashboard-7', true, NOW() - INTERVAL '3 days'),
('notif-11', 'user-14', 'info', 'Weekly Report', 'Your weekly security summary is available', '/dashboards/dashboard-9', false, NOW() - INTERVAL '6 hours'),
('notif-12', 'user-1', 'success', 'Policy Updated', 'ABAC policy "Admin Full Access" has been updated', '/settings/policies', true, NOW() - INTERVAL '5 days');

-- Display counts
SELECT
  'Organizations' as table_name, COUNT(*) as count FROM organizations
UNION ALL SELECT 'Users', COUNT(*) FROM users
UNION ALL SELECT 'Teams', COUNT(*) FROM teams
UNION ALL SELECT 'Dashboards', COUNT(*) FROM dashboards
UNION ALL SELECT 'Widgets', COUNT(*) FROM widgets
UNION ALL SELECT 'Templates', COUNT(*) FROM templates
UNION ALL SELECT 'ABAC Policies', COUNT(*) FROM abac_policies
UNION ALL SELECT 'Audit Logs', COUNT(*) FROM audit_logs
ORDER BY table_name;

-- Success message
\echo 'PostgreSQL seed data loaded successfully!'
