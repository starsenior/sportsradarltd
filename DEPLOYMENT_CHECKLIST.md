# Sports Radar Ltd Website - Deployment Checklist

**Purpose**: Complete step-by-step guide to deploy website from development to HostGator production  
**Last Updated**: December 2, 2024  
**Current Version**: dd76114e

---

## 📋 LEGEND

- ✅ **Already Completed** - Done in development environment
- 🧪 **Testing/Sandbox** - Currently using test/sandbox credentials
- 🚀 **Production Required** - Must be done for HostGator deployment
- 🔄 **Environment Switch** - Change from test to production credentials

---

## 1️⃣ PRE-DEPLOYMENT: DEVELOPMENT STATUS

### ✅ Website Features (All Complete)
- [x] 21 products loaded with images and specifications
- [x] Shopping cart and checkout flow
- [x] Customer accounts and order history
- [x] Admin dashboard for order management
- [x] Admin link visible in header navigation (always visible, access control on page)
- [x] Email notifications (6 types)
- [x] Product reviews with media uploads
- [x] SEO optimization (H1/H2/H3 tags, meta tags, alt text)
- [x] Mobile responsive design
- [x] Quick View modal functionality
- [x] Abandoned cart recovery system
- [x] Contact form with CAPTCHA

### 🧪 Currently Using Test/Sandbox Credentials
These are configured for DEVELOPMENT/TESTING and will need production versions:

**None - All credentials are already PRODUCTION:**
- ✅ Square Payment Processing - **PRODUCTION KEYS ACTIVE**
- ✅ UPS Shipping API - **PRODUCTION KEYS ACTIVE**
- ✅ USPS Shipping API - **PRODUCTION KEYS ACTIVE**
- ✅ Veeqo Fulfillment - **PRODUCTION API KEY ACTIVE**
- ✅ Cloudflare Turnstile CAPTCHA - **PRODUCTION KEYS ACTIVE**
- ✅ HostGator SMTP Email - **PRODUCTION CREDENTIALS ACTIVE**

**Note**: All third-party integrations are already using production credentials. No sandbox-to-production switches needed.

---

## 2️⃣ HOSTGATOR HOSTING SETUP

### 🚀 Required HostGator Account Configuration

#### A. Hosting Plan Requirements
- [ ] Shared hosting or VPS plan (recommended: Business or higher)
- [ ] Node.js support (version 22.x or higher)
- [ ] MySQL database (5.7 or higher)
- [ ] SSL certificate (free Let's Encrypt or purchased)
- [ ] Minimum 2GB RAM (for Node.js application)
- [ ] SSH access enabled

#### B. Domain Configuration
- [ ] Domain pointed to HostGator nameservers
- [ ] DNS A record configured
- [ ] SSL certificate installed and active
- [ ] WWW and non-WWW redirects configured
- [ ] Domain: `sportsradarltd.com` (or your chosen domain)

#### C. Database Setup
- [ ] Create MySQL database via cPanel
- [ ] Create database user with full privileges
- [ ] Note database name: `username_sportsradar`
- [ ] Note database user: `username_dbuser`
- [ ] Note database password: `[secure password]`
- [ ] Note database host: `localhost` (or provided by HostGator)
- [ ] Import database schema (provided in deployment package)

#### D. Email Account Setup
- [ ] Email account created: `noreply@sportsradarltd.com`
- [ ] SMTP credentials noted:
  - Host: `mail.sportsradarltd.com`
  - Port: `465` (SSL) or `587` (TLS)
  - Username: `noreply@sportsradarltd.com`
  - Password: `[secure password]`
- [ ] Test SMTP connection from cPanel

---

## 3️⃣ ENVIRONMENT VARIABLES CONFIGURATION

### 🚀 Required Environment Variables for HostGator

Create a `.env` file in your application root with these variables:

#### Database Configuration
```bash
DATABASE_URL=mysql://username_dbuser:password@localhost:3306/username_sportsradar
```

#### JWT & Session Security
```bash
JWT_SECRET=[generate-random-64-character-string]
SESSION_SECRET=[generate-random-64-character-string]
```

#### Square Payment Processing (PRODUCTION)
```bash
SQUARE_APPLICATION_ID=[your-production-app-id]
SQUARE_ACCESS_TOKEN=[your-production-access-token]
SQUARE_LOCATION_ID=[your-production-location-id]
```
**Status**: 🔄 **VERIFY PRODUCTION KEYS** - Currently using production credentials, but verify they're correct for live transactions

#### Shipping APIs (PRODUCTION)
```bash
# UPS API
UPS_CLIENT_ID=[your-production-client-id]
UPS_CLIENT_SECRET=[your-production-client-secret]
UPS_ACCOUNT_NUMBER=[your-ups-account-number]

# USPS API
USPS_CONSUMER_KEY=[your-production-consumer-key]
USPS_CONSUMER_SECRET=[your-production-consumer-secret]
```
**Status**: ✅ **PRODUCTION KEYS ACTIVE** - Already configured

#### Veeqo Fulfillment (PRODUCTION)
```bash
VEEQO_API_KEY=[your-production-api-key]
```
**Status**: ✅ **PRODUCTION KEY ACTIVE** - Already configured

#### Email Configuration (PRODUCTION)
```bash
SMTP_HOST=mail.sportsradarltd.com
SMTP_PORT=465
SMTP_USER=noreply@sportsradarltd.com
SMTP_PASSWORD=[your-email-password]
SMTP_FROM_EMAIL=noreply@sportsradarltd.com
SMTP_FROM_NAME=Sports Radar Ltd
```
**Status**: ✅ **PRODUCTION CREDENTIALS ACTIVE** - Already configured

#### Cloudflare Turnstile CAPTCHA (PRODUCTION)
```bash
TURNSTILE_SITE_KEY=[your-production-site-key]
TURNSTILE_SECRET_KEY=[your-production-secret-key]
```
**Status**: ✅ **PRODUCTION KEYS ACTIVE** - Already configured

#### Application Configuration
```bash
NODE_ENV=production
PORT=3000
BASE_URL=https://sportsradarltd.com
```

---

## 4️⃣ FILE DEPLOYMENT TO HOSTGATOR

### 🚀 Upload Website Files

#### A. Download Deployment Package
- [ ] Download all website files from Manus development environment
- [ ] Package includes:
  - `/client` - Frontend React application
  - `/server` - Backend Node.js/Express application
  - `/drizzle` - Database schema and migrations
  - `/shared` - Shared constants and types
  - `package.json` - Dependencies list
  - `.env.example` - Environment variables template

#### B. Upload via FTP/SFTP or SSH
- [ ] Connect to HostGator via FTP/SFTP (FileZilla, WinSCP) or SSH
- [ ] Navigate to application directory (e.g., `/home/username/sportsradarltd`)
- [ ] Upload all files maintaining directory structure
- [ ] Set correct file permissions:
  - Directories: `755`
  - Files: `644`
  - Executable files: `755`

#### C. Install Dependencies
```bash
# SSH into HostGator server
ssh username@sportsradarltd.com

# Navigate to application directory
cd ~/sportsradarltd

# Install Node.js dependencies
npm install --production

# Or if using pnpm
pnpm install --prod
```

---

## 5️⃣ DATABASE SETUP

### 🚀 Initialize Database Schema

#### A. Import Database Schema
```bash
# Option 1: Via cPanel phpMyAdmin
# - Log into cPanel
# - Open phpMyAdmin
# - Select your database
# - Click "Import" tab
# - Upload schema.sql file
# - Click "Go"

# Option 2: Via SSH command line
mysql -u username_dbuser -p username_sportsradar < schema.sql
```

#### B. Run Database Migrations
```bash
# SSH into server
cd ~/sportsradarltd

# Run Drizzle migrations
npm run db:push
# or
pnpm db:push
```

#### C. Load Initial Data
- [ ] Products (21 products with images)
- [ ] Categories (radar-guns, displays, kits, accessories)
- [ ] Hidden keywords for SEO
- [ ] Admin user account

```bash
# Run seed script
npm run seed
# or
pnpm seed
```

---

## 6️⃣ BUILD & START APPLICATION

### 🚀 Production Build

#### A. Build Frontend
```bash
cd ~/sportsradarltd
npm run build
# or
pnpm build
```

This creates optimized production files in `/client/dist`

#### B. Start Production Server

**Option 1: Using PM2 (Recommended)**
```bash
# Install PM2 globally
npm install -g pm2

# Start application with PM2
pm2 start npm --name "sportsradar" -- start

# Save PM2 configuration
pm2 save

# Set PM2 to start on server reboot
pm2 startup
```

**Option 2: Using Node.js directly**
```bash
npm start
# or
pnpm start
```

**Option 3: Using HostGator's Node.js App Manager**
- [ ] Log into cPanel
- [ ] Open "Setup Node.js App"
- [ ] Click "Create Application"
- [ ] Set Node.js version: 22.x
- [ ] Set Application root: `/home/username/sportsradarltd`
- [ ] Set Application URL: `sportsradarltd.com`
- [ ] Set Application startup file: `server/index.js`
- [ ] Click "Create"

---

## 7️⃣ SSL CERTIFICATE & DOMAIN CONFIGURATION

### 🚀 Secure Your Website

#### A. Install SSL Certificate
- [ ] Log into cPanel
- [ ] Navigate to "SSL/TLS Status"
- [ ] Click "Run AutoSSL" for your domain
- [ ] Wait for certificate to be issued (5-10 minutes)
- [ ] Verify HTTPS is working: `https://sportsradarltd.com`

#### B. Force HTTPS Redirect
Create/edit `.htaccess` file in public directory:
```apache
RewriteEngine On
RewriteCond %{HTTPS} off
RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
```

#### C. Update BASE_URL in .env
```bash
BASE_URL=https://sportsradarltd.com
```

---

## 8️⃣ TESTING CHECKLIST (PRODUCTION ENVIRONMENT)

### 🚀 Verify All Features Work on HostGator

#### A. Frontend Testing
- [ ] Homepage loads correctly
- [ ] All product images display
- [ ] Product listings page works
- [ ] Product detail pages load
- [ ] Quick View modal opens and functions
- [ ] Shopping cart adds/removes items
- [ ] Mobile responsive design works

#### B. Payment Processing Testing
- [ ] Checkout page loads
- [ ] Square payment form displays
- [ ] Test payment with real credit card (small amount)
- [ ] Order confirmation page displays
- [ ] Order appears in admin dashboard
- [ ] Order confirmation email received

#### C. Shipping Calculation Testing
- [ ] Shipping rates calculate for domestic orders
- [ ] Free shipping applies for orders ≥ $500
- [ ] International shipping rates display ($29.99+)
- [ ] Flat-rate fallback works if APIs fail
- [ ] Insurance calculated correctly

#### D. Email Notifications Testing
- [ ] Order confirmation email (customer)
- [ ] New order notification (admin)
- [ ] Shipping notification (when tracking added)
- [ ] Abandoned cart email (1 hour after abandonment)
- [ ] Contact form submission email
- [ ] Review submission notification

#### E. Customer Account Testing
- [ ] Customer can create account
- [ ] Customer can log in
- [ ] Order history displays correctly
- [ ] Reorder functionality works
- [ ] Email preferences can be updated
- [ ] Unsubscribe link works

#### F. Admin Dashboard Testing
- [ ] Admin can log in
- [ ] Order management page loads
- [ ] Can add tracking numbers
- [ ] Can mark orders as shipped
- [ ] Product management works (via Database UI)
- [ ] Review moderation works
- [ ] Abandoned cart viewer displays data
- [ ] Customer export (CSV) works

#### G. Security Testing
- [ ] HTTPS certificate valid
- [ ] Contact form CAPTCHA works
- [ ] Payment processing is secure (PCI compliant)
- [ ] Admin pages require authentication
- [ ] Session management works correctly

#### H. SEO Testing
- [ ] Meta tags present on all pages
- [ ] H1/H2/H3 tags display correctly
- [ ] Image alt text present
- [ ] Sitemap.xml accessible: `/sitemap.xml`
- [ ] Robots.txt accessible: `/robots.txt`
- [ ] Schema.org markup present (check with Google Rich Results Test)

---

## 9️⃣ POST-DEPLOYMENT CONFIGURATION

### 🚀 Final Setup Steps

#### A. Google Search Console
- [ ] Add property: `https://sportsradarltd.com`
- [ ] Verify ownership (HTML file upload or DNS record)
- [ ] Submit sitemap: `https://sportsradarltd.com/sitemap.xml`
- [ ] Request indexing for key pages

#### B. Google Analytics 4
- [ ] Create GA4 property
- [ ] Install tracking code (if not already in code)
- [ ] Verify tracking is working
- [ ] Set up conversion goals (purchases, form submissions)

#### C. Square Dashboard Configuration
- [ ] Verify production API keys are active
- [ ] Test webhook endpoints (if configured)
- [ ] Set up payment notifications
- [ ] Configure refund policies

#### D. Veeqo Integration
- [ ] Verify orders are being sent to Veeqo
- [ ] Test order fulfillment workflow
- [ ] Configure shipping label printing
- [ ] Set up inventory sync (if applicable)

#### E. Email Deliverability
- [ ] Set up SPF record for domain
- [ ] Set up DKIM record for domain
- [ ] Set up DMARC record for domain
- [ ] Test email deliverability (mail-tester.com)
- [ ] Whitelist sender email in admin inbox

#### F. Backup Configuration
- [ ] Set up automated database backups (daily)
- [ ] Set up file backups (weekly)
- [ ] Test backup restoration process
- [ ] Document backup locations and procedures

---

## 🔟 MONITORING & MAINTENANCE

### 🚀 Ongoing Tasks

#### A. Daily Monitoring
- [ ] Check for new orders
- [ ] Process orders in Veeqo
- [ ] Add tracking numbers
- [ ] Respond to contact form submissions
- [ ] Monitor abandoned carts

#### B. Weekly Monitoring
- [ ] Review sales analytics
- [ ] Check email deliverability
- [ ] Monitor website uptime
- [ ] Review customer feedback/reviews
- [ ] Check for error logs

#### C. Monthly Maintenance
- [ ] Update Node.js dependencies (security patches)
- [ ] Review and approve customer reviews
- [ ] Export customer data for email marketing
- [ ] Review referral source analytics
- [ ] Update product inventory/pricing

#### D. Quarterly Tasks
- [ ] Review SEO performance (Google Search Console)
- [ ] Update product descriptions/images
- [ ] Review and update policies (shipping, returns)
- [ ] Analyze conversion rates
- [ ] Plan promotional campaigns

---

## 📞 SUPPORT & TROUBLESHOOTING

### Common Issues & Solutions

#### Issue: Website not loading
- Check Node.js process is running (`pm2 status`)
- Check .env file has correct values
- Check database connection
- Check HostGator server logs

#### Issue: Payments failing
- Verify Square production keys are correct
- Check Square dashboard for error messages
- Verify SSL certificate is valid
- Test with different credit card

#### Issue: Emails not sending
- Verify SMTP credentials in .env
- Check email account is not suspended
- Test SMTP connection from cPanel
- Check spam folder

#### Issue: Shipping rates not calculating
- Verify UPS/USPS API credentials
- Check product dimensions are populated
- Verify flat-rate fallback is working
- Check server logs for API errors

### HostGator Support
- **Phone**: 1-866-964-2867
- **Live Chat**: Available 24/7 via cPanel
- **Email**: support@hostgator.com
- **Knowledge Base**: https://www.hostgator.com/help

### Third-Party Service Support
- **Square**: https://squareup.com/help/us/en
- **UPS**: https://www.ups.com/us/en/support/contact-us.page
- **USPS**: https://www.usps.com/help/contact-us.htm
- **Veeqo**: https://help.veeqo.com/

---

## ✅ DEPLOYMENT COMPLETION CHECKLIST

### Final Verification

- [ ] All environment variables configured correctly
- [ ] Database schema imported and seeded
- [ ] Application running on HostGator
- [ ] SSL certificate installed and HTTPS working
- [ ] Domain pointing to correct server
- [ ] Test order completed successfully
- [ ] Payment processing working (Square production)
- [ ] Shipping rates calculating correctly
- [ ] Email notifications sending
- [ ] Customer accounts working
- [ ] Admin dashboard accessible
- [ ] All pages loading correctly
- [ ] Mobile responsive design verified
- [ ] SEO elements present (meta tags, H1/H2/H3, alt text)
- [ ] Google Search Console configured
- [ ] Google Analytics tracking
- [ ] Backup system configured
- [ ] Monitoring tools set up

---

## 🎉 DEPLOYMENT COMPLETE!

Once all items above are checked, your Sports Radar Ltd e-commerce website is live and ready for customers!

**Production URL**: https://sportsradarltd.com  
**Admin Dashboard**: https://sportsradarltd.com/admin  
**Database UI**: https://sportsradarltd.com/database (if enabled)

**Important**: Keep this checklist and all credentials in a secure location. Document any changes or customizations made post-deployment.

---

**Document Version**: 1.0  
**Last Updated**: December 2, 2024  
**Prepared For**: Sports Radar Ltd Website Deployment
