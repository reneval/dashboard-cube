-- ClickHouse Schema for Analytics Data

-- Vulnerabilities table (partitioned by organization and date)
CREATE TABLE IF NOT EXISTS vulnerabilities (
    id String,
    organization_id String,
    team_id Nullable(String),
    cve_id String,
    title String,
    description String,
    severity Enum8('low' = 1, 'medium' = 2, 'high' = 3, 'critical' = 4),
    status Enum8('open' = 1, 'in_progress' = 2, 'resolved' = 3, 'closed' = 4),
    affected_asset String,
    affected_version Nullable(String),
    fixed_version Nullable(String),
    cvss_score Nullable(Float32),
    discovered_at DateTime,
    resolved_at Nullable(DateTime),
    assigned_to Nullable(String),
    tags Array(String),
    metadata String,
    created_at DateTime DEFAULT now(),
    updated_at DateTime DEFAULT now()
)
ENGINE = MergeTree()
PARTITION BY (organization_id, toYYYYMM(discovered_at))
ORDER BY (organization_id, discovered_at, severity, id)
SETTINGS index_granularity = 8192;

-- Security Scores table (time-series data)
CREATE TABLE IF NOT EXISTS security_scores (
    organization_id String,
    team_id Nullable(String),
    score Float32,
    category String,
    timestamp DateTime,
    metadata String
)
ENGINE = MergeTree()
PARTITION BY (organization_id, toYYYYMM(timestamp))
ORDER BY (organization_id, timestamp, category)
SETTINGS index_granularity = 8192;

-- Asset Inventory table
CREATE TABLE IF NOT EXISTS assets (
    id String,
    organization_id String,
    team_id Nullable(String),
    name String,
    type String,
    ip_address Nullable(String),
    hostname Nullable(String),
    operating_system Nullable(String),
    environment Enum8('dev' = 1, 'staging' = 2, 'prod' = 3),
    criticality Enum8('low' = 1, 'medium' = 2, 'high' = 3, 'critical' = 4),
    tags Array(String),
    last_scan_at Nullable(DateTime),
    created_at DateTime DEFAULT now(),
    updated_at DateTime DEFAULT now()
)
ENGINE = MergeTree()
PARTITION BY organization_id
ORDER BY (organization_id, type, name)
SETTINGS index_granularity = 8192;

-- Scan Results table
CREATE TABLE IF NOT EXISTS scan_results (
    id String,
    organization_id String,
    asset_id String,
    scan_type String,
    vulnerabilities_found UInt32,
    critical_count UInt16,
    high_count UInt16,
    medium_count UInt16,
    low_count UInt16,
    scan_duration_seconds UInt32,
    scanned_at DateTime,
    created_at DateTime DEFAULT now()
)
ENGINE = MergeTree()
PARTITION BY (organization_id, toYYYYMM(scanned_at))
ORDER BY (organization_id, scanned_at, asset_id)
SETTINGS index_granularity = 8192;

-- Compliance Events table
CREATE TABLE IF NOT EXISTS compliance_events (
    id String,
    organization_id String,
    framework String,
    control_id String,
    status Enum8('passed' = 1, 'failed' = 2, 'not_applicable' = 3),
    evidence String,
    timestamp DateTime,
    created_at DateTime DEFAULT now()
)
ENGINE = MergeTree()
PARTITION BY (organization_id, toYYYYMM(timestamp))
ORDER BY (organization_id, framework, timestamp)
SETTINGS index_granularity = 8192;

-- Materialized views for common aggregations

-- Daily vulnerability summary
CREATE MATERIALIZED VIEW IF NOT EXISTS vulnerabilities_daily_summary
ENGINE = SummingMergeTree()
PARTITION BY (organization_id, date)
ORDER BY (organization_id, date, severity, status)
AS SELECT
    organization_id,
    toDate(discovered_at) AS date,
    severity,
    status,
    count() AS count,
    countIf(resolved_at IS NOT NULL) AS resolved_count,
    avgIf(dateDiff('hour', discovered_at, resolved_at), resolved_at IS NOT NULL) AS avg_resolution_hours
FROM vulnerabilities
GROUP BY organization_id, date, severity, status;

-- Organization security score summary
CREATE MATERIALIZED VIEW IF NOT EXISTS org_security_score_summary
ENGINE = AggregatingMergeTree()
PARTITION BY (organization_id, month)
ORDER BY (organization_id, month)
AS SELECT
    organization_id,
    toStartOfMonth(timestamp) AS month,
    category,
    avg(score) AS avg_score,
    min(score) AS min_score,
    max(score) AS max_score
FROM security_scores
GROUP BY organization_id, month, category;

-- Asset vulnerability counts
CREATE MATERIALIZED VIEW IF NOT EXISTS asset_vulnerability_counts
ENGINE = SummingMergeTree()
PARTITION BY organization_id
ORDER BY (organization_id, asset_id)
AS SELECT
    v.organization_id,
    v.affected_asset AS asset_id,
    count() AS total_vulnerabilities,
    countIf(severity = 'critical') AS critical_count,
    countIf(severity = 'high') AS high_count,
    countIf(severity = 'medium') AS medium_count,
    countIf(severity = 'low') AS low_count,
    countIf(status = 'open') AS open_count
FROM vulnerabilities v
GROUP BY organization_id, asset_id;

-- Indexes for faster queries
ALTER TABLE vulnerabilities ADD INDEX idx_cve (cve_id) TYPE bloom_filter() GRANULARITY 1;
ALTER TABLE vulnerabilities ADD INDEX idx_status (status) TYPE set(0) GRANULARITY 1;
ALTER TABLE vulnerabilities ADD INDEX idx_severity (severity) TYPE set(0) GRANULARITY 1;

-- Sample data insertion helper (for development)
-- INSERT INTO vulnerabilities VALUES
--   ('vuln-001', 'org-001', 'team-001', 'CVE-2024-0001', 'SQL Injection vulnerability', 'SQL injection in user login', 'critical', 'open', 'web-app-01', NULL, NULL, 9.8, now(), NULL, 'user-001', ['web', 'database'], '{}', now(), now());
