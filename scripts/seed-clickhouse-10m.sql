-- Seed 10 Million Records in ClickHouse with Weighted Random Distribution
-- Distribution: 5M vulnerabilities, 2M scan_results, 1.5M compliance_events, 1M security_scores, 500k assets
-- Organizations: 4 orgs with weighted distribution (40% org-1, 30% org-2, 20% org-3, 10% org-4)
-- Uses weighted random distributions for realistic data patterns across all dimensions
-- Optimized for ClickHouse batch insertion performance

-- Use the analytics database
USE analytics;

-- Clear existing data for a clean 10M insert
TRUNCATE TABLE vulnerabilities;
TRUNCATE TABLE security_scores;
TRUNCATE TABLE assets;
TRUNCATE TABLE scan_results;
TRUNCATE TABLE compliance_events;

SET max_insert_threads = 8;
SET max_threads = 8;
SET max_partitions_per_insert_block = 1000;
SET max_insert_block_size = 1000000;

SELECT 'Starting 10M record insertion...' as status;
SELECT now() as start_time;

-- Detach materialized views to avoid partition issues during bulk insert
-- They will be reattached after data insertion
SELECT 'Detaching materialized views for bulk insert...' as status;
DETACH TABLE IF EXISTS vulnerabilities_daily_summary;
DETACH TABLE IF EXISTS org_security_score_summary;
DETACH TABLE IF EXISTS asset_vulnerability_counts;

-- 1. Generate 500,000 Assets
-- Assets are the foundation for other tables
SELECT '1/5: Inserting 500,000 assets...' as status;
INSERT INTO assets
SELECT
    concat('asset-', toString(number)) as id,
    -- Weighted orgs: 40% org-1, 30% org-2, 20% org-3, 10% org-4
    concat('org-', toString(
        multiIf(
            (rand() % 100) < 40, 1,
            (rand() % 100) < 70, 2,
            (rand() % 100) < 90, 3,
            4
        )
    )) as organization_id,
    if(number % 5 = 0, concat('team-', toString((number % 20) + 1)), NULL) as team_id,
    concat('Asset-', toString(number)) as name,
    -- Weighted asset types: 35% server, 20% workstation, 15% application, 12% database, 10% cloud_instance, 8% other
    arrayElement(['server', 'workstation', 'application', 'database', 'cloud_instance', 'container', 'vm', 'network_device'],
        multiIf(
            (rand() % 100) < 35, 1,
            (rand() % 100) < 55, 2,
            (rand() % 100) < 70, 3,
            (rand() % 100) < 82, 4,
            (rand() % 100) < 92, 5,
            (number % 3) + 6
        )
    ) as type,
    concat('10.', toString((number / 65536) % 256), '.', toString((number / 256) % 256), '.', toString(number % 256)) as ip_address,
    concat('host-', toString(number), '.internal.example.com') as hostname,
    concat(
        arrayElement(['Ubuntu', 'CentOS', 'RHEL', 'Windows Server', 'Debian', 'Alpine', 'Amazon Linux', 'CoreOS'], (number % 8) + 1),
        ' ',
        toString(((number % 10) + 18))
    ) as operating_system,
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
    [
        arrayElement(['infrastructure', 'security', 'application', 'database', 'frontend', 'backend', 'network'], (number % 7) + 1),
        arrayElement(['monitored', 'production', 'customer-facing', 'internal'], (number % 4) + 1)
    ] as tags,
    now() - toIntervalDay((number % 365)) - toIntervalHour((number % 24)) as last_scan_at,
    now() - toIntervalDay((number % 730)) as created_at,
    now() - toIntervalDay((number % 365)) as updated_at
FROM numbers(500000);

SELECT concat('Assets inserted: ', toString(count(*)), ' records') as status FROM assets;

-- 2. Generate 5,000,000 Vulnerabilities
-- Most data will be in vulnerabilities for realistic analytics workload
SELECT '2/5: Inserting 5,000,000 vulnerabilities...' as status;
INSERT INTO vulnerabilities
SELECT
    concat('vuln-', toString(number)) as id,
    -- Weighted orgs: 40% org-1, 30% org-2, 20% org-3, 10% org-4
    concat('org-', toString(
        multiIf(
            (rand() % 100) < 40, 1,
            (rand() % 100) < 70, 2,
            (rand() % 100) < 90, 3,
            4
        )
    )) as organization_id,
    if(number % 5 = 0, concat('team-', toString((number % 20) + 1)), NULL) as team_id,
    concat('CVE-', toString(2020 + (number % 5)), '-', toString(10000 + (number % 90000))) as cve_id,
    concat(
        arrayElement(['SQL Injection', 'Cross-Site Scripting', 'Buffer Overflow', 'Authentication Bypass', 'Remote Code Execution', 'Privilege Escalation', 'Information Disclosure', 'Denial of Service', 'CSRF', 'Path Traversal'], (number % 10) + 1),
        ' in ',
        arrayElement(['Web Application', 'API Endpoint', 'Database Layer', 'Authentication System', 'File Handler', 'Network Service', 'Container Runtime', 'Third-party Library'], (number % 8) + 1)
    ) as title,
    concat(
        'Critical security vulnerability discovered affecting ',
        arrayElement(['production systems', 'staging environments', 'development infrastructure', 'customer-facing services', 'internal tools'], (number % 5) + 1),
        '. Immediate remediation required. Impact: ',
        arrayElement(['data exposure', 'service disruption', 'unauthorized access', 'data integrity', 'availability'], (number % 5) + 1),
        '. Vector: ',
        arrayElement(['network', 'local', 'adjacent', 'physical'], (number % 4) + 1),
        '. Exploit complexity: ',
        arrayElement(['low', 'medium', 'high'], (number % 3) + 1),
        '.'
    ) as description,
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
    concat('asset-', toString(number % 500000)) as affected_asset,
    if(number % 3 = 0, concat(toString((number % 10) + 1), '.', toString((number % 20)), '.', toString((number % 30))), NULL) as affected_version,
    if(number % 3 = 0, concat(toString((number % 10) + 2), '.', toString((number % 20)), '.', toString((number % 30) + 1)), NULL) as fixed_version,
    toFloat32(1.0 + (number % 90) / 10.0) as cvss_score,
    now() - toIntervalDay((number % 180)) - toIntervalHour((number % 24)) - toIntervalMinute((number % 60)) as discovered_at,
    if(number % 4 = 3, now() - toIntervalDay((number % 90)) - toIntervalHour((number % 24)), NULL) as resolved_at,
    if(number % 3 = 0, concat('user-', toString((number % 1000) + 1)), NULL) as assigned_to,
    [
        arrayElement(['web', 'database', 'network', 'api', 'infrastructure', 'application', 'security', 'compliance'], (number % 8) + 1),
        arrayElement(['cve', 'owasp-top-10', 'zero-day', 'known-exploit', 'patched'], (number % 5) + 1)
    ] as tags,
    concat(
        '{"vulnerability_type":"',
        arrayElement(['SQL Injection', 'XSS', 'CSRF', 'Buffer Overflow', 'Authentication Bypass', 'RCE', 'XXE', 'SSRF', 'Deserialization', 'Memory Corruption'], (number % 10) + 1),
        '","attack_vector":"',
        arrayElement(['Network', 'Local', 'Adjacent', 'Physical'], (number % 4) + 1),
        '","attack_complexity":"',
        arrayElement(['Low', 'High'], (number % 2) + 1),
        '","privileges_required":"',
        arrayElement(['None', 'Low', 'High'], (number % 3) + 1),
        '","user_interaction":"',
        arrayElement(['None', 'Required'], (number % 2) + 1),
        '","scope":"',
        arrayElement(['Unchanged', 'Changed'], (number % 2) + 1),
        '","confidentiality_impact":"',
        arrayElement(['None', 'Low', 'High'], (number % 3) + 1),
        '","integrity_impact":"',
        arrayElement(['None', 'Low', 'High'], (number % 3) + 1),
        '","availability_impact":"',
        arrayElement(['None', 'Low', 'High'], (number % 3) + 1),
        '"}'
    ) as metadata,
    now() - toIntervalDay((number % 180)) as created_at,
    now() - toIntervalDay((number % 180)) as updated_at
FROM numbers(5000000);

SELECT concat('Vulnerabilities inserted: ', toString(count(*)), ' records') as status FROM vulnerabilities;

-- 3. Generate 1,000,000 Security Scores (time-series data)
SELECT '3/5: Inserting 1,000,000 security scores...' as status;
INSERT INTO security_scores
SELECT
    -- Weighted orgs: 40% org-1, 30% org-2, 20% org-3, 10% org-4
    concat('org-', toString(
        multiIf(
            (rand() % 100) < 40, 1,
            (rand() % 100) < 70, 2,
            (rand() % 100) < 90, 3,
            4
        )
    )) as organization_id,
    if(number % 5 = 0, concat('team-', toString((number % 20) + 1)), NULL) as team_id,
    toFloat32(10.0 + (number % 90)) as score,
    -- Weighted categories: 25% overall, 20% network, 20% application, 15% infrastructure, 10% data, 10% other
    arrayElement(['overall', 'network', 'application', 'infrastructure', 'data', 'compliance', 'endpoint', 'cloud'],
        multiIf(
            (rand() % 100) < 25, 1,
            (rand() % 100) < 45, 2,
            (rand() % 100) < 65, 3,
            (rand() % 100) < 80, 4,
            (rand() % 100) < 90, 5,
            (number % 3) + 6
        )
    ) as category,
    now() - toIntervalDay((number % 180)) - toIntervalHour((number % 24)) as timestamp,
    concat(
        '{"vulnerabilities_count":',
        toString(number % 1000),
        ',"patches_applied":',
        toString(number % 500),
        ',"score_change":',
        toString((number % 40) - 20),
        ',"trend":"',
        arrayElement(['improving', 'declining', 'stable'], (number % 3) + 1),
        '","last_scan":"',
        toString(now() - toIntervalDay((number % 30))),
        '"}'
    ) as metadata
FROM numbers(1000000);

SELECT concat('Security scores inserted: ', toString(count(*)), ' records') as status FROM security_scores;

-- 4. Generate 2,000,000 Scan Results
SELECT '4/5: Inserting 2,000,000 scan results...' as status;
INSERT INTO scan_results
SELECT
    concat('scan-', toString(number)) as id,
    -- Weighted orgs: 40% org-1, 30% org-2, 20% org-3, 10% org-4
    concat('org-', toString(
        multiIf(
            (rand() % 100) < 40, 1,
            (rand() % 100) < 70, 2,
            (rand() % 100) < 90, 3,
            4
        )
    )) as organization_id,
    concat('asset-', toString(number % 500000)) as asset_id,
    -- Weighted scan types: 50% vulnerability, 20% compliance, 15% configuration, 10% network, 5% other
    arrayElement(['vulnerability', 'compliance', 'configuration', 'network', 'malware', 'patch', 'web', 'container'],
        multiIf(
            (rand() % 100) < 50, 1,
            (rand() % 100) < 70, 2,
            (rand() % 100) < 85, 3,
            (rand() % 100) < 95, 4,
            (number % 4) + 5
        )
    ) as scan_type,
    toUInt32(number % 500) as vulnerabilities_found,
    toUInt16(number % 50) as critical_count,
    toUInt16(number % 100) as high_count,
    toUInt16(number % 150) as medium_count,
    toUInt16(number % 200) as low_count,
    toUInt32(30 + (number % 7200)) as scan_duration_seconds,
    now() - toIntervalDay((number % 180)) - toIntervalHour((number % 24)) - toIntervalMinute((number % 60)) as scanned_at,
    now() - toIntervalDay((number % 180)) as created_at
FROM numbers(2000000);

SELECT concat('Scan results inserted: ', toString(count(*)), ' records') as status FROM scan_results;

-- 5. Generate 1,500,000 Compliance Events
SELECT '5/5: Inserting 1,500,000 compliance events...' as status;
INSERT INTO compliance_events
SELECT
    concat('compliance-', toString(number)) as id,
    -- Weighted orgs: 40% org-1, 30% org-2, 20% org-3, 10% org-4
    concat('org-', toString(
        multiIf(
            (rand() % 100) < 40, 1,
            (rand() % 100) < 70, 2,
            (rand() % 100) < 90, 3,
            4
        )
    )) as organization_id,
    -- Weighted frameworks: 30% GDPR, 25% SOC2, 20% ISO27001, 15% PCI-DSS, 10% other
    arrayElement(['GDPR', 'SOC2', 'ISO27001', 'PCI-DSS', 'HIPAA', 'NIST', 'CIS', 'COBIT', 'FISMA', 'CCPA'],
        multiIf(
            (rand() % 100) < 30, 1,
            (rand() % 100) < 55, 2,
            (rand() % 100) < 75, 3,
            (rand() % 100) < 90, 4,
            (number % 6) + 5
        )
    ) as framework,
    concat(
        arrayElement(['AC', 'AU', 'AT', 'CM', 'CP', 'IA', 'IR', 'MA', 'MP', 'PS', 'PE', 'PL', 'PM', 'RA', 'CA', 'SC', 'SI', 'SA'], (number % 18) + 1),
        '-',
        toString((number % 50) + 1)
    ) as control_id,
    -- Weighted status: 65% passed, 25% failed, 10% not_applicable
    arrayElement(['passed', 'failed', 'not_applicable'],
        multiIf(
            (rand() % 100) < 65, 1,
            (rand() % 100) < 90, 2,
            3
        )
    ) as status,
    concat(
        arrayElement([
            'Automated security control test',
            'Manual compliance verification',
            'System configuration audit',
            'Access control review',
            'Data encryption check',
            'Backup verification',
            'Incident response drill',
            'Security awareness training',
            'Vulnerability assessment',
            'Penetration testing result'
        ], (number % 10) + 1),
        ' - Control ',
        toString((number % 50) + 1),
        ': ',
        arrayElement(['Compliant', 'Non-compliant', 'Partially compliant', 'Under remediation', 'Waived'], (number % 5) + 1),
        '. Last assessed: ',
        toString(now() - toIntervalDay((number % 90)))
    ) as evidence,
    now() - toIntervalDay((number % 180)) - toIntervalHour((number % 24)) as timestamp,
    now() - toIntervalDay((number % 180)) as created_at
FROM numbers(1500000);

SELECT concat('Compliance events inserted: ', toString(count(*)), ' records') as status FROM compliance_events;

-- Reattach materialized views
-- Note: Materialized views will NOT be automatically populated with existing data
-- They only capture new inserts. To populate them, you would need to recreate them.
SELECT 'Reattaching materialized views...' as status;
ATTACH TABLE vulnerabilities_daily_summary;
ATTACH TABLE org_security_score_summary;
ATTACH TABLE asset_vulnerability_counts;

SELECT 'Materialized views reattached successfully' as status;

-- Final Summary
SELECT '=' as separator, '=' as separator2, '=' as separator3, '=' as separator4, '=' as separator5;
SELECT 'FINAL DATA SUMMARY - 10M Records Loaded' as status;
SELECT '=' as separator, '=' as separator2, '=' as separator3, '=' as separator4, '=' as separator5;

SELECT
    'assets' as table_name,
    count(*) as total_records,
    formatReadableSize(sum(data_compressed_bytes)) as compressed_size,
    formatReadableSize(sum(data_uncompressed_bytes)) as uncompressed_size,
    min(created_at) as earliest_date,
    max(created_at) as latest_date
FROM assets
JOIN system.parts ON table = 'assets' AND database = 'analytics' AND active = 1
UNION ALL
SELECT
    'vulnerabilities' as table_name,
    count(*) as total_records,
    formatReadableSize(sum(data_compressed_bytes)) as compressed_size,
    formatReadableSize(sum(data_uncompressed_bytes)) as uncompressed_size,
    min(created_at) as earliest_date,
    max(created_at) as latest_date
FROM vulnerabilities
JOIN system.parts ON table = 'vulnerabilities' AND database = 'analytics' AND active = 1
UNION ALL
SELECT
    'security_scores' as table_name,
    count(*) as total_records,
    formatReadableSize(sum(data_compressed_bytes)) as compressed_size,
    formatReadableSize(sum(data_uncompressed_bytes)) as uncompressed_size,
    min(timestamp) as earliest_date,
    max(timestamp) as latest_date
FROM security_scores
JOIN system.parts ON table = 'security_scores' AND database = 'analytics' AND active = 1
UNION ALL
SELECT
    'scan_results' as table_name,
    count(*) as total_records,
    formatReadableSize(sum(data_compressed_bytes)) as compressed_size,
    formatReadableSize(sum(data_uncompressed_bytes)) as uncompressed_size,
    min(created_at) as earliest_date,
    max(created_at) as latest_date
FROM scan_results
JOIN system.parts ON table = 'scan_results' AND database = 'analytics' AND active = 1
UNION ALL
SELECT
    'compliance_events' as table_name,
    count(*) as total_records,
    formatReadableSize(sum(data_compressed_bytes)) as compressed_size,
    formatReadableSize(sum(data_uncompressed_bytes)) as uncompressed_size,
    min(created_at) as earliest_date,
    max(created_at) as latest_date
FROM compliance_events
JOIN system.parts ON table = 'compliance_events' AND database = 'analytics' AND active = 1
ORDER BY table_name;

-- Calculate total
SELECT
    'TOTAL' as table_name,
    (SELECT count(*) FROM assets) +
    (SELECT count(*) FROM vulnerabilities) +
    (SELECT count(*) FROM security_scores) +
    (SELECT count(*) FROM scan_results) +
    (SELECT count(*) FROM compliance_events) as total_records;

-- Sample analytics queries to verify data
SELECT '=' as separator, '=' as separator2, '=' as separator3;
SELECT 'Sample Analytics - Vulnerabilities by Severity' as query_type;
SELECT severity, count(*) as count, round(count(*) * 100.0 / (SELECT count(*) FROM vulnerabilities), 2) as percentage
FROM vulnerabilities
GROUP BY severity
ORDER BY count DESC;

SELECT '=' as separator, '=' as separator2, '=' as separator3;
SELECT 'Sample Analytics - Open Vulnerabilities by Organization (Top 10)' as query_type;
SELECT organization_id, count(*) as open_vulnerabilities
FROM vulnerabilities
WHERE status = 'open'
GROUP BY organization_id
ORDER BY open_vulnerabilities DESC
LIMIT 10;

SELECT '=' as separator, '=' as separator2, '=' as separator3;
SELECT 'Sample Analytics - Average Security Score by Category' as query_type;
SELECT category, round(avg(score), 2) as avg_score, count(*) as measurements
FROM security_scores
GROUP BY category
ORDER BY avg_score DESC;

SELECT '=' as separator, '=' as separator2, '=' as separator3;
SELECT 'Sample Analytics - Scan Results by Type' as query_type;
SELECT scan_type, count(*) as scan_count, sum(vulnerabilities_found) as total_vulns_found
FROM scan_results
GROUP BY scan_type
ORDER BY scan_count DESC;

SELECT '=' as separator, '=' as separator2, '=' as separator3;
SELECT 'Sample Analytics - Compliance Status Distribution' as query_type;
SELECT status, count(*) as count, round(count(*) * 100.0 / (SELECT count(*) FROM compliance_events), 2) as percentage
FROM compliance_events
GROUP BY status
ORDER BY count DESC;

SELECT now() as end_time;
SELECT '10 Million records successfully loaded into ClickHouse!' as final_status;