-- ============================================================
-- Sports Radar Ltd - Database Setup Script for HostGator
-- ============================================================
-- Run this script in phpMyAdmin or via MySQL CLI to create
-- the database and user for the application.
-- 
-- IMPORTANT: Replace placeholders before running:
--   - YOUR_STRONG_PASSWORD: Use a secure password (min 16 chars)
--   - sportsradar_db: Your database name
--   - sportsradar_user: Your database username
-- ============================================================

-- Create the database
CREATE DATABASE IF NOT EXISTS sportsradar_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

-- Create the application user
CREATE USER IF NOT EXISTS 'sportsradar_user'@'localhost' 
    IDENTIFIED BY 'YOUR_STRONG_PASSWORD';

-- Grant privileges to the user
GRANT ALL PRIVILEGES ON sportsradar_db.* TO 'sportsradar_user'@'localhost';

-- Apply privilege changes
FLUSH PRIVILEGES;

-- ============================================================
-- MySQL Configuration for Node.js Compatibility
-- ============================================================
-- These settings may need to be adjusted in my.cnf or via cPanel
-- if you encounter issues with GROUP BY queries

-- Disable ONLY_FULL_GROUP_BY mode (if needed)
-- SET GLOBAL sql_mode=(SELECT REPLACE(@@sql_mode,'ONLY_FULL_GROUP_BY',''));

-- ============================================================
-- Verify Setup
-- ============================================================
-- Run these queries to verify the setup:

-- Show databases
SHOW DATABASES LIKE 'sportsradar%';

-- Show user privileges
SHOW GRANTS FOR 'sportsradar_user'@'localhost';

-- ============================================================
-- Connection String Format
-- ============================================================
-- After running this script, your DATABASE_URL should be:
-- mysql://sportsradar_user:YOUR_STRONG_PASSWORD@localhost:3306/sportsradar_db
-- 
-- For HostGator with cPanel, the format might be:
-- mysql://cpanel_username_dbuser:password@localhost:3306/cpanel_username_dbname
-- ============================================================
