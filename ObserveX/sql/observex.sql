-- ObserveX Observability Cloud
-- MySQL 8.0+ database schema and sample data.

CREATE DATABASE IF NOT EXISTS observex
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE observex;

-- Drop child tables first so this script can be rerun safely.
DROP TABLE IF EXISTS reports;
DROP TABLE IF EXISTS incidents;
DROP TABLE IF EXISTS alerts;
DROP TABLE IF EXISTS metrics;
DROP TABLE IF EXISTS servers;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('Admin', 'Manager', 'Operator') NOT NULL DEFAULT 'Operator',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT chk_users_name_not_empty CHECK (CHAR_LENGTH(TRIM(name)) > 0),
    CONSTRAINT chk_users_email_not_empty CHECK (CHAR_LENGTH(TRIM(email)) > 0)
) ENGINE=InnoDB;

CREATE TABLE servers (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    server_name VARCHAR(150) NOT NULL,
    ip_address VARCHAR(45) NOT NULL,
    location VARCHAR(150) NOT NULL,
    status ENUM('Online', 'Offline', 'Maintenance', 'Degraded') NOT NULL DEFAULT 'Online',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_servers_name UNIQUE (server_name),
    CONSTRAINT uq_servers_ip_address UNIQUE (ip_address),
    CONSTRAINT chk_servers_name_not_empty CHECK (CHAR_LENGTH(TRIM(server_name)) > 0),
    CONSTRAINT chk_servers_location_not_empty CHECK (CHAR_LENGTH(TRIM(location)) > 0)
) ENGINE=InnoDB;

CREATE TABLE metrics (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    server_id BIGINT UNSIGNED NOT NULL,
    cpu_usage DECIMAL(5,2) NOT NULL,
    memory_usage DECIMAL(5,2) NOT NULL,
    disk_usage DECIMAL(5,2) NOT NULL,
    network_usage DECIMAL(12,2) NOT NULL,
    recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_metrics_server
        FOREIGN KEY (server_id) REFERENCES servers(id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    CONSTRAINT chk_metrics_cpu CHECK (cpu_usage BETWEEN 0 AND 100),
    CONSTRAINT chk_metrics_memory CHECK (memory_usage BETWEEN 0 AND 100),
    CONSTRAINT chk_metrics_disk CHECK (disk_usage BETWEEN 0 AND 100),
    CONSTRAINT chk_metrics_network CHECK (network_usage >= 0),
    INDEX idx_metrics_server_recorded (server_id, recorded_at)
) ENGINE=InnoDB;

CREATE TABLE alerts (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    server_id BIGINT UNSIGNED NOT NULL,
    alert_type ENUM(
        'CPU Usage',
        'Memory Usage',
        'Disk Usage',
        'Network Usage',
        'Server Down'
    ) NOT NULL,
    severity ENUM('Low', 'Medium', 'High', 'Critical') NOT NULL,
    status ENUM('Open', 'Acknowledged', 'Resolved') NOT NULL DEFAULT 'Open',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_alerts_server
        FOREIGN KEY (server_id) REFERENCES servers(id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    INDEX idx_alerts_server (server_id),
    INDEX idx_alerts_status_severity (status, severity),
    INDEX idx_alerts_created_at (created_at)
) ENGINE=InnoDB;

CREATE TABLE incidents (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    server_id BIGINT UNSIGNED NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    priority ENUM('Low', 'Medium', 'High', 'Critical') NOT NULL,
    status ENUM('Open', 'Assigned', 'In Progress', 'Resolved', 'Closed') NOT NULL DEFAULT 'Open',
    assigned_to BIGINT UNSIGNED NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_incidents_server
        FOREIGN KEY (server_id) REFERENCES servers(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT fk_incidents_assigned_user
        FOREIGN KEY (assigned_to) REFERENCES users(id)
        ON UPDATE CASCADE
        ON DELETE SET NULL,
    CONSTRAINT chk_incidents_title_not_empty CHECK (CHAR_LENGTH(TRIM(title)) > 0),
    CONSTRAINT chk_incidents_description_not_empty CHECK (CHAR_LENGTH(TRIM(description)) > 0),
    INDEX idx_incidents_server (server_id),
    INDEX idx_incidents_assigned_to (assigned_to),
    INDEX idx_incidents_status_priority (status, priority)
) ENGINE=InnoDB;

CREATE TABLE reports (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    report_name VARCHAR(200) NOT NULL,
    generated_by BIGINT UNSIGNED NOT NULL,
    generated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_reports_generated_user
        FOREIGN KEY (generated_by) REFERENCES users(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT chk_reports_name_not_empty CHECK (CHAR_LENGTH(TRIM(report_name)) > 0),
    INDEX idx_reports_generated_by (generated_by),
    INDEX idx_reports_generated_at (generated_at)
) ENGINE=InnoDB;

START TRANSACTION;

-- Development seed password for all sample users: ObserveX@123
-- Replace these credentials before using the application outside local development.
INSERT INTO users (id, name, email, password, role, created_at) VALUES
    (1, 'Aarav Sharma', 'admin@observex.example', '$2b$12$sXdrPyrJuJefzHgNTjJQI.cMGa7xCoikWSs5OnSw1w4zZ0EcL4N76', 'Admin', '2026-06-01 09:00:00'),
    (2, 'Meera Iyer', 'manager@observex.example', '$2b$12$sXdrPyrJuJefzHgNTjJQI.cMGa7xCoikWSs5OnSw1w4zZ0EcL4N76', 'Manager', '2026-06-01 09:15:00'),
    (3, 'Rohan Patel', 'operator1@observex.example', '$2b$12$sXdrPyrJuJefzHgNTjJQI.cMGa7xCoikWSs5OnSw1w4zZ0EcL4N76', 'Operator', '2026-06-01 09:30:00'),
    (4, 'Ananya Rao', 'operator2@observex.example', '$2b$12$sXdrPyrJuJefzHgNTjJQI.cMGa7xCoikWSs5OnSw1w4zZ0EcL4N76', 'Operator', '2026-06-01 09:45:00');

INSERT INTO servers (id, server_name, ip_address, location, status, created_at) VALUES
    (1, 'web-prod-01', '10.0.1.10', 'AWS ap-south-1a', 'Online', '2026-06-02 10:00:00'),
    (2, 'api-prod-01', '10.0.2.20', 'AWS ap-south-1b', 'Degraded', '2026-06-02 10:05:00'),
    (3, 'mysql-prod-01', '10.0.3.30', 'AWS ap-south-1a', 'Online', '2026-06-02 10:10:00'),
    (4, 'worker-stage-01', '10.1.1.40', 'AWS ap-south-1c', 'Maintenance', '2026-06-02 10:15:00');

-- Resource usage values are percentages; network usage is measured in Mbps.
INSERT INTO metrics (
    id,
    server_id,
    cpu_usage,
    memory_usage,
    disk_usage,
    network_usage,
    recorded_at
) VALUES
    (1, 1, 42.50, 61.20, 55.00, 125.75, '2026-06-13 08:00:00'),
    (2, 1, 48.10, 63.40, 55.10, 142.30, '2026-06-13 08:05:00'),
    (3, 2, 91.75, 84.60, 70.20, 310.90, '2026-06-13 08:00:00'),
    (4, 2, 94.20, 86.10, 70.40, 355.40, '2026-06-13 08:05:00'),
    (5, 3, 37.80, 72.50, 68.30, 88.10, '2026-06-13 08:00:00'),
    (6, 4, 5.20, 18.40, 42.00, 4.75, '2026-06-13 08:00:00');

INSERT INTO alerts (id, server_id, alert_type, severity, status, created_at) VALUES
    (1, 2, 'CPU Usage', 'Critical', 'Open', '2026-06-13 08:01:00'),
    (2, 2, 'Memory Usage', 'High', 'Acknowledged', '2026-06-13 08:02:00'),
    (3, 3, 'Disk Usage', 'Medium', 'Open', '2026-06-13 08:03:00'),
    (4, 4, 'Server Down', 'Low', 'Resolved', '2026-06-12 18:30:00');

INSERT INTO incidents (
    id,
    server_id,
    title,
    description,
    priority,
    status,
    assigned_to,
    created_at
) VALUES
    (1, 2, 'Production API latency spike', 'API response times increased after sustained CPU saturation.', 'Critical', 'In Progress', 3, '2026-06-13 08:10:00'),
    (2, 3, 'Database disk capacity warning', 'Database disk usage crossed the configured warning threshold.', 'High', 'Assigned', 4, '2026-06-13 08:15:00'),
    (3, 4, 'Staging worker maintenance', 'Worker was intentionally stopped during scheduled maintenance.', 'Low', 'Resolved', 3, '2026-06-12 18:35:00');

INSERT INTO reports (id, report_name, generated_by, generated_at) VALUES
    (1, 'Daily Infrastructure Health Summary', 2, '2026-06-13 09:00:00'),
    (2, 'Weekly Critical Alerts Analysis', 1, '2026-06-13 09:15:00'),
    (3, 'Executive Operations Summary', 2, '2026-06-13 09:30:00');

COMMIT;
