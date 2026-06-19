# E-Commerce Website - Deployment Checklist Template

**Purpose**: Complete step-by-step guide to deploy e-commerce website from development to production hosting  
**Last Updated**: December 2, 2024  
**Project Name**: _________________________  
**Domain**: _________________________  
**Hosting Provider**: _________________________

---

## 📋 LEGEND

- ✅ **Already Completed** - Done in development environment
- 🧪 **Testing/Sandbox** - Currently using test/sandbox credentials
- 🚀 **Production Required** - Must be done for production deployment
- 🔄 **Environment Switch** - Change from test to production credentials

---

## 1️⃣ PRE-DEPLOYMENT: DEVELOPMENT STATUS

### ✅ Website Features Checklist
- [ ] Products loaded with images and specifications (Quantity: _____)
- [ ] Shopping cart and checkout flow
- [ ] Customer accounts and order history
- [ ] Admin dashboard for order management
- [ ] Admin link visible in header navigation (always visible, access control on page)
- [ ] Email notifications configured
- [ ] Product reviews (if applicable)
- [ ] SEO optimization (H1/H2/H3 tags, meta tags, alt text)
- [ ] Mobile responsive design
- [ ] Quick View modal functionality (if applicable)
- [ ] Abandoned cart recovery system (if applicable)
- [ ] Contact form with CAPTCHA

### 🧪 Test vs Production Credentials

**Payment Processing:**
- [ ] 🧪 Currently using: ☐ Sandbox ☐ Production
- [ ] Provider: _________________________
- [ ] 🔄 Switch to production keys before deployment

**Shipping APIs:**
- [ ] 🧪 Currently using: ☐ Test ☐ Production  
- [ ] Providers: _________________________
- [ ] 🔄 Switch to production keys before deployment

**Email Service:**
- [ ] 🧪 Currently using: ☐ Test ☐ Production
- [ ] Provider: _________________________
- [ ] 🔄 Switch to production credentials before deployment

**CAPTCHA:**
- [ ] 🧪 Currently using: ☐ Test ☐ Production
- [ ] Provider: _________________________
- [ ] 🔄 Switch to production keys before deployment

---

## 2️⃣ HOSTING SETUP

### 🚀 Required Hosting Account Configuration

#### A. Hosting Plan Requirements
- [ ] Hosting plan type: _________________________
- [ ] Node.js support (version 22.x or higher)
- [ ] Database support: _________________________
- [ ] SSL certificate (free Let's Encrypt or purchased)
- [ ] Minimum RAM: _________ GB
- [ ] SSH access enabled
- [ ] Hosting control panel: _________________________

#### B. Domain Configuration
- [ ] Domain name: _________________________
- [ ] Domain pointed to hosting nameservers
- [ ] DNS A record configured
- [ ] SSL certificate installed and active
- [ ] WWW and non-WWW redirects configured
- [ ] Verify HTTPS is working

#### C. Database Setup
- [ ] Database type: _________________________
- [ ] Database name: _________________________
- [ ] Database user: _________________________
- [ ] Database password: _________________________
- [ ] Database host: _________________________
- [ ] Database port: _________________________
- [ ] Import database schema completed
- [ ] Test database connection

#### D. Email Account Setup
- [ ] Email address for notifications: _________________________
- [ ] SMTP host: _________________________
- [ ] SMTP port: _________________________
- [ ] SMTP username: _________________________
- [ ] SMTP password: _________________________
- [ ] SMTP encryption: ☐ SSL (465) ☐ TLS (587)
- [ ] Test SMTP connection

---

## 3️⃣ ENVIRONMENT VARIABLES CONFIGURATION

### 🚀 Required Environment Variables

Create a `.env` file in your application root with these variables:

#### Database Configuration
```bash
DATABASE_URL=_________________________
```

#### JWT & Session Security
```bash
JWT_SECRET=_________________________
SESSION_SECRET=_________________________
```
**Note**: Generate random 64-character strings for these secrets

#### Payment Processing (PRODUCTION)
```bash
# Provider: _________________________
PAYMENT_APP_ID=_________________________
PAYMENT_ACCESS_TOKEN=_________________________
PAYMENT_LOCATION_ID=_________________________ (if applicable)
```

#### Shipping APIs (PRODUCTION)
```bash
# Provider 1: _________________________
SHIPPING_API_KEY_1=_________________________
SHIPPING_API_SECRET_1=_________________________ (if applicable)
SHIPPING_ACCOUNT_NUMBER_1=_________________________ (if applicable)

# Provider 2: _________________________
SHIPPING_API_KEY_2=_________________________
SHIPPING_API_SECRET_2=_________________________ (if applicable)
```

#### Order Fulfillment (if applicable)
```bash
# Provider: _________________________
FULFILLMENT_API_KEY=_________________________
```

#### Email Configuration (PRODUCTION)
```bash
SMTP_HOST=_________________________
SMTP_PORT=_________________________
SMTP_USER=_________________________
SMTP_PASSWORD=_________________________
SMTP_FROM_EMAIL=_________________________
SMTP_FROM_NAME=_________________________
```

#### CAPTCHA (PRODUCTION)
```bash
# Provider: _________________________
CAPTCHA_SITE_KEY=_________________________
CAPTCHA_SECRET_KEY=_________________________
```

#### Application Configuration
```bash
NODE_ENV=production
PORT=3000
BASE_URL=https://_________________________
```

---

## 4️⃣ FILE DEPLOYMENT

### 🚀 Upload Website Files

#### A. Download Deployment Package
- [ ] Download all website files from development environment
- [ ] Verify package includes:
  - [ ] `/client` - Frontend application
  - [ ] `/server` - Backend application
  - [ ] `/drizzle` - Database schema and migrations
  - [ ] `/shared` - Shared constants and types
  - [ ] `package.json` - Dependencies list
  - [ ] `.env.example` - Environment variables template

#### B. Upload via FTP/SFTP or SSH
- [ ] Connect to hosting via: ☐ FTP ☐ SFTP ☐ SSH
- [ ] Upload method: _________________________
- [ ] Application directory: _________________________
- [ ] All files uploaded successfully
- [ ] File permissions set correctly:
  - [ ] Directories: `755`
  - [ ] Files: `644`
  - [ ] Executable files: `755`

#### C. Install Dependencies
```bash
# SSH into server
ssh _________________________

# Navigate to application directory
cd _________________________

# Install Node.js dependencies
npm install --production
# or
pnpm install --prod
```

- [ ] Dependencies installed successfully
- [ ] No error messages during installation

---

## 5️⃣ DATABASE SETUP

### 🚀 Initialize Database Schema

#### A. Import Database Schema
- [ ] Method used: ☐ cPanel phpMyAdmin ☐ SSH command line ☐ Other: _________
- [ ] Schema file imported successfully
- [ ] All tables created

#### B. Run Database Migrations
```bash
# Run migrations
npm run db:push
# or
pnpm db:push
```

- [ ] Migrations completed successfully
- [ ] No error messages

#### C. Load Initial Data
- [ ] Products loaded (Quantity: _____)
- [ ] Categories configured
- [ ] Admin user account created
- [ ] Test data loaded (if applicable)

**Admin Account Details:**
- Username/Email: _________________________
- Role set to: `admin`
- Password: _________________________ (store securely)

---

## 6️⃣ BUILD & START APPLICATION

### 🚀 Production Build

#### A. Build Frontend
```bash
cd _________________________
npm run build
# or
pnpm build
```

- [ ] Build completed successfully
- [ ] Production files created in `/client/dist`

#### B. Start Production Server

**Method Used:** ☐ PM2 ☐ Node.js directly ☐ Hosting control panel ☐ Other: _________

**If using PM2:**
```bash
# Install PM2 globally
npm install -g pm2

# Start application
pm2 start npm --name "project-name" -- start

# Save PM2 configuration
pm2 save

# Set PM2 to start on server reboot
pm2 startup
```

**If using hosting control panel:**
- [ ] Node.js app created in control panel
- [ ] Node.js version set: _________________________
- [ ] Application root: _________________________
- [ ] Application URL: _________________________
- [ ] Startup file: _________________________
- [ ] Application started successfully

---

## 7️⃣ SSL CERTIFICATE & DOMAIN CONFIGURATION

### 🚀 Secure Your Website

#### A. Install SSL Certificate
- [ ] SSL certificate provider: _________________________
- [ ] Certificate installed successfully
- [ ] HTTPS working: https://_________________________
- [ ] Certificate auto-renewal configured (if applicable)

#### B. Force HTTPS Redirect
- [ ] HTTPS redirect configured
- [ ] HTTP requests redirect to HTTPS
- [ ] Tested from multiple browsers

#### C. Update BASE_URL in .env
```bash
BASE_URL=https://_________________________
```

- [ ] BASE_URL updated
- [ ] Application restarted

---

## 8️⃣ TESTING CHECKLIST (PRODUCTION ENVIRONMENT)

### 🚀 Verify All Features Work in Production

#### A. Frontend Testing
- [ ] Homepage loads correctly
- [ ] All product images display
- [ ] Product listings page works
- [ ] Product detail pages load
- [ ] Quick View modal opens and functions (if applicable)
- [ ] Shopping cart adds/removes items
- [ ] Mobile responsive design works
- [ ] All navigation links work

#### B. Payment Processing Testing
- [ ] Checkout page loads
- [ ] Payment form displays
- [ ] Test payment with real credit card (small amount: $_______)
- [ ] Order confirmation page displays
- [ ] Order appears in admin dashboard
- [ ] Order confirmation email received

**Test Transaction Details:**
- Date: _________________________
- Amount: $_________________________
- Order Number: _________________________
- Result: ☐ Success ☐ Failed (notes: _________)

#### C. Shipping Calculation Testing
- [ ] Shipping rates calculate for domestic orders
- [ ] Free shipping applies correctly (if applicable)
- [ ] International shipping rates display (if applicable)
- [ ] Multiple carrier options shown (if applicable)
- [ ] Insurance calculated correctly (if applicable)

#### D. Email Notifications Testing
- [ ] Order confirmation email (customer)
- [ ] New order notification (admin)
- [ ] Shipping notification (when tracking added)
- [ ] Abandoned cart email (if applicable)
- [ ] Contact form submission email
- [ ] Review submission notification (if applicable)

**Email Test Results:**
- [ ] All emails received successfully
- [ ] Email formatting correct
- [ ] Links in emails work
- [ ] Sender name/address correct

#### E. Customer Account Testing
- [ ] Customer can create account
- [ ] Customer can log in
- [ ] Order history displays correctly
- [ ] Reorder functionality works (if applicable)
- [ ] Email preferences can be updated
- [ ] Unsubscribe link works (if applicable)

#### F. Admin Dashboard Testing
- [ ] Admin can log in
- [ ] Admin link visible in header navigation
- [ ] Non-admin users see "Access Denied" message
- [ ] Order management page loads
- [ ] Can add tracking numbers
- [ ] Can mark orders as shipped
- [ ] Product management works
- [ ] Review moderation works (if applicable)
- [ ] Abandoned cart viewer displays data (if applicable)
- [ ] Customer export (CSV) works (if applicable)

**Admin Login Details:**
- Email: _________________________
- Role verified: `admin`
- Access: ☐ Full access ☐ Issues (notes: _________)

#### G. Security Testing
- [ ] HTTPS certificate valid
- [ ] Contact form CAPTCHA works
- [ ] Payment processing is secure (PCI compliant)
- [ ] Admin pages require authentication
- [ ] Session management works correctly
- [ ] SQL injection protection verified
- [ ] XSS protection verified

#### H. SEO Testing
- [ ] Meta tags present on all pages
- [ ] H1/H2/H3 tags display correctly
- [ ] Image alt text present
- [ ] Sitemap.xml accessible: /sitemap.xml
- [ ] Robots.txt accessible: /robots.txt
- [ ] Schema.org markup present (verify with Google Rich Results Test)

---

## 9️⃣ POST-DEPLOYMENT CONFIGURATION

### 🚀 Final Setup Steps

#### A. Google Search Console
- [ ] Property added: _________________________
- [ ] Ownership verified (method: _________)
- [ ] Sitemap submitted: _________________________/sitemap.xml
- [ ] Key pages indexed requested

#### B. Google Analytics (if applicable)
- [ ] GA4 property created
- [ ] Property ID: _________________________
- [ ] Tracking code installed
- [ ] Tracking verified
- [ ] Conversion goals configured

#### C. Payment Provider Dashboard
- [ ] Production API keys verified active
- [ ] Webhook endpoints configured (if applicable)
- [ ] Payment notifications enabled
- [ ] Refund policies configured

#### D. Shipping/Fulfillment Integration
- [ ] Orders being sent to fulfillment system (if applicable)
- [ ] Order fulfillment workflow tested
- [ ] Shipping label printing configured (if applicable)
- [ ] Inventory sync configured (if applicable)

#### E. Email Deliverability
- [ ] SPF record configured
- [ ] DKIM record configured
- [ ] DMARC record configured
- [ ] Email deliverability tested (mail-tester.com score: _____/10)
- [ ] Sender email whitelisted in admin inbox

#### F. Backup Configuration
- [ ] Automated database backups configured (frequency: _________)
- [ ] File backups configured (frequency: _________)
- [ ] Backup restoration tested
- [ ] Backup locations documented: _________________________

---

## 🔟 MONITORING & MAINTENANCE

### 🚀 Ongoing Tasks

#### A. Daily Monitoring
- [ ] Check for new orders
- [ ] Process orders in fulfillment system
- [ ] Add tracking numbers
- [ ] Respond to contact form submissions
- [ ] Monitor abandoned carts (if applicable)

#### B. Weekly Monitoring
- [ ] Review sales analytics
- [ ] Check email deliverability
- [ ] Monitor website uptime
- [ ] Review customer feedback/reviews
- [ ] Check for error logs

#### C. Monthly Maintenance
- [ ] Update Node.js dependencies (security patches)
- [ ] Review and approve customer reviews (if applicable)
- [ ] Export customer data for email marketing
- [ ] Review referral source analytics (if applicable)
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
**Troubleshooting steps:**
- [ ] Check Node.js process is running
- [ ] Verify .env file has correct values
- [ ] Test database connection
- [ ] Check hosting server logs
- [ ] Contact hosting support if needed

#### Issue: Payments failing
**Troubleshooting steps:**
- [ ] Verify payment provider production keys are correct
- [ ] Check payment provider dashboard for error messages
- [ ] Verify SSL certificate is valid
- [ ] Test with different credit card
- [ ] Contact payment provider support

#### Issue: Emails not sending
**Troubleshooting steps:**
- [ ] Verify SMTP credentials in .env
- [ ] Check email account is not suspended
- [ ] Test SMTP connection from hosting control panel
- [ ] Check spam folder
- [ ] Verify SPF/DKIM/DMARC records
- [ ] Contact hosting support

#### Issue: Shipping rates not calculating
**Troubleshooting steps:**
- [ ] Verify shipping API credentials
- [ ] Check product dimensions are populated
- [ ] Verify flat-rate fallback is working (if applicable)
- [ ] Check server logs for API errors
- [ ] Contact shipping provider support

### Hosting Support
- **Provider**: _________________________
- **Phone**: _________________________
- **Email**: _________________________
- **Live Chat**: _________________________
- **Knowledge Base**: _________________________

### Third-Party Service Support
- **Payment Provider**: _________________________
  - Support URL: _________________________
- **Shipping Provider 1**: _________________________
  - Support URL: _________________________
- **Shipping Provider 2**: _________________________
  - Support URL: _________________________
- **Email Provider**: _________________________
  - Support URL: _________________________

---

## ✅ DEPLOYMENT COMPLETION CHECKLIST

### Final Verification

- [ ] All environment variables configured correctly
- [ ] Database schema imported and seeded
- [ ] Application running on hosting server
- [ ] SSL certificate installed and HTTPS working
- [ ] Domain pointing to correct server
- [ ] Test order completed successfully
- [ ] Payment processing working (production keys)
- [ ] Shipping rates calculating correctly
- [ ] Email notifications sending
- [ ] Customer accounts working
- [ ] Admin dashboard accessible
- [ ] Admin link visible in navigation
- [ ] All pages loading correctly
- [ ] Mobile responsive design verified
- [ ] SEO elements present (meta tags, H1/H2/H3, alt text)
- [ ] Google Search Console configured
- [ ] Google Analytics tracking (if applicable)
- [ ] Backup system configured
- [ ] Monitoring tools set up

---

## 🎉 DEPLOYMENT COMPLETE!

Once all items above are checked, your e-commerce website is live and ready for customers!

**Production URL**: https://_________________________  
**Admin Dashboard**: https://_________________________/admin  
**Admin Email**: _________________________  
**Admin Password**: _________________________ (store securely)

**Important**: Keep this checklist and all credentials in a secure location. Document any changes or customizations made post-deployment.

---

## 📝 NOTES & CUSTOMIZATIONS

Use this section to document any project-specific customizations, special configurations, or important notes:

_________________________________________________________________________________________

_________________________________________________________________________________________

_________________________________________________________________________________________

_________________________________________________________________________________________

_________________________________________________________________________________________

---

**Document Version**: 1.0  
**Template Created**: December 2, 2024  
**Last Updated**: _________________________  
**Completed By**: _________________________  
**Deployment Date**: _________________________
