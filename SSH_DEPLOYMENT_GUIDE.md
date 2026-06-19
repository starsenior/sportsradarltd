# Sports Radar Ltd - SSH/PuTTY Deployment Guide for HostGator VPS

This guide provides a complete step-by-step walkthrough for deploying the Sports Radar Ltd website to your HostGator Snappy 4000 VPS using PuTTY. This approach bypasses cPanel and gives you full control over the Node.js application.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Part 1: Connect via PuTTY](#part-1-connect-via-putty)
3. [Part 2: Install Server Software](#part-2-install-server-software)
4. [Part 3: Create MySQL Database](#part-3-create-mysql-database)
5. [Part 4: Upload Project Files](#part-4-upload-project-files)
6. [Part 5: Configure Environment](#part-5-configure-environment)
7. [Part 6: Build and Deploy](#part-6-build-and-deploy)
8. [Part 7: Configure PM2](#part-7-configure-pm2)
9. [Part 8: Configure Nginx](#part-8-configure-nginx)
10. [Part 9: Install SSL](#part-9-install-ssl)
11. [Part 10: Firewall Setup](#part-10-firewall-setup)
12. [Troubleshooting](#troubleshooting)
13. [Maintenance Commands](#maintenance-commands)

---

## Prerequisites

Before you begin, gather the following information from your HostGator account:

| Item | Where to Find It |
|------|------------------|
| VPS IP Address | HostGator Portal → VPS Management |
| Root Password | Email from HostGator or reset in portal |
| Domain Name | Your registered domain |

**Software to Download:**

| Software | Purpose | Download Link |
|----------|---------|---------------|
| PuTTY | SSH Terminal | https://www.putty.org/ |
| WinSCP | File Transfer | https://winscp.net/ |

---

## Part 1: Connect via PuTTY

### Step 1.1: Launch PuTTY

Open PuTTY on your Windows computer. You will see the PuTTY Configuration window.

### Step 1.2: Configure Connection

In the PuTTY Configuration window:

1. **Host Name (or IP address):** Enter your VPS IP address (e.g., `192.168.1.100`)
2. **Port:** `22`
3. **Connection type:** Select `SSH`
4. **Saved Sessions:** Type `HostGator VPS` and click **Save** (for future use)

### Step 1.3: Connect

Click the **Open** button. A terminal window will appear.

### Step 1.4: Login

When prompted, enter your credentials:

```
login as: root
root@192.168.1.100's password: [type your password, it won't show]
```

You should now see a command prompt like:
```
root@your-server:~#
```

**Congratulations!** You are now connected to your VPS.

---

## Part 2: Install Server Software

Copy and paste each command below into PuTTY. To paste in PuTTY, simply **right-click** in the terminal window.

### Step 2.1: Update System

```bash
apt update && apt upgrade -y
```

Wait for this to complete (1-3 minutes).

### Step 2.2: Install Node.js 22

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt install -y nodejs
```

### Step 2.3: Verify Node.js Installation

```bash
node --version
npm --version
```

You should see versions like `v22.x.x` and `10.x.x`.

### Step 2.4: Install pnpm Package Manager

```bash
npm install -g pnpm
```

### Step 2.5: Install PM2 Process Manager

```bash
npm install -g pm2
```

### Step 2.6: Install Nginx Web Server

```bash
apt install -y nginx
```

### Step 2.7: Install MySQL Server

```bash
apt install -y mysql-server
```

### Step 2.8: Secure MySQL Installation

```bash
mysql_secure_installation
```

Follow the prompts:
- **VALIDATE PASSWORD component:** Press `N` (No)
- **New password:** Enter a strong root password
- **Re-enter password:** Confirm the password
- **Remove anonymous users:** Press `Y`
- **Disallow root login remotely:** Press `Y`
- **Remove test database:** Press `Y`
- **Reload privilege tables:** Press `Y`

---

## Part 3: Create MySQL Database

### Step 3.1: Login to MySQL

```bash
mysql -u root -p
```

Enter the MySQL root password you just created.

### Step 3.2: Create Database and User

Copy and paste these SQL commands (replace `YOUR_STRONG_PASSWORD` with an actual password):

```sql
CREATE DATABASE sportsradar_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'sportsradar_user'@'localhost' IDENTIFIED BY 'YOUR_STRONG_PASSWORD';
GRANT ALL PRIVILEGES ON sportsradar_db.* TO 'sportsradar_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

**Important:** Write down these credentials:
- Database: `sportsradar_db`
- Username: `sportsradar_user`
- Password: `YOUR_STRONG_PASSWORD`

---

## Part 4: Upload Project Files

### Step 4.1: Create Application Directory

```bash
mkdir -p /var/www/sportsradarltd
cd /var/www/sportsradarltd
```

### Step 4.2: Upload Files Using WinSCP

1. Open **WinSCP** on your computer
2. Click **New Site** and enter:
   - **File protocol:** SFTP
   - **Host name:** Your VPS IP address
   - **Port number:** 22
   - **User name:** root
   - **Password:** Your root password
3. Click **Login**
4. Navigate to `/var/www/sportsradarltd` on the right panel
5. Navigate to your extracted project folder on the left panel
6. Select all files and drag them to the right panel
7. Wait for upload to complete (may take 5-15 minutes depending on connection)

### Alternative: Upload ZIP and Extract

If you prefer to upload a ZIP file:

1. Upload `sportsradarltd-website.zip` to `/var/www/`
2. In PuTTY, run:

```bash
cd /var/www
apt install -y unzip
unzip sportsradarltd-website.zip -d sportsradarltd
```

---

## Part 5: Configure Environment

### Step 5.1: Create Environment File

```bash
cd /var/www/sportsradarltd
nano .env
```

### Step 5.2: Add Environment Variables

Copy and paste the following into the nano editor. **Replace all placeholder values** with your actual credentials:

```env
# Application Settings
NODE_ENV=production
PORT=3000
BASE_URL=https://yourdomain.com

# Database Connection
DATABASE_URL=mysql://sportsradar_user:YOUR_DB_PASSWORD@localhost:3306/sportsradar_db

# Security
JWT_SECRET=generate-a-random-64-character-string-here

# Email Configuration (SMTP)
SMTP_HOST=smtp.youremailprovider.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@yourdomain.com
SMTP_PASSWORD=your-email-password
SMTP_FROM_EMAIL=noreply@yourdomain.com
SMTP_FROM_NAME=Sports Radar Ltd
ADMIN_EMAIL=admin@yourdomain.com

# Square Payment Processing
SQUARE_APPLICATION_ID=your-square-app-id
SQUARE_ACCESS_TOKEN=your-square-access-token
SQUARE_WEBHOOK_SIGNATURE_KEY=your-webhook-signature-key
VITE_SQUARE_APPLICATION_ID=your-square-app-id

# Stripe Payment Processing (if using)
STRIPE_SECRET_KEY=sk_live_your_stripe_secret_key
VITE_STRIPE_PUBLISHABLE_KEY=pk_live_your_stripe_publishable_key

# UPS Shipping API
UPS_CLIENT_ID=your-ups-client-id
UPS_CLIENT_SECRET=your-ups-client-secret
UPS_ACCOUNT_NUMBER=your-ups-account-number

# USPS Shipping API
USPS_CONSUMER_KEY=your-usps-consumer-key
USPS_CONSUMER_SECRET=your-usps-consumer-secret

# Veeqo Order Management
VEEQO_API_KEY=your-veeqo-api-key

# Cloudflare Turnstile (CAPTCHA)
TURNSTILE_SECRET_KEY=your-turnstile-secret-key
VITE_TURNSTILE_SITE_KEY=your-turnstile-site-key

# Optional: Twilio SMS
TWILIO_ACCOUNT_SID=your-twilio-sid
TWILIO_AUTH_TOKEN=your-twilio-token
TWILIO_PHONE_NUMBER=+1234567890

# Scheduler Settings
ENABLE_DELIVERY_SCHEDULER=true
ENABLE_REVIEW_REQUEST_SCHEDULER=true

# Branding
VITE_APP_LOGO=/logo.jpg
VITE_APP_URL=https://yourdomain.com
```

### Step 5.3: Save and Exit

Press `Ctrl + X`, then `Y`, then `Enter` to save.

### Step 5.4: Generate JWT Secret

To generate a secure JWT secret, run:

```bash
openssl rand -base64 48
```

Copy the output and paste it as your `JWT_SECRET` value in the .env file.

---

## Part 6: Build and Deploy

### Step 6.1: Install Dependencies

```bash
cd /var/www/sportsradarltd
pnpm install
```

This may take 3-5 minutes.

### Step 6.2: Build the Application

```bash
pnpm build
```

Wait for the build to complete (about 30-60 seconds).

### Step 6.3: Run Database Migrations

```bash
pnpm db:push
```

This creates all necessary database tables.

### Step 6.4: Test the Application

```bash
node dist/index.js
```

You should see output like:
```
Server running on http://localhost:3000/
```

Press `Ctrl + C` to stop the test.

---

## Part 7: Configure PM2

PM2 keeps your application running 24/7 and automatically restarts it if it crashes.

### Step 7.1: Create PM2 Configuration

```bash
nano /var/www/sportsradarltd/ecosystem.config.cjs
```

Paste the following:

```javascript
module.exports = {
  apps: [{
    name: 'sportsradarltd',
    script: 'dist/index.js',
    cwd: '/var/www/sportsradarltd',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    }
  }]
};
```

Save and exit (`Ctrl + X`, `Y`, `Enter`).

### Step 7.2: Start the Application

```bash
cd /var/www/sportsradarltd
pm2 start ecosystem.config.cjs
```

### Step 7.3: Save PM2 Configuration

```bash
pm2 save
```

### Step 7.4: Enable Startup on Boot

```bash
pm2 startup
```

Copy and run the command that PM2 outputs.

### Step 7.5: Verify Application is Running

```bash
pm2 status
```

You should see `sportsradarltd` with status `online`.

---

## Part 8: Configure Nginx

Nginx acts as a reverse proxy, routing web traffic to your Node.js application.

### Step 8.1: Create Nginx Configuration

```bash
nano /etc/nginx/sites-available/sportsradarltd
```

Paste the following (replace `yourdomain.com` with your actual domain):

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 86400;
    }

    location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg|woff|woff2)$ {
        proxy_pass http://127.0.0.1:3000;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }

    client_max_body_size 50M;
}
```

Save and exit.

### Step 8.2: Enable the Site

```bash
ln -s /etc/nginx/sites-available/sportsradarltd /etc/nginx/sites-enabled/
```

### Step 8.3: Remove Default Site

```bash
rm /etc/nginx/sites-enabled/default
```

### Step 8.4: Test Configuration

```bash
nginx -t
```

You should see: `syntax is ok` and `test is successful`.

### Step 8.5: Restart Nginx

```bash
systemctl restart nginx
```

---

## Part 9: Install SSL

### Step 9.1: Install Certbot

```bash
apt install -y certbot python3-certbot-nginx
```

### Step 9.2: Obtain SSL Certificate

Replace `yourdomain.com` with your actual domain:

```bash
certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

Follow the prompts:
1. Enter your email address
2. Agree to terms of service (A)
3. Share email with EFF (optional, N)
4. Redirect HTTP to HTTPS (select 2 for redirect)

### Step 9.3: Verify Auto-Renewal

```bash
certbot renew --dry-run
```

---

## Part 10: Firewall Setup

### Step 10.1: Configure UFW Firewall

```bash
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw enable
```

When prompted, type `y` to confirm.

### Step 10.2: Verify Firewall

```bash
ufw status
```

---

## Final Verification

### Test Your Website

Open your browser and navigate to:
- `https://yourdomain.com`

### Check Application Status

```bash
pm2 status
pm2 logs sportsradarltd --lines 50
```

---

## Troubleshooting

### Problem: Website shows "502 Bad Gateway"

**Solution:**
```bash
pm2 status
pm2 restart sportsradarltd
systemctl restart nginx
```

### Problem: Database connection error

**Solution:**
```bash
mysql -u sportsradar_user -p sportsradar_db
# If this fails, check your DATABASE_URL in .env
```

### Problem: Application won't start

**Solution:**
```bash
cd /var/www/sportsradarltd
pm2 logs sportsradarltd --err --lines 100
# Check for missing environment variables
```

### Problem: SSL certificate error

**Solution:**
```bash
certbot certificates
certbot renew --force-renewal
```

---

## Maintenance Commands

| Task | Command |
|------|---------|
| View app status | `pm2 status` |
| View app logs | `pm2 logs sportsradarltd` |
| Restart app | `pm2 restart sportsradarltd` |
| Stop app | `pm2 stop sportsradarltd` |
| Restart Nginx | `systemctl restart nginx` |
| View Nginx logs | `tail -f /var/log/nginx/error.log` |
| Check disk space | `df -h` |
| Check memory | `free -m` |

---

## Updating the Application

When you have updates to deploy:

```bash
cd /var/www/sportsradarltd
# Upload new files via WinSCP, then:
pnpm install
pnpm build
pm2 restart sportsradarltd
```

---

## Environment Variables Quick Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `NODE_ENV` | Yes | Must be `production` |
| `PORT` | Yes | Application port (3000) |
| `DATABASE_URL` | Yes | MySQL connection string |
| `JWT_SECRET` | Yes | 64+ character random string |
| `BASE_URL` | Yes | Your full domain URL |
| `SMTP_*` | Yes | Email sending configuration |
| `SQUARE_*` | If using Square | Payment processing |
| `STRIPE_*` | If using Stripe | Payment processing |
| `UPS_*` | If using UPS | Shipping rates |
| `USPS_*` | If using USPS | Shipping rates |

---

*Guide created: January 3, 2026*
