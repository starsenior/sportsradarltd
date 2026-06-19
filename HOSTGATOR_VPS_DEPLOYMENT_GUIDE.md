# Sports Radar Ltd - HostGator VPS Deployment Guide

**Version:** 2.0  
**Last Updated:** January 4, 2026  
**Target Platform:** HostGator Snappy 4000 - NVMe 8 VPS  
**Author:** Manus AI

---

## Executive Summary

This document provides comprehensive instructions for deploying the Sports Radar Ltd e-commerce website to a HostGator Snappy 4000 VPS. The deployment utilizes modern DevOps practices including PM2 process management, Nginx reverse proxy, and automated SSL certificate management with Let's Encrypt. The target server runs AlmaLinux 9 with 4 vCPU cores, 8GB DDR5 RAM, and 200GB NVMe storage, which provides excellent performance for this Node.js application.

---

## Server Specifications

The HostGator Snappy 4000 - NVMe 8 VPS provides the following resources for the Sports Radar Ltd application:

| Component | Specification | Application Usage |
|-----------|---------------|-------------------|
| CPU | 4 vCPU (AMD EPYC) | 2 cores for web server, 2 for background tasks |
| Memory | 8 GB DDR5 RAM | ~2GB per Node.js instance + system overhead |
| Storage | 200 GB NVMe | Application, database, uploads, logs |
| Bandwidth | Unmetered | No traffic limitations |
| OS | AlmaLinux 9 | RHEL-compatible, enterprise-grade |
| Access | Full Root + SSH | Complete server control |

---

## Prerequisites

Before beginning the deployment process, ensure you have gathered the following credentials and completed the preliminary setup tasks.

### Required Access Credentials

You will need SSH access to your HostGator VPS. HostGator provides these credentials in your welcome email or through the customer portal. The connection details typically include the server IP address, root username, and either a password or SSH key. If you have cPanel installed, you can also access WHM (Web Host Manager) for additional server management capabilities.

### Required API Credentials

The application integrates with multiple external services. Gather these credentials before deployment:

| Service | Purpose | Where to Obtain |
|---------|---------|-----------------|
| Square | Payment processing | [Square Developer Dashboard](https://developer.squareup.com) |
| UPS | Shipping rates & tracking | [UPS Developer Portal](https://developer.ups.com) |
| USPS | Shipping rates & tracking | [USPS Web Tools](https://developer.usps.com) |
| FedEx | Shipping rates & tracking | [FedEx Developer Portal](https://developer.fedex.com) |
| Veeqo | Inventory management | [Veeqo Settings](https://app.veeqo.com/settings/api) |
| Cloudflare Turnstile | CAPTCHA protection | [Cloudflare Dashboard](https://dash.cloudflare.com) |
| YouTube API | Customer review videos | [Google Cloud Console](https://console.cloud.google.com) |

### Domain Configuration

Your domain name should be pointed to your HostGator VPS IP address before beginning the SSL certificate setup. This typically involves updating the A records in your domain registrar's DNS settings. The propagation may take up to 48 hours, though it often completes within a few hours.

---

## Part 1: Initial Server Setup

### Step 1.1: Connect to Your VPS via SSH

Open your terminal (or PuTTY on Windows) and connect to your server using the credentials provided by HostGator:

```bash
ssh root@YOUR_SERVER_IP
```

If using PuTTY, enter your server IP in the "Host Name" field, ensure port 22 is selected, and click "Open" to establish the connection.

### Step 1.2: Update the System

After connecting, update all system packages to ensure you have the latest security patches:

```bash
dnf update -y
```

This command may take several minutes to complete depending on how many packages require updates.

### Step 1.3: Create Application User

For security purposes, the application should run under a dedicated non-root user account:

```bash
useradd -m -s /bin/bash sportsradar
passwd sportsradar
```

Choose a strong password for this user. You may also want to add this user to the wheel group for sudo access:

```bash
usermod -aG wheel sportsradar
```

### Step 1.4: Create Directory Structure

Create the necessary directories for the application, logs, and configuration files:

```bash
mkdir -p /home/sportsradar/app
mkdir -p /home/sportsradar/logs/{pm2,nginx,cron}
chown -R sportsradar:sportsradar /home/sportsradar
```

---

## Part 2: Install Required Software

### Step 2.1: Install Node.js 20.x

The application requires Node.js 20.x LTS. Install it using the NodeSource repository:

```bash
curl -fsSL https://rpm.nodesource.com/setup_20.x | bash -
dnf install -y nodejs
```

Verify the installation:

```bash
node --version
npm --version
```

### Step 2.2: Install pnpm Package Manager

The project uses pnpm for dependency management, which provides faster installation and better disk space efficiency:

```bash
npm install -g pnpm
pnpm --version
```

### Step 2.3: Install PM2 Process Manager

PM2 keeps your Node.js application running continuously and provides automatic restarts, clustering, and log management:

```bash
npm install -g pm2
pm2 --version
```

Configure PM2 to start automatically on system boot:

```bash
pm2 startup systemd -u sportsradar --hp /home/sportsradar
```

### Step 2.4: Install Nginx

Nginx serves as a reverse proxy, handling SSL termination, static file serving, and load balancing:

```bash
dnf install -y nginx
systemctl enable nginx
systemctl start nginx
```

### Step 2.5: Install Certbot for SSL

Certbot automates the process of obtaining and renewing Let's Encrypt SSL certificates:

```bash
dnf install -y certbot python3-certbot-nginx
```

### Step 2.6: Install MySQL Client

While HostGator provides the MySQL server, you may need the client tools for database management:

```bash
dnf install -y mysql
```

---

## Part 3: Database Setup

### Step 3.1: Create Database via cPanel

If you have cPanel/WHM installed, the easiest method is to use the MySQL Databases interface:

1. Log into cPanel at `https://YOUR_SERVER_IP:2083`
2. Navigate to **Databases** → **MySQL Databases**
3. Create a new database named `sportsradar_db`
4. Create a new user named `sportsradar_user` with a strong password
5. Add the user to the database with **ALL PRIVILEGES**

### Step 3.2: Create Database via Command Line

Alternatively, connect to MySQL as root and run the following commands:

```bash
mysql -u root -p
```

Then execute:

```sql
CREATE DATABASE sportsradar_db 
    CHARACTER SET utf8mb4 
    COLLATE utf8mb4_unicode_ci;

CREATE USER 'sportsradar_user'@'localhost' 
    IDENTIFIED BY 'YOUR_STRONG_PASSWORD';

GRANT ALL PRIVILEGES ON sportsradar_db.* 
    TO 'sportsradar_user'@'localhost';

FLUSH PRIVILEGES;
EXIT;
```

### Step 3.3: Configure MySQL for Node.js Compatibility

Some MySQL configurations may cause issues with the application's GROUP BY queries. If you encounter errors, you may need to adjust the SQL mode. Edit the MySQL configuration file:

```bash
nano /etc/my.cnf
```

Add or modify the following under the `[mysqld]` section:

```ini
[mysqld]
sql_mode = "STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION"
```

Restart MySQL to apply changes:

```bash
systemctl restart mysqld
```

---

## Part 4: Upload Application Files

### Step 4.1: Download Files from Manus

In the Manus Management UI, navigate to the **Code** panel and click **"Download All Files"** to download a ZIP archive of the complete project.

### Step 4.2: Upload via SFTP

Use an SFTP client such as FileZilla, WinSCP, or Cyberduck to upload the files:

1. Connect to your server using SFTP (port 22)
2. Navigate to `/home/sportsradar/app/`
3. Upload all extracted project files, maintaining the directory structure

The final structure should look like:

```
/home/sportsradar/app/
├── client/
├── server/
├── drizzle/
├── shared/
├── scripts/
├── nginx/
├── package.json
├── ecosystem.config.cjs
├── .env.hostgator.example
└── [other project files]
```

### Step 4.3: Set File Permissions

After uploading, ensure proper ownership and permissions:

```bash
chown -R sportsradar:sportsradar /home/sportsradar/app
chmod +x /home/sportsradar/app/scripts/*.sh
```

---

## Part 5: Configure Environment Variables

### Step 5.1: Create Environment File

Copy the example environment file and edit it with your actual credentials:

```bash
cd /home/sportsradar/app
cp .env.hostgator.example .env
nano .env
```

### Step 5.2: Required Environment Variables

The following table lists the critical environment variables that must be configured:

| Variable | Description | Example |
|----------|-------------|---------|
| `DATABASE_URL` | MySQL connection string | `mysql://user:pass@localhost:3306/db` |
| `JWT_SECRET` | Authentication secret (32+ chars) | Generate with `openssl rand -base64 32` |
| `BASE_URL` | Your production domain | `https://sportsradarltd.com` |
| `SMTP_HOST` | Email server hostname | `mail.sportsradarltd.com` |
| `SMTP_PASSWORD` | Email account password | Your email password |
| `SQUARE_ACCESS_TOKEN` | Square API token | From Square Dashboard |
| `UPS_CLIENT_ID` | UPS API credentials | From UPS Developer Portal |
| `USPS_CONSUMER_KEY` | USPS API credentials | From USPS Web Tools |

Refer to the `.env.hostgator.example` file for the complete list of variables and their descriptions.

---

## Part 6: Configure Nginx

### Step 6.1: Copy Nginx Configuration

The project includes a pre-configured Nginx configuration file. Copy it to the Nginx configuration directory:

```bash
cp /home/sportsradar/app/nginx/sportsradar.conf /etc/nginx/conf.d/
```

### Step 6.2: Update Domain Names

Edit the configuration file to replace the placeholder domain with your actual domain:

```bash
nano /etc/nginx/conf.d/sportsradar.conf
```

Find and replace all instances of `sportsradarltd.com` with your domain name.

### Step 6.3: Test and Reload Nginx

Verify the configuration syntax is correct:

```bash
nginx -t
```

If the test passes, reload Nginx to apply the changes:

```bash
systemctl reload nginx
```

---

## Part 7: Obtain SSL Certificate

### Step 7.1: Create ACME Challenge Directory

Create the directory that Certbot uses for domain verification:

```bash
mkdir -p /var/www/certbot
```

### Step 7.2: Obtain Certificate

Run Certbot to obtain your SSL certificate:

```bash
certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

Follow the prompts to enter your email address and agree to the terms of service. Certbot will automatically configure Nginx to use the new certificate.

### Step 7.3: Configure Auto-Renewal

Certbot automatically installs a systemd timer for certificate renewal. Verify it is active:

```bash
systemctl status certbot-renew.timer
```

You can also test the renewal process:

```bash
certbot renew --dry-run
```

---

## Part 8: Deploy the Application

### Step 8.1: Install Dependencies

Switch to the application user and install the Node.js dependencies:

```bash
su - sportsradar
cd /home/sportsradar/app
pnpm install --frozen-lockfile
```

### Step 8.2: Build the Application

Compile the TypeScript code and build the frontend assets:

```bash
pnpm build
```

This command runs both the Vite frontend build and the esbuild backend compilation.

### Step 8.3: Run Database Migrations

Apply the database schema using Drizzle ORM:

```bash
pnpm db:push
```

This creates all necessary tables and applies any pending migrations.

### Step 8.4: Start with PM2

Start the application using the PM2 ecosystem configuration:

```bash
pm2 start ecosystem.config.cjs --env production
```

Save the PM2 process list so it persists across server reboots:

```bash
pm2 save
```

### Step 8.5: Verify Deployment

Check that all processes are running:

```bash
pm2 status
```

You should see the main web application and several cron job processes listed as "online".

---

## Part 9: Post-Deployment Verification

### Step 9.1: Test Website Access

Open your browser and navigate to your domain. Verify the following pages load correctly:

| Page | URL | Expected Result |
|------|-----|-----------------|
| Homepage | `https://yourdomain.com` | Products and hero section visible |
| Products | `https://yourdomain.com/products` | Product catalog displays |
| Admin | `https://yourdomain.com/admin` | Login page appears |
| Cart | `https://yourdomain.com/cart` | Empty cart message |

### Step 9.2: Test Admin Login

Navigate to `/admin` and log in with your admin credentials. If this is a fresh deployment, you may need to create an admin user:

```bash
cd /home/sportsradar/app
node scripts/create-admin.mjs
```

### Step 9.3: Test Payment Processing

Place a test order using Square's sandbox credentials to verify the payment flow works correctly. Check the Square Dashboard for the test transaction.

### Step 9.4: Test Email Delivery

Trigger a test email (such as a password reset or order confirmation) and verify it arrives correctly. Check the application logs if emails fail to send:

```bash
pm2 logs sportsradar-web
```

---

## Part 10: Monitoring and Maintenance

### PM2 Commands Reference

The following commands help you manage and monitor the application:

| Command | Description |
|---------|-------------|
| `pm2 status` | Show status of all processes |
| `pm2 logs` | View all application logs |
| `pm2 logs sportsradar-web` | View web server logs only |
| `pm2 monit` | Real-time monitoring dashboard |
| `pm2 restart all` | Restart all processes |
| `pm2 reload all` | Zero-downtime reload |
| `pm2 stop all` | Stop all processes |
| `pm2 delete all` | Remove all processes |

### Log File Locations

Application logs are stored in the following locations:

| Log Type | Location |
|----------|----------|
| PM2 Web Server | `/home/sportsradar/logs/pm2/out.log` |
| PM2 Errors | `/home/sportsradar/logs/pm2/error.log` |
| Nginx Access | `/home/sportsradar/logs/nginx/access.log` |
| Nginx Errors | `/home/sportsradar/logs/nginx/error.log` |
| Cron Jobs | `/home/sportsradar/logs/cron/*.log` |

### Regular Maintenance Tasks

Perform these tasks regularly to ensure optimal performance:

**Weekly:**
- Review application logs for errors
- Check disk space usage with `df -h`
- Verify backup jobs are completing successfully

**Monthly:**
- Update Node.js dependencies with `pnpm update`
- Review and rotate log files
- Check SSL certificate expiration (auto-renewed, but verify)

**Quarterly:**
- Update system packages with `dnf update`
- Review and update API credentials if needed
- Test disaster recovery procedures

---

## Troubleshooting Guide

### Application Won't Start

If the application fails to start, check the PM2 logs for error messages:

```bash
pm2 logs sportsradar-web --lines 100
```

Common causes include missing environment variables, database connection failures, or port conflicts.

### Database Connection Errors

Verify the DATABASE_URL is correct and the MySQL server is running:

```bash
mysql -u sportsradar_user -p -h localhost sportsradar_db
```

If you receive "Access denied" errors, verify the user privileges were granted correctly.

### Nginx 502 Bad Gateway

This error indicates Nginx cannot connect to the Node.js backend. Verify PM2 is running:

```bash
pm2 status
```

Check that the application is listening on port 3000:

```bash
netstat -tlnp | grep 3000
```

### SSL Certificate Issues

If you encounter SSL errors, verify the certificate files exist:

```bash
ls -la /etc/letsencrypt/live/yourdomain.com/
```

Renew the certificate manually if needed:

```bash
certbot renew --force-renewal
```

### Memory Issues

If the server runs out of memory, consider reducing the number of PM2 instances or increasing the server's RAM allocation. Monitor memory usage with:

```bash
free -h
pm2 monit
```

---

## Security Recommendations

### Firewall Configuration

Configure the firewall to allow only necessary ports:

```bash
firewall-cmd --permanent --add-service=http
firewall-cmd --permanent --add-service=https
firewall-cmd --permanent --add-service=ssh
firewall-cmd --reload
```

### SSH Hardening

Consider disabling password authentication and using SSH keys only:

```bash
nano /etc/ssh/sshd_config
```

Set `PasswordAuthentication no` and restart SSH:

```bash
systemctl restart sshd
```

### Regular Backups

The application includes automated database backups via PM2 cron jobs. Verify backups are being created and consider implementing off-site backup storage.

---

## Support Resources

| Resource | Contact |
|----------|---------|
| HostGator Support | 1-866-96-GATOR or Live Chat via cPanel |
| HostGator Knowledge Base | [hostgator.com/help](https://www.hostgator.com/help) |
| Sports Radar Ltd Admin | admin@sportsradarltd.com |
| Sports Radar Ltd Phone | +1 (352) 503-6825 |

---

## Quick Reference Card

### Essential Commands

```bash
# Check application status
pm2 status

# View logs
pm2 logs

# Restart application
pm2 restart all

# Reload without downtime
pm2 reload all

# Check Nginx status
systemctl status nginx

# Test Nginx config
nginx -t

# Reload Nginx
systemctl reload nginx

# Check SSL certificate
certbot certificates

# Run database migrations
cd /home/sportsradar/app && pnpm db:push
```

### Important File Locations

```
Application:     /home/sportsradar/app/
Environment:     /home/sportsradar/app/.env
PM2 Config:      /home/sportsradar/app/ecosystem.config.cjs
Nginx Config:    /etc/nginx/conf.d/sportsradar.conf
SSL Certs:       /etc/letsencrypt/live/yourdomain.com/
Logs:            /home/sportsradar/logs/
```

---

*This guide was prepared for Sports Radar Ltd deployment to HostGator Snappy 4000 VPS. For questions or issues not covered in this document, please contact the development team.*
