# HostGator Deployment Guide for Sports Radar Ltd Website

**⚠️ IMPORTANT: Follow this guide when you're ready to deploy to HostGator**

This document provides step-by-step instructions for deploying your complete Node.js e-commerce website to HostGator hosting.

---

## Prerequisites

Before starting, ensure you have:
- HostGator hosting account with Node.js support
- cPanel access credentials
- FTP/SFTP credentials
- MySQL database created in cPanel
- Domain name configured and pointing to HostGator

---

## Step 1: Download Your Website Files from Manus

1. Go to Manus Management UI → **Code** panel
2. Click **"Download All Files"** button
3. Extract the ZIP file to your local computer
4. You should see the complete project structure with all folders:
   - `client/` (frontend React code)
   - `server/` (backend Node.js code)
   - `drizzle/` (database schema)
   - `shared/` (shared utilities)
   - `package.json` (dependencies)
   - `cron-review-requests.mjs` (automated review requests)
   - All other project files

---

## Step 2: Upload Files to HostGator

### Option A: Using cPanel File Manager

1. Log into **cPanel**
2. Navigate to **Files** → **File Manager**
3. Go to `public_html` directory (or your domain's root folder)
4. Click **Upload** button
5. Upload the entire project folder (or upload as ZIP and extract)
6. Ensure all files maintain their folder structure

### Option B: Using FTP/SFTP

1. Use FileZilla or your preferred FTP client
2. Connect to your HostGator server
3. Navigate to `/home/yourusername/public_html/`
4. Upload all project files maintaining the folder structure

**Final structure should look like:**
```
/home/yourusername/public_html/
├── client/
├── server/
├── drizzle/
├── shared/
├── package.json
├── cron-review-requests.mjs
└── [all other files]
```

---

## Step 3: Set Up Node.js Application in cPanel

1. Log into **cPanel**
2. Navigate to **Software** → **Setup Node.js App**
3. Click **Create Application**
4. Configure the application:
   - **Node.js version**: Select latest LTS version (18.x or 20.x)
   - **Application mode**: Production
   - **Application root**: `/home/yourusername/public_html`
   - **Application URL**: Your domain (e.g., sportsradarltd.com)
   - **Application startup file**: `server/_core/index.ts` (or compiled `index.js`)
   - **Passenger log file**: Leave default

5. Click **Create**

---

## Step 4: Install Node.js Dependencies

1. In cPanel → **Setup Node.js App** → Click on your application
2. Scroll to **"Run NPM Install"** section
3. Click **Run NPM Install** button
4. Wait for all dependencies to install (may take 2-5 minutes)

**OR via SSH:**
```bash
cd /home/yourusername/public_html
npm install
```

---

## Step 5: Configure Environment Variables

1. In cPanel → **Setup Node.js App** → Click on your application
2. Scroll to **"Environment Variables"** section
3. Add the following variables one by one:

### Required Environment Variables:

```
DATABASE_URL=mysql://username:password@localhost:3306/database_name

# SMTP Email Settings
SMTP_HOST=mail.sportsradarltd.com
SMTP_PORT=465
SMTP_USER=noreply@sportsradarltd.com
SMTP_PASSWORD=your_email_password

# JWT Authentication
JWT_SECRET=your_secure_random_string_here

# Base URL
BASE_URL=https://sportsradarltd.com

# Square Payment Processing
SQUARE_ACCESS_TOKEN=your_square_access_token
SQUARE_APPLICATION_ID=your_square_app_id

# Veeqo Integration
VEEQO_API_KEY=your_veeqo_api_key

# UPS Shipping API
UPS_CLIENT_ID=your_ups_client_id
UPS_CLIENT_SECRET=your_ups_client_secret
UPS_ACCOUNT_NUMBER=your_ups_account_number

# USPS Shipping API
USPS_CONSUMER_KEY=your_usps_consumer_key
USPS_CONSUMER_SECRET=your_usps_consumer_secret

# Cloudflare Turnstile (CAPTCHA)
TURNSTILE_SECRET_KEY=your_turnstile_secret_key
VITE_TURNSTILE_SITE_KEY=your_turnstile_site_key

# Google Analytics
VITE_ANALYTICS_MEASUREMENT_ID=G-LCQDNRXBQF

# YouTube API (for customer review videos)
YOUTUBE_CLIENT_ID=your_youtube_client_id
YOUTUBE_CLIENT_SECRET=your_youtube_client_secret

# FTP Backup Settings
FTP_HOST=ftp.sportsradarltd.com
FTP_USER=your_ftp_username
FTP_PASSWORD=your_ftp_password
```

**⚠️ IMPORTANT**: Replace all `your_*` placeholders with actual credentials from your services.

---

## Step 6: Set Up MySQL Database

1. In cPanel → **Databases** → **MySQL Databases**
2. Create a new database (e.g., `sportsradar_db`)
3. Create a database user with strong password
4. Add user to database with **ALL PRIVILEGES**
5. Note the connection details for `DATABASE_URL` environment variable

### Import Database Schema:

1. In cPanel → **Databases** → **phpMyAdmin**
2. Select your database
3. Click **Import** tab
4. Upload your database backup file (if you have one)
5. OR run the schema creation scripts from `drizzle/` folder

---

## Step 7: Set Up Cron Jobs for Automated Tasks

### Cron Job 1: Review Request Emails (Daily at 2 AM)

1. In cPanel → **Advanced** → **Cron Jobs**
2. Click **Add New Cron Job**
3. Configure:
   - **Common Settings**: Daily
   - **Minute**: 0
   - **Hour**: 2
   - **Day**: *
   - **Month**: *
   - **Weekday**: *
   - **Command**:
     ```bash
     /usr/bin/node /home/yourusername/public_html/cron-review-requests.mjs >> /home/yourusername/logs/cron-review-requests.log 2>&1
     ```

4. Click **Add New Cron Job**

### Cron Job 2: Database Backup (Daily at 9 PM)

1. Add another cron job
2. Configure:
   - **Minute**: 0
   - **Hour**: 21
   - **Command**:
     ```bash
     /usr/bin/node /home/yourusername/public_html/server/backup.ts >> /home/yourusername/logs/backup.log 2>&1
     ```

### Cron Job 3: Tracking Sync (Every 15 minutes during business hours)

1. Add another cron job
2. Configure:
   - **Minute**: */15
   - **Hour**: 7-20
   - **Weekday**: 1-5 (Monday-Friday)
   - **Command**:
     ```bash
     /usr/bin/node /home/yourusername/public_html/server/tracking-sync-cron.ts >> /home/yourusername/logs/tracking-sync.log 2>&1
     ```

**Create logs directory:**
```bash
mkdir -p /home/yourusername/logs
```

---

## Step 8: Start the Node.js Application

1. In cPanel → **Setup Node.js App** → Click on your application
2. Click **Restart** button
3. Check **Application Status** - should show "Running"

**OR via SSH:**
```bash
cd /home/yourusername/public_html
npm start
```

---

## Step 9: Configure Domain and SSL

### Set Up Domain:

1. In cPanel → **Domains**
2. Ensure your domain points to the correct directory
3. Update DNS records if needed

### Install SSL Certificate:

1. In cPanel → **Security** → **SSL/TLS**
2. Click **Manage SSL sites**
3. Select your domain
4. Install Let's Encrypt free SSL certificate
5. Enable **Force HTTPS Redirect**

---

## Step 10: Test Your Deployment

### Test Checklist:

- [ ] Homepage loads correctly (https://yourdomain.com)
- [ ] Products page displays all products
- [ ] Shopping cart functionality works
- [ ] Checkout process completes successfully
- [ ] Admin panel accessible (/admin)
- [ ] Customer login/registration works
- [ ] Email notifications send correctly
- [ ] Review submission works
- [ ] Product registration works
- [ ] Cron jobs are running (check logs after 24 hours)

### Check Logs:

```bash
# Application logs
tail -f /home/yourusername/logs/app.log

# Cron job logs
tail -f /home/yourusername/logs/cron-review-requests.log
tail -f /home/yourusername/logs/backup.log
tail -f /home/yourusername/logs/tracking-sync.log
```

---

## Troubleshooting

### Issue: "Application failed to start"
- Check Node.js version compatibility
- Verify all environment variables are set
- Check application logs in cPanel
- Ensure `npm install` completed successfully

### Issue: "Database connection failed"
- Verify `DATABASE_URL` is correct
- Check MySQL user has proper permissions
- Ensure database exists and is accessible

### Issue: "Emails not sending"
- Verify SMTP credentials are correct
- Check SMTP port (465 for SSL, 587 for TLS)
- Test email settings in admin panel

### Issue: "Cron jobs not running"
- Check cron job command paths are correct
- Verify Node.js path: `which node` via SSH
- Check cron logs for errors
- Ensure scripts have execute permissions

### Issue: "Payment processing fails"
- Verify Square credentials are correct
- Ensure Square Application ID matches environment
- Check Square dashboard for error messages

---

## Post-Deployment Maintenance

### Regular Tasks:

1. **Monitor Logs**: Check application and cron logs weekly
2. **Database Backups**: Verify automated backups are working
3. **Update Dependencies**: Run `npm update` monthly for security patches
4. **Monitor Disk Space**: Ensure logs and uploads don't fill disk
5. **SSL Certificate**: Renew before expiration (Let's Encrypt auto-renews)

### Admin Panel Monitoring:

- Check `/admin/analytics` for sales and traffic data
- Review `/admin/review-requests` for customer engagement
- Monitor `/admin/backups` for backup status
- Check `/admin/activity-log` for system changes

---

## Support Resources

### HostGator Support:
- Live Chat: Available 24/7 via cPanel
- Phone: 1-866-96-GATOR
- Knowledge Base: https://www.hostgator.com/help

### Application Support:
- Admin Panel: All API credentials in `/admin` → API Settings
- Documentation: Check all `.md` files in project root
- Database UI: Access via cPanel → phpMyAdmin

---

## Security Best Practices

1. **Change Default Passwords**: Update all default credentials immediately
2. **Enable Firewall**: Use HostGator's firewall settings in cPanel
3. **Regular Updates**: Keep Node.js and dependencies updated
4. **Backup Strategy**: Maintain off-site backups of database and files
5. **Monitor Access Logs**: Check for suspicious activity regularly
6. **Use Strong Passwords**: Minimum 12 characters with mixed case, numbers, symbols
7. **Limit Admin Access**: Only give admin privileges to trusted users

---

## Quick Reference Commands (via SSH)

```bash
# Navigate to application directory
cd /home/yourusername/public_html

# Install dependencies
npm install

# Start application
npm start

# Restart application
npm restart

# View application logs
pm2 logs

# Check Node.js version
node --version

# Check npm version
npm --version

# Run database migrations
npm run db:push

# Test cron job manually
node cron-review-requests.mjs
```

---

## Contact Information

**Website**: https://sportsradarltd.com  
**Admin Email**: admin@sportsradarltd.com  
**Support Phone**: 1 (352) 503-6825

---

**Last Updated**: December 24, 2025  
**Version**: 1.0

---

## Notes

- Keep this document in your project root for future reference
- Update environment variables as services change
- Document any custom configurations or modifications
- Share relevant sections with your hosting provider if you need support

**🎉 Good luck with your deployment!**
