-- Seed Data for ClickHouse (Analytical Data)
-- Run with local ClickHouse: clickhouse-client --multiquery < scripts/seed-clickhouse.sql
-- Or via HTTP: curl -sS "http://localhost:8123/" --data-binary @scripts/seed-clickhouse.sql

-- Use the analytics database
USE analytics;

-- Generate sample vulnerability data (random count between 800-2500)
INSERT INTO vulnerabilities
SELECT
    concat('vuln-', toString(number)) as id,
    -- Weighted random orgs: 40% org-1, 30% org-2, 20% org-3, 10% org-4
    concat('org-', toString(
        multiIf(
            (rand() % 100) < 40, 1,
            (rand() % 100) < 70, 2,
            (rand() % 100) < 90, 3,
            4
        )
    )) as organization_id,
    NULL as team_id,
    concat('CVE-2024-', toString(10000 + number)) as cve_id,
    concat('Vulnerability #', toString(number)) as title,
    concat('Description for vulnerability ', toString(number)) as description,
    -- Weighted severity: 10% critical, 25% high, 40% medium, 25% low
    arrayElement(['critical', 'high', 'medium', 'low'],
        multiIf(
            (rand() % 100) < 10, 1,
            (rand() % 100) < 35, 2,
            (rand() % 100) < 75, 3,
            4
        )
    ) as severity,
    -- Weighted status: 35% open, 25% in_progress, 30% resolved, 10% closed
    arrayElement(['open', 'in_progress', 'resolved', 'closed'],
        multiIf(
            (rand() % 100) < 35, 1,
            (rand() % 100) < 60, 2,
            (rand() % 100) < 90, 3,
            4
        )
    ) as status,
    concat('asset-', toString((rand() % 400) + 1)) as affected_asset,
    NULL as affected_version,
    NULL as fixed_version,
    toFloat32(((rand() % 90) + 10) / 10.0) as cvss_score,
    now() - toIntervalDay(number % 20) as discovered_at,
    if(number % 5 < 2, now() - toIntervalDay(number % 10), NULL) as resolved_at,
    NULL as assigned_to,
    [arrayElement(['web', 'database', 'network', 'api', 'cloud', 'endpoint'], (rand() % 6) + 1)] as tags,
    concat('{"vulnerability_type":"', arrayElement(['SQL Injection', 'XSS', 'CSRF', 'Buffer Overflow', 'Authentication Bypass', 'Code Injection', 'Path Traversal'], (rand() % 7) + 1), '","attack_vector":"', arrayElement(['Network', 'Local', 'Adjacent', 'Physical'], (rand() % 4) + 1), '"}') as metadata,
    now() - toIntervalDay(number % 20) as created_at,
    now() - toIntervalDay(number % 20) as updated_at
FROM numbers(2000);

-- Generate sample security scores
INSERT INTO security_scores
SELECT
    -- Weighted random orgs: 40% org-1, 30% org-2, 20% org-3, 10% org-4
    concat('org-', toString(
        multiIf(
            (rand() % 100) < 40, 1,
            (rand() % 100) < 70, 2,
            (rand() % 100) < 90, 3,
            4
        )
    )) as organization_id,
    NULL as team_id,
    toFloat32(30 + (rand() % 70)) as score,
    arrayElement(['overall', 'network', 'application', 'data', 'infrastructure', 'compliance'], (rand() % 6) + 1) as category,
    now() - toIntervalDay(number % 20) as timestamp,
    concat('{"vulnerabilities": ', toString(rand() % 100), ', "patches": ', toString(rand() % 50), ', "change": ', toString((rand() % 40) - 20), '}') as metadata
FROM numbers(500);

-- Generate sample assets
INSERT INTO assets
SELECT
    concat('asset-', toString(number)) as id,
    -- Weighted random orgs: 40% org-1, 30% org-2, 20% org-3, 10% org-4
    concat('org-', toString(
        multiIf(
            (rand() % 100) < 40, 1,
            (rand() % 100) < 70, 2,
            (rand() % 100) < 90, 3,
            4
        )
    )) as organization_id,
    NULL as team_id,
    concat('Asset ', toString(number)) as name,
    -- Weighted asset types: 35% server, 25% workstation, 20% application, 15% database, 5% network_device
    arrayElement(['server', 'workstation', 'application', 'database', 'network_device', 'cloud_instance'],
        multiIf(
            (rand() % 100) < 35, 1,
            (rand() % 100) < 60, 2,
            (rand() % 100) < 80, 3,
            (rand() % 100) < 95, 4,
            5
        )
    ) as type,
    concat('192.168.', toString(rand() % 256), '.', toString(rand() % 256)) as ip_address,
    concat('host-', toString(number), '.example.com') as hostname,
    concat(arrayElement(['Windows', 'Linux', 'MacOS', 'Ubuntu', 'CentOS', 'Debian'], (rand() % 6) + 1), ' ', toString((rand() % 12) + 1)) as operating_system,
    -- Weighted environments: 60% prod, 25% staging, 15% dev
    arrayElement(['prod', 'staging', 'dev'],
        multiIf(
            (rand() % 100) < 60, 1,
            (rand() % 100) < 85, 2,
            3
        )
    ) as environment,
    -- Weighted criticality: 15% critical, 30% high, 40% medium, 15% low
    arrayElement(['critical', 'high', 'medium', 'low'],
        multiIf(
            (rand() % 100) < 15, 1,
            (rand() % 100) < 45, 2,
            (rand() % 100) < 85, 3,
            4
        )
    ) as criticality,
    [arrayElement(['infrastructure', 'security', 'application', 'database', 'network'], (rand() % 5) + 1)] as tags,
    now() - toIntervalDay(number % 20) as last_scan_at,
    now() - toIntervalDay(number % 20) as created_at,
    now() - toIntervalDay(number % 20) as updated_at
FROM numbers(400);

-- Generate sample scan results
INSERT INTO scan_results
SELECT
    concat('scan-', toString(number)) as id,
    -- Weighted random orgs: 40% org-1, 30% org-2, 20% org-3, 10% org-4
    concat('org-', toString(
        multiIf(
            (rand() % 100) < 40, 1,
            (rand() % 100) < 70, 2,
            (rand() % 100) < 90, 3,
            4
        )
    )) as organization_id,
    concat('asset-', toString((rand() % 500) + 1)) as asset_id,
    -- Weighted scan types: 50% vulnerability, 30% compliance, 20% configuration
    arrayElement(['vulnerability', 'compliance', 'configuration'],
        multiIf(
            (rand() % 100) < 50, 1,
            (rand() % 100) < 80, 2,
            3
        )
    ) as scan_type,
    toUInt32(rand() % 150) as vulnerabilities_found,
    toUInt16(rand() % 20) as critical_count,
    toUInt16(rand() % 40) as high_count,
    toUInt16(rand() % 80) as medium_count,
    toUInt16(rand() % 120) as low_count,
    toUInt32((rand() % 3000) + 300) as scan_duration_seconds,
    now() - toIntervalDay(number % 20) as scanned_at,
    now() - toIntervalDay(number % 20) as created_at
FROM numbers(4000);

-- Generate sample compliance events
INSERT INTO compliance_events
SELECT
    concat('compliance-', toString(number)) as id,
    -- Weighted random orgs: 40% org-1, 30% org-2, 20% org-3, 10% org-4
    concat('org-', toString(
        multiIf(
            (rand() % 100) < 40, 1,
            (rand() % 100) < 70, 2,
            (rand() % 100) < 90, 3,
            4
        )
    )) as organization_id,
    -- Weighted frameworks: 30% GDPR, 25% SOC2, 20% ISO27001, 15% PCI-DSS, 10% HIPAA
    arrayElement(['GDPR', 'SOC2', 'ISO27001', 'PCI-DSS', 'HIPAA', 'NIST', 'CIS'],
        multiIf(
            (rand() % 100) < 30, 1,
            (rand() % 100) < 55, 2,
            (rand() % 100) < 75, 3,
            (rand() % 100) < 90, 4,
            5
        )
    ) as framework,
    concat('Control-', toString((rand() % 200) + 1)) as control_id,
    -- Weighted status: 65% passed, 25% failed, 10% not_applicable
    arrayElement(['passed', 'failed', 'not_applicable'],
        multiIf(
            (rand() % 100) < 65, 1,
            (rand() % 100) < 90, 2,
            3
        )
    ) as status,
    concat('Evidence for control ', toString((rand() % 200) + 1), ' - ', arrayElement(['Passed audit', 'Failed check', 'Not applicable', 'Pending review', 'Remediated'], (rand() % 5) + 1)) as evidence,
    now() - toIntervalDay(number % 20) as timestamp,
    now() - toIntervalDay(number % 20) as created_at
FROM numbers(3000);

-- Display counts and sample data
SELECT 'Data Loading Summary' as info;

SELECT
    'vulnerabilities' as table_name,
    count(*) as total_records,
    min(created_at) as earliest_date,
    max(created_at) as latest_date
FROM vulnerabilities
UNION ALL
SELECT
    'security_scores' as table_name,
    count(*) as total_records,
    min(timestamp) as earliest_date,
    max(timestamp) as latest_date
FROM security_scores
UNION ALL
SELECT
    'assets' as table_name,
    count(*) as total_records,
    min(created_at) as earliest_date,
    max(created_at) as latest_date
FROM assets
UNION ALL
SELECT
    'scan_results' as table_name,
    count(*) as total_records,
    min(created_at) as earliest_date,
    max(created_at) as latest_date
FROM scan_results
UNION ALL
SELECT
    'compliance_events' as table_name,
    count(*) as total_records,
    min(created_at) as earliest_date,
    max(created_at) as latest_date
FROM compliance_events
ORDER BY table_name;

-- Sample query: Vulnerabilities by Severity
SELECT 'Sample: Vulnerabilities by Severity' as info;
SELECT severity, count(*) as count
FROM vulnerabilities
GROUP BY severity
ORDER BY count DESC;

-- Sample query: Top Organizations by Vulnerability Count
SELECT 'Sample: Top Organizations by Vulnerabilities' as info;
SELECT organization_id, count(*) as vulnerability_count
FROM vulnerabilities
WHERE status = 'open'
GROUP BY organization_id
ORDER BY vulnerability_count DESC
LIMIT 5;

-- Sample query: Critical Assets
SELECT 'Sample: Critical Assets' as info;
SELECT name, type as asset_type, criticality, last_scan_at
FROM assets
WHERE criticality = 'critical'
ORDER BY last_scan_at DESC
LIMIT 10;

SELECT 'ClickHouse seed data loaded successfully!' as status;
