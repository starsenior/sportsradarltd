# Sports Radar Ltd Website - Final Deployment Guide for HostGator

## 🎯 What Changed - Complete Independence from Manus

**All Manus dependencies have been removed:**
- ❌ AI SEO Generation (removed)
- ❌ Image Generation (removed)
- ❌ Voice Transcription (removed)
- ❌ Maps Integration (removed)
- ❌ Data API (removed)
- ❌ Owner Notifications (removed)
- ✅ **Local file storage** (all uploads saved to server disk)
- ✅ **SMTP email** (for customer/admin notifications)
- ✅ **100% self-hosted** (no external API dependencies except payment/shipping)

## 📦 What's Included

This deployment package contains a fully functional e-commerce website with:

### Core Features
- Product catalog with categories and filtering
- Shopping cart and checkout with Square payment processing
- Customer accounts and order history
- Product registration system with warranty tracking
- Customer reviews and ratings
- Product bundles ("Frequently Bought Together")
- Abandoned cart recovery
- SEO management system

### Shipping & Fulfillment
- UPS and USPS shipping rate calculation
- International shipping support
- Veeqo order fulfillment integration
- Automatic tracking number updates
- FTP backup system for database

### Admin Panel
- Product management (add/edit/delete)
- Order management (view/cancel/delete)
- Customer management (view/export/delete)
- Promo code management
- Bundle discount management
- SEO content management
- Documentation management
- Review moderation

### File Storage
- **Local file system storage** in `/public/uploads/`
- Product images
- Customer review photos/videos
- Product registration proofs of purchase
- Documentation PDFs
- Application notes

## Prerequisites

1. **HostGator Snappy 4000 Server** with SSH access
2. **Node.js 22+** installed
3. **MySQL Database** created in cPanel
4. **Domain** pointed to your server (sportsradarltd.com)
5. **Disk Space** - Minimum 10GB available for uploads
6. **SSL Certificate** - Let's Encrypt or cPanel AutoSSL

## Required Third-Party API Keys

You will need to obtain these API keys from external services:

### 1. Square Payment Processing (REQUIRED)
- Sign up at https://squareup.com/signup
- Get API credentials from Square Developer Dashboard
- You need:
  - `SQUARE_ACCESS_TOKEN` (production access token)
  - `SQUARE_APPLICATION_ID` (application ID)

### 2. UPS Shipping API (REQUIRED)
- Sign up at https://www.ups.com/upsdeveloperkit
- Create OAuth 2.0 credentials
- You need:
  - `UPS_CLIENT_ID`
  - `UPS_CLIENT_SECRET`
  - `UPS_ACCOUNT_NUMBER`

### 3. USPS Shipping API (REQUIRED)
- Sign up at https://www.usps.com/business/web-tools-apis/
- Request Web Tools API access
- You need:
  - `USPS_CONSUMER_KEY`
  - `USPS_CONSUMER_SECRET`

### 4. Veeqo Order Fulfillment (REQUIRED)
- Sign up at https://www.veeqo.com/
- Generate API key from Settings → Integrations
- You need:
  - `VEEQO_API_KEY`

### 5. Cloudflare Turnstile (REQUIRED for contact form)
- Sign up at https://dash.cloudflare.com/
- Go to Turnstile → Add Site
- You need:
  - `TURNSTILE_SECRET_KEY` (server-side)
  - `VITE_TURNSTILE_SITE_KEY` (client-side)

### 6. Google Analytics (OPTIONAL)
- Create GA4 property at https://analytics.google.com/
- You need:
  - `VITE_ANALYTICS_WEBSITE_ID` (GA4 Measurement ID)
  - `VITE_ANALYTICS_ENDPOINT` (usually `https://www.google-analytics.com/g/collect`)

### 7. SMTP Email (REQUIRED)
- Use your hosting provider's SMTP or Gmail/SendGrid
- You need:
  - `SMTP_PASSWORD` (email password or app-specific password)

## Step-by-Step Deployment

### Step 1: Upload Files to Server

1. Download `sportsradarltd-deployment.zip` from this deployment
2. Connect to your server via SSH (PuTTY)
3. Upload the zip file:

```bash
# Using SCP from your local machine
scp sportsradarltd-deployment.zip username@sportsradarltd.com:~/

# Or upload via cPanel File Manager
```

4. Extract on the server:

```bash
ssh username@sportsradarltd.com
cd ~
unzip sportsradarltd-deployment.zip
```

### Step 2: Install Node.js 22

```bash
# Install nvm (Node Version Manager)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc

# Install Node.js 22
nvm install 22
nvm use 22
nvm alias default 22

# Verify installation
node --version  # Should show v22.x.x
npm --version
```

### Step 3: Create MySQL Database

1. Log into cPanel → MySQL Databases
2. Create database: `sportsradarltd_db`
3. Create user: `sportsradarltd_user` with strong password
4. Add user to database with ALL PRIVILEGES
5. Note the connection string format:
   ```
   mysql://sportsradarltd_user:YOUR_PASSWORD@localhost:3306/sportsradarltd_db
   ```

### Step 4: Configure Environment Variables

Create `.env` file in the project directory:

```bash
cd ~/sportsradarltd-website
nano .env
```

Paste this configuration (replace ALL placeholder values):

```env
# Node Environment
NODE_ENV=production

# Database Connection
DATABASE_URL=mysql://sportsradarltd_user:YOUR_DB_PASSWORD@localhost:3306/sportsradarltd_db

# JWT Authentication Secret (generate random 32+ character string)
JWT_SECRET=your-random-jwt-secret-at-least-32-characters-long

# Base URL (CRITICAL for file serving)
BASE_URL=https://sportsradarltd.com

# UPS Shipping API
UPS_CLIENT_ID=your-ups-client-id
UPS_CLIENT_SECRET=your-ups-client-secret
UPS_ACCOUNT_NUMBER=your-ups-account-number

# USPS Shipping API
USPS_CONSUMER_KEY=your-usps-consumer-key
USPS_CONSUMER_SECRET=your-usps-consumer-secret

# Square Payment Processing
SQUARE_ACCESS_TOKEN=your-square-production-access-token
SQUARE_APPLICATION_ID=sq0idp-M3xqABzeoInDVR4uMJ91Zw
VITE_SQUARE_APPLICATION_ID=sq0idp-M3xqABzeoInDVR4uMJ91Zw

# Veeqo Order Fulfillment
VEEQO_API_KEY=your-veeqo-api-key

# SMTP Email (use your hosting SMTP or Gmail)
SMTP_PASSWORD=your-email-password

# Cloudflare Turnstile (CAPTCHA)
TURNSTILE_SECRET_KEY=your-turnstile-secret-key
VITE_TURNSTILE_SITE_KEY=0x4AAAAAAADzhj_qDsMSiqfU

# Google Analytics (Optional)
VITE_ANALYTICS_WEBSITE_ID=your-ga4-measurement-id
VITE_ANALYTICS_ENDPOINT=https://www.google-analytics.com/g/collect

# App Branding
VITE_APP_TITLE=Sports Radar Ltd
VITE_APP_LOGO=/logo.jpg

# FTP Backup Configuration
FTP_HOST=sportsradarltd.com
FTP_USER=your-ftp-username
FTP_PASSWORD=your-ftp-password
FTP_BACKUP_DIR=/public_html/Backups
```

**Security:** Lock down the .env file:
```bash
chmod 600 .env
```

### Step 5: Install Dependencies

```bash
cd ~/sportsradarltd-website
npm install -g pnpm
pnpm install
```

This installs all Node.js packages (may take 5-10 minutes).

### Step 6: Initialize Database

Run database migrations to create all tables:

```bash
pnpm db:push
```

This creates:
- products, product_categories, product_bundles
- orders, order_items, customers
- reviews, product_registrations
- carts, promo_codes
- documents, seo_pages
- And more...

### Step 7: Set Up File Upload Directories

```bash
cd ~/sportsradarltd-website/public
mkdir -p uploads/{products,media-library,reviews,registrations,application-notes,application-sections,product-images,generated}
chmod -R 755 uploads
```

### Step 8: Build the Application

```bash
cd ~/sportsradarltd-website
pnpm run build
```

This compiles the React frontend into production-ready static files.

### Step 9: Start the Application with PM2

```bash
# Install PM2 process manager
npm install -g pm2

# Start the application
cd ~/sportsradarltd-website
pm2 start "pnpm start" --name sportsradarltd

# Save PM2 configuration
pm2 save

# Set PM2 to auto-start on server reboot
pm2 startup
# Follow the command it outputs to complete setup
```

**PM2 Commands:**
```bash
pm2 status              # Check app status
pm2 logs sportsradarltd # View logs
pm2 restart sportsradarltd  # Restart app
pm2 stop sportsradarltd     # Stop app
```

### Step 10: Configure Apache Reverse Proxy

The Node.js app runs on port 3000. Configure Apache to proxy requests.

#### Option A: Using .htaccess (Shared Hosting)

Create `/home/username/public_html/.htaccess`:

```apache
# Enable Rewrite Engine
RewriteEngine On

# Serve uploaded files directly from disk
RewriteCond %{REQUEST_URI} ^/uploads/
RewriteRule ^uploads/(.*)$ /home/username/sportsradarltd-website/public/uploads/$1 [L]

# Proxy all other requests to Node.js app
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^(.*)$ http://localhost:3000/$1 [P,L]

# Enable proxy
ProxyPreserveHost On
```

**Replace `/home/username/` with your actual home directory path.**

#### Option B: VirtualHost Configuration (Root Access)

Edit Apache VirtualHost config:

```apache
<VirtualHost *:80>
    ServerName sportsradarltd.com
    ServerAlias www.sportsradarltd.com

    # Serve static uploads directly
    Alias /uploads /home/username/sportsradarltd-website/public/uploads
    <Directory /home/username/sportsradarltd-website/public/uploads>
        Options -Indexes +FollowSymLinks
        AllowOverride None
        Require all granted
    </Directory>

    # Proxy to Node.js app
    ProxyPreserveHost On
    ProxyPass /uploads !
    ProxyPass / http://localhost:3000/
    ProxyPassReverse / http://localhost:3000/
</VirtualHost>

<VirtualHost *:443>
    ServerName sportsradarltd.com
    ServerAlias www.sportsradarltd.com

    SSLEngine on
    SSLCertificateFile /path/to/cert.pem
    SSLCertificateKeyFile /path/to/key.pem

    # Same proxy configuration as port 80
    Alias /uploads /home/username/sportsradarltd-website/public/uploads
    <Directory /home/username/sportsradarltd-website/public/uploads>
        Options -Indexes +FollowSymLinks
        AllowOverride None
        Require all granted
    </Directory>

    ProxyPreserveHost On
    ProxyPass /uploads !
    ProxyPass / http://localhost:3000/
    ProxyPassReverse / http://localhost:3000/
</VirtualHost>
```

Restart Apache:
```bash
sudo systemctl restart apache2
```

### Step 11: Install SSL Certificate

#### Using cPanel AutoSSL:
1. Log into cPanel
2. Go to SSL/TLS Status
3. Click "Run AutoSSL"
4. Wait for certificate to be issued

#### Using Let's Encrypt (SSH):
```bash
sudo certbot --apache -d sportsradarltd.com -d www.sportsradarltd.com
```

### Step 12: Test the Deployment

1. **Visit the website:**
   - https://sportsradarltd.com
   - Verify homepage loads correctly
   - Check product pages display images

2. **Test admin login:**
   - Go to https://sportsradarltd.com/login
   - Email: `admin@sportsradarltd.com`
   - Password: `Admin2024!Sports`
   - **IMPORTANT:** Change this password immediately!

3. **Test file uploads:**
   - Log into admin panel
   - Go to Products tab
   - Upload a product image
   - Verify image appears on product page
   - Check file exists: `ls ~/sportsradarltd-website/public/uploads/products/`

4. **Test customer features:**
   - Browse products as a customer
   - Add items to cart
   - Test checkout flow (use Square test mode initially)
   - Register a product
   - Upload proof of purchase

5. **Test email notifications:**
   - Submit contact form
   - Place test order
   - Verify emails are sent

## Post-Deployment Configuration

### 1. Change Admin Password

```bash
# Connect to MySQL
mysql -u sportsradarltd_user -p sportsradarltd_db

# Update admin password (use bcrypt hash)
# Generate hash at: https://bcrypt-generator.com/
UPDATE users SET password = '$2a$10$YOUR_BCRYPT_HASH' WHERE email = 'admin@sportsradarltd.com';
```

### 2. Configure Square Payment Mode

- Initially use Square Sandbox mode for testing
- Switch to Production mode when ready to accept real payments
- Update `SQUARE_ACCESS_TOKEN` in `.env` with production token

### 3. Set Up Automated Backups

The website includes automated daily backups at 9:00 PM EST.

Verify backup configuration in `.env`:
```env
FTP_HOST=sportsradarltd.com
FTP_USER=your-ftp-username
FTP_PASSWORD=your-ftp-password
FTP_BACKUP_DIR=/public_html/Backups
```

Check backup logs:
```bash
pm2 logs sportsradarltd | grep -i backup
```

### 4. Monitor Disk Space

```bash
# Check overall disk usage
df -h

# Check uploads directory size
du -sh ~/sportsradarltd-website/public/uploads/

# Check largest files
du -h ~/sportsradarltd-website/public/uploads/ | sort -rh | head -20
```

Set up a cron job to monitor disk space:
```bash
crontab -e

# Add this line to check daily at 8 AM
0 8 * * * df -h | grep -E '(Filesystem|/$)' | mail -s "Disk Space Report" admin@sportsradarltd.com
```

## Maintenance & Monitoring

### Daily Tasks
- Check PM2 status: `pm2 status`
- Review application logs: `pm2 logs sportsradarltd --lines 100`
- Monitor disk space: `df -h`

### Weekly Tasks
- Review orders in admin panel
- Check for failed email notifications
- Verify backup files are being created
- Update product inventory in Veeqo

### Monthly Tasks
- Update Node.js dependencies: `pnpm update`
- Review and clean up old uploaded files
- Analyze Google Analytics data
- Review customer feedback and reviews

### Monitoring Commands

```bash
# Check application status
pm2 status

# View real-time logs
pm2 logs sportsradarltd

# Check memory usage
pm2 monit

# Check database size
mysql -u sportsradarltd_user -p -e "SELECT table_schema AS 'Database', ROUND(SUM(data_length + index_length) / 1024 / 1024, 2) AS 'Size (MB)' FROM information_schema.TABLES WHERE table_schema = 'sportsradarltd_db' GROUP BY table_schema;"

# Check uploads directory size
du -sh ~/sportsradarltd-website/public/uploads/

# Check recent uploads
ls -lt ~/sportsradarltd-website/public/uploads/products/ | head -10

# Check Apache error logs
tail -f /var/log/apache2/error.log

# Check Node.js process
ps aux | grep node
```

## Troubleshooting

### Issue: Website not loading
**Solution:**
```bash
pm2 status  # Check if app is running
pm2 logs sportsradarltd  # Check for errors
pm2 restart sportsradarltd  # Restart if needed
```

### Issue: Images not displaying
**Solution:**
```bash
# Check file permissions
ls -la ~/sportsradarltd-website/public/uploads/
chmod -R 755 ~/sportsradarltd-website/public/uploads/

# Check Apache configuration
cat /home/username/public_html/.htaccess
```

### Issue: File uploads failing
**Solution:**
```bash
# Check disk space
df -h

# Check directory permissions
ls -la ~/sportsradarltd-website/public/uploads/

# Check application logs
pm2 logs sportsradarltd | grep -i upload
```

### Issue: Database connection error
**Solution:**
```bash
# Test database connection
mysql -u sportsradarltd_user -p sportsradarltd_db

# Verify DATABASE_URL in .env
cat ~/sportsradarltd-website/.env | grep DATABASE_URL
```

### Issue: Port 3000 already in use
**Solution:**
```bash
# Find process using port 3000
lsof -i :3000

# Kill the process
kill -9 <PID>

# Restart application
pm2 restart sportsradarltd
```

### Issue: SSL certificate errors
**Solution:**
```bash
# Renew Let's Encrypt certificate
sudo certbot renew

# Or use cPanel AutoSSL
# Log into cPanel → SSL/TLS Status → Run AutoSSL
```

### Issue: Email notifications not sending
**Solution:**
```bash
# Check SMTP configuration in .env
cat ~/sportsradarltd-website/.env | grep SMTP

# Test email sending (create test script)
# Check application logs for email errors
pm2 logs sportsradarltd | grep -i email
```

## Security Best Practices

1. **Change default admin password immediately**
2. **Restrict .env file permissions:**
   ```bash
   chmod 600 ~/sportsradarltd-website/.env
   ```
3. **Keep Node.js and dependencies updated:**
   ```bash
   pnpm update
   ```
4. **Enable firewall:**
   ```bash
   sudo ufw enable
   sudo ufw allow 22    # SSH
   sudo ufw allow 80    # HTTP
   sudo ufw allow 443   # HTTPS
   ```
5. **Regular backups** - verify automated backups are working
6. **Monitor logs** for suspicious activity
7. **Use strong passwords** for all accounts
8. **Keep SSL certificates up to date**

## File Storage Architecture

### Local Storage Structure
```
/home/username/sportsradarltd-website/public/uploads/
├── products/              # Product images
├── media-library/         # Admin uploaded media
├── reviews/               # Customer review photos/videos
├── registrations/         # Product registration proofs
├── application-notes/     # Application note images
├── application-sections/  # Application section images
├── product-images/        # Additional product images
└── generated/             # Reserved for future use
```

### File Serving
- Files served via Apache directly from `/uploads/` URL path
- Example: `https://sportsradarltd.com/uploads/products/sr4000-main.jpg`
- No authentication required for public product images
- Registration proofs stored but not publicly accessible

### Storage Management
- Monitor disk usage: `du -sh ~/sportsradarltd-website/public/uploads/`
- Implement cleanup policy for old files if needed
- Consider log rotation: `pm2 install pm2-logrotate`

## Performance Optimization

### 1. Enable Gzip Compression

Add to `.htaccess`:
```apache
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/plain text/xml text/css text/javascript application/javascript
</IfModule>
```

### 2. Enable Browser Caching

Add to `.htaccess`:
```apache
<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType image/jpg "access plus 1 year"
  ExpiresByType image/jpeg "access plus 1 year"
  ExpiresByType image/png "access plus 1 year"
  ExpiresByType text/css "access plus 1 month"
  ExpiresByType application/javascript "access plus 1 month"
</IfModule>
```

### 3. Optimize Database

```bash
# Connect to MySQL
mysql -u sportsradarltd_user -p sportsradarltd_db

# Optimize all tables
OPTIMIZE TABLE products, orders, customers, reviews;
```

### 4. Monitor Performance

```bash
# Check Node.js memory usage
pm2 monit

# Check database performance
mysql -u sportsradarltd_user -p -e "SHOW PROCESSLIST;"

# Check Apache performance
apachectl status
```

## Scaling Considerations

As your business grows, consider:

1. **Upgrade hosting plan** for more resources
2. **Add CDN** (Cloudflare) for static assets
3. **Database optimization** - add indexes, optimize queries
4. **Implement caching** - Redis for session storage
5. **Load balancing** - multiple Node.js instances with PM2 cluster mode
6. **Separate file storage** - Consider moving to S3 or similar if uploads exceed disk capacity

## Support & Resources

- **HostGator Support:** https://www.hostgator.com/help
- **Square Developer Docs:** https://developer.squareup.com/
- **UPS Developer Docs:** https://developer.ups.com/
- **USPS Web Tools:** https://www.usps.com/business/web-tools-apis/
- **Veeqo API Docs:** https://developer.veeqo.com/
- **PM2 Documentation:** https://pm2.keymetrics.io/docs/

---

## Deployment Checklist

- [ ] Node.js 22+ installed
- [ ] MySQL database created
- [ ] All API keys obtained (Square, UPS, USPS, Veeqo, Turnstile)
- [ ] Files uploaded and extracted
- [ ] .env file configured with all credentials
- [ ] Dependencies installed (`pnpm install`)
- [ ] Database schema initialized (`pnpm db:push`)
- [ ] Upload directories created with proper permissions
- [ ] Application built (`pnpm run build`)
- [ ] Application started with PM2
- [ ] Apache reverse proxy configured
- [ ] SSL certificate installed
- [ ] Admin login tested
- [ ] File upload tested
- [ ] Email notifications tested
- [ ] Backup system verified
- [ ] Admin password changed
- [ ] Square payment tested (sandbox mode)
- [ ] Shipping rates tested
- [ ] Customer registration tested
- [ ] Performance monitoring set up

---

**Congratulations!** Your Sports Radar Ltd website is now fully deployed and independent of Manus services. All features work locally on your HostGator server.
