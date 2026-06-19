# E-Commerce Website Setup Checklist

**Document Purpose**: This comprehensive checklist consolidates all requirements, credentials, and information needed to build a complete e-commerce website similar to Sports Radar Ltd. Use this as a reference for future projects to ensure smoother setup and avoid delays.

**Created**: December 1, 2024  
**Author**: Manus AI  
**Project**: Sports Radar Ltd (sportsradarltd.com)

---

## Table of Contents

1. [Business Information](#business-information)
2. [Payment Processing](#payment-processing)
3. [Shipping & Fulfillment](#shipping--fulfillment)
4. [Email & Communications](#email--communications)
5. [Security & Anti-Spam](#security--anti-spam)
6. [Analytics & Tracking](#analytics--tracking)
7. [Product Data](#product-data)
8. [Content & Media](#content--media)
9. [Hosting & Database](#hosting--database)
10. [Admin Access](#admin-access)

---

## Business Information

### Company Details

The foundation of your website starts with accurate business information that will appear throughout the site and in legal documents.

| **Information Type** | **Details Required** | **Where It's Used** |
|---------------------|---------------------|---------------------|
| **Legal Business Name** | Full registered company name | Footer, About page, Legal documents |
| **Doing Business As (DBA)** | Trade name if different from legal name | Marketing materials, Header |
| **Physical Address** | Complete street address with city, state, ZIP | Contact page, Footer, Shipping origin |
| **Mailing Address** | If different from physical address | Returns, Legal correspondence |
| **Business Phone** | Customer service number (optional for website) | Contact methods |
| **Business Email** | General inquiry email (optional for website) | Contact form notifications |
| **Year Established** | Founding year | About page, Trust signals |
| **Tax ID / EIN** | For business verification | Payment processor setup |

**Sports Radar Ltd Example:**
- **Name**: Sports Radar Ltd
- **Address**: 7397 S Suncoast Blvd, Homosassa, FL 34446
- **Established**: 1991
- **Policy**: No phone/email published on website (contact form only)

### Brand Identity

| **Asset** | **Specifications** | **Purpose** |
|-----------|-------------------|-------------|
| **Logo** | PNG/SVG with transparent background, minimum 500px width | Header, favicon, emails |
| **Favicon** | 32x32px and 192x192px versions | Browser tab icon |
| **Brand Colors** | Primary, secondary, accent colors (HEX codes) | Website theme, emails |
| **Tagline** | Short memorable phrase (5-10 words) | Hero section, meta descriptions |
| **Mission Statement** | 2-3 sentences describing company purpose | About page |

**Sports Radar Ltd Example:**
- **Tagline**: "Professional Speed Measurement Systems"
- **Subtitle**: "Trusted since 1991 for accurate speed measurement"

---

## Payment Processing

### Square Payment Integration

Square is the payment processor used for this project. You'll need both sandbox (testing) and production credentials.

| **Credential** | **Where to Find** | **Environment Variable** | **Required For** |
|---------------|------------------|------------------------|-----------------|
| **Application ID** | Square Developer Dashboard → Applications | `VITE_SQUARE_APPLICATION_ID` | Frontend SDK initialization |
| **Access Token** | Square Developer Dashboard → Credentials | `SQUARE_ACCESS_TOKEN` | Backend payment processing |
| **Location ID** | Square Dashboard → Locations | Used in payment requests | Transaction processing |

**Setup Steps:**

1. Create Square Developer account at https://developer.squareup.com
2. Create new application in Developer Dashboard
3. Generate Production Access Token (keep secure - never expose to frontend)
4. Copy Application ID (safe to expose in frontend)
5. Note your Location ID from Square Dashboard
6. Enable Web Payments SDK in application settings
7. Configure allowed domains for production deployment

**Sports Radar Ltd Credentials:**
- **Application ID**: `sq0idp-M3xqABzeoInDVR4uMJ91Zw` (Production)
- **Access Token**: Stored securely in environment variables

**Testing:**
- Use Square's test card numbers for sandbox testing
- Test card: `4111 1111 1111 1111`, any future expiry, any CVV

---

## Shipping & Fulfillment

### Veeqo Integration

Veeqo is used for order fulfillment and inventory management. Orders placed on the website automatically sync to Veeqo.

| **Credential** | **Where to Find** | **Environment Variable** | **Purpose** |
|---------------|------------------|------------------------|-------------|
| **API Key** | Veeqo Settings → API Keys | `VEEQO_API_KEY` | Order creation, inventory sync |

**Setup Steps:**

1. Create Veeqo account at https://www.veeqo.com
2. Navigate to Settings → Integrations → API
3. Generate new API key
4. Configure warehouse locations
5. Set up shipping carriers in Veeqo
6. Map product SKUs between website and Veeqo

**Sports Radar Ltd Configuration:**
- Orders automatically sent to Veeqo after successful payment
- Includes shipping service, insurance, signature requirements in order notes

### UPS Shipping API

UPS provides real-time shipping rate calculations and address validation.

| **Credential** | **Where to Find** | **Environment Variable** | **Purpose** |
|---------------|------------------|------------------------|-------------|
| **Client ID** | UPS Developer Portal | `UPS_CLIENT_ID` | OAuth2 authentication |
| **Client Secret** | UPS Developer Portal | `UPS_CLIENT_SECRET` | OAuth2 authentication |
| **Account Number** | UPS Account Dashboard | `UPS_ACCOUNT_NUMBER` | Negotiated rates access |

**Setup Steps:**

1. Create UPS account at https://www.ups.com
2. Register for UPS Developer Portal access
3. Create application in Developer Portal
4. Generate OAuth2 credentials (Client ID & Secret)
5. Request access to Rating API and Address Validation API
6. Obtain your UPS Account Number for negotiated rates
7. Configure pickup address (shipping origin)

**Sports Radar Ltd Configuration:**
- **Account Number**: 3231E3
- **Negotiated Rates**: Enabled
- **APIs Used**: Rating API, Address Validation API

### USPS Shipping API

USPS provides domestic and international shipping rate calculations.

| **Credential** | **Where to Find** | **Environment Variable** | **Purpose** |
|---------------|------------------|------------------------|-------------|
| **Consumer Key** | USPS Business Customer Gateway | `USPS_CONSUMER_KEY` | API authentication |
| **Consumer Secret** | USPS Business Customer Gateway | `USPS_CONSUMER_SECRET` | API authentication |

**Setup Steps:**

1. Create USPS Business Account at https://gateway.usps.com
2. Register for Web Tools API access
3. Generate Consumer Key and Consumer Secret
4. Request access to Domestic and International APIs
5. Configure CRID (Customer Registration ID) if needed
6. Test with sandbox environment first

**API Endpoints Used:**
- Domestic pricing: `/prices/v3/base-rates/search`
- International pricing: `/international-prices/v3/base-rates/search`

### Shipping Configuration

| **Setting** | **Value** | **Notes** |
|------------|----------|-----------|
| **Free Shipping Threshold** | $500+ orders | For radar guns and displays only |
| **Free Shipping Region** | Continental US (48 states) | Excludes AK, HI, territories |
| **Handling Time** | 2 business days | Standard processing time |
| **Build-to-Order Items** | Custom handling times | Set per product (e.g., 5-7 days) |
| **Insurance** | 0.9% of order value, $2.70 minimum | Offered at checkout |
| **Signature Required** | All orders | Mandatory for all shipments |
| **International Shipping** | Available to all countries | Flat rate or carrier calculated |

**Product Dimensions Required:**

For accurate shipping calculations, each product needs:
- **Weight** (in pounds)
- **Length** (in inches)
- **Width** (in inches)
- **Height** (in inches)

---

## Email & Communications

### Email Service Options

You have two primary options for sending transactional emails (order confirmations, shipping notifications, abandoned cart recovery):

1. **SMTP via Your Hosting Provider** (Recommended for most users)
2. **Third-Party Email Service** (SendGrid, Resend, Mailgun, etc.)

### Option 1: SMTP Email (HostGator or Similar Hosting)

**Most hosting providers include SMTP email service at no additional cost.** This is the simplest option if you already have web hosting.

| **Credential** | **Where to Find** | **Environment Variable** | **Purpose** |
|---------------|------------------|------------------------|-------------|
| **SMTP Host** | cPanel → Email Accounts → Configure Email Client | Hardcoded in `server/smtp-email.ts` | Mail server address |
| **SMTP Port** | Usually 465 (SSL) or 587 (TLS) | Hardcoded in `server/smtp-email.ts` | Mail server port |
| **Email Address** | cPanel → Email Accounts | Hardcoded in `server/smtp-email.ts` | From address |
| **Email Password** | Set when creating email account | `SMTP_PASSWORD` | Authentication |

**Setup Steps:**

1. Log into your hosting provider's cPanel (HostGator, Bluehost, SiteGround, etc.)
2. Navigate to **Email Accounts**
3. Create a new email account (e.g., `noreply@yourdomain.com` or `orders@yourdomain.com`)
4. Set a strong password for the email account
5. Click **"Connect Devices"** or **"Configure Email Client"** to view SMTP settings
6. Note the following information:
   - SMTP Host (usually `mail.yourdomain.com`)
   - SMTP Port (465 for SSL or 587 for TLS)
   - Username (the full email address)
   - Password (what you just set)
7. Update `server/smtp-email.ts` with your SMTP host, port, and email address
8. Add `SMTP_PASSWORD` to environment variables via Management UI → Settings → Secrets

**Sports Radar Ltd SMTP Configuration:**
- **SMTP Host**: `mail.sportsradarltd.com`
- **SMTP Port**: `465` (SSL)
- **Email Address**: `noreply@sportsradarltd.com`
- **Password**: Stored in `SMTP_PASSWORD` environment variable
- **From Name**: "Sports Radar Ltd"

**Advantages:**
- ✅ No additional cost (included with hosting)
- ✅ Simple setup (5-10 minutes)
- ✅ No third-party dependencies
- ✅ Works immediately

**Limitations:**
- ⚠️ Daily sending limits (usually 500-1000 emails/day)
- ⚠️ May have lower deliverability than specialized services
- ⚠️ No advanced analytics or tracking

### Option 2: SendGrid Email Service (Alternative)

If you need higher volume or better deliverability, consider a dedicated email service.

| **Credential** | **Where to Find** | **Environment Variable** | **Purpose** |
|---------------|------------------|------------------------|-------------|
| **API Key** | SendGrid Settings → API Keys | `SENDGRID_API_KEY` | Email sending |
| **Sender Email** | Verified in SendGrid | `SENDGRID_FROM_EMAIL` | From address |
| **Sender Name** | Your choice | `SENDGRID_FROM_NAME` | From name |

**Setup Steps:**

1. Create SendGrid account at https://sendgrid.com (Free tier: 100 emails/day)
2. Verify sender email address (single sender verification)
3. Or verify entire domain for better deliverability (requires DNS changes)
4. Generate API key with Mail Send permissions
5. Set up domain authentication (SPF, DKIM records) for better deliverability
6. Update code to use SendGrid API instead of SMTP
7. Monitor email deliverability and reputation in SendGrid dashboard

**Advantages:**
- ✅ Better deliverability (99%+ inbox placement)
- ✅ Advanced analytics and tracking
- ✅ Higher sending limits (100/day free, paid plans for more)
- ✅ Email validation and list management tools

**Limitations:**
- ⚠️ Requires code changes to switch from SMTP
- ⚠️ Free tier limited to 100 emails/day
- ⚠️ Paid plans required for higher volume ($19.95+/month)

**Email Types Configured:**

| **Email Type** | **Trigger** | **Recipients** | **Content** |
|---------------|------------|---------------|-------------|
| **Order Confirmation** | Payment successful | Customer | Order details, items, shipping address |
| **Admin Order Notification** | New order placed | Admin | Order summary, customer info, referral source |
| **Shipping Notification** | Tracking number added | Customer | Tracking number, carrier, estimated delivery |
| **Abandoned Cart (1st)** | 1 hour after abandonment | Customer | Cart items, recovery link |
| **Abandoned Cart (2nd)** | Manual send after 24 hours | Customer | Follow-up reminder |
| **Abandoned Cart (3rd)** | Manual send after 7 days | Customer | Last chance offer |
| **Review Submitted** | Customer submits review | Admin | Review content, approval link |

**Sports Radar Ltd Configuration:**
- **Email Service**: SMTP via HostGator
- **Admin Email**: admin@sportsradarltd.com (receives order notifications)
- **From Email**: noreply@sportsradarltd.com (sends automated emails)
- **All emails**: Branded HTML templates with logo and company colors

---

## Security & Anti-Spam

### Cloudflare Turnstile CAPTCHA

Cloudflare Turnstile protects contact forms from bot submissions (free alternative to reCAPTCHA).

| **Credential** | **Where to Find** | **Environment Variable** | **Purpose** |
|---------------|------------------|------------------------|-------------|
| **Site Key** | Cloudflare Dashboard → Turnstile | `VITE_TURNSTILE_SITE_KEY` | Frontend widget |
| **Secret Key** | Cloudflare Dashboard → Turnstile | `TURNSTILE_SECRET_KEY` | Backend verification |

**Setup Steps:**

1. Create Cloudflare account at https://www.cloudflare.com
2. Navigate to Turnstile in dashboard
3. Create new site
4. Choose widget mode (Managed, Non-Interactive, or Invisible)
5. Add your domain to allowed domains
6. Copy Site Key (for frontend) and Secret Key (for backend)
7. Implement widget on forms
8. Verify tokens on backend before processing

**Sports Radar Ltd Configuration:**
- **Site Key**: `0x4AAAAAAADzhj_qDsMSiqfU`
- **Secret Key**: Stored securely in environment variables
- **Widget Mode**: Managed (visible checkbox)
- **Used On**: Contact form

---

## Analytics & Tracking

### Google Analytics 4

Google Analytics tracks visitor behavior, conversions, and traffic sources.

| **Information** | **Where to Find** | **Environment Variable** | **Purpose** |
|----------------|------------------|------------------------|-------------|
| **Measurement ID** | Google Analytics → Admin → Data Streams | `VITE_GA4_MEASUREMENT_ID` | Tracking code |
| **Property ID** | Google Analytics → Admin → Property Settings | Documentation | Property identification |

**Setup Steps:**

1. Create Google Analytics account at https://analytics.google.com
2. Create new GA4 property
3. Set up data stream for your website
4. Copy Measurement ID (format: G-XXXXXXXXXX)
5. Install Google tag in website `<head>`
6. Configure events and conversions
7. Set up e-commerce tracking
8. Create custom reports and dashboards

**Sports Radar Ltd Configuration:**
- **Measurement ID**: `G-LCQDNRXBQF`
- **E-commerce Tracking**: Enabled
- **Events Tracked**: Page views, add to cart, purchases, form submissions

**Key Metrics to Monitor:**
- Visitor count and unique visitors
- Conversion rate (visitors to customers)
- Average order value
- Cart abandonment rate
- Traffic sources (organic, direct, referral, social)
- Product page views and add-to-cart rates

---

## Product Data

### Product Information Requirements

Each product in your catalog needs comprehensive information for proper display and functionality.

| **Field** | **Required** | **Format** | **Purpose** |
|-----------|-------------|-----------|-------------|
| **Product ID/SKU** | Yes | Alphanumeric, unique | Inventory tracking |
| **Product Name** | Yes | Text, 100 chars max | Display, search |
| **Category** | Yes | Predefined list | Filtering, navigation |
| **Price** | Yes | Decimal (e.g., 299.99) | Pricing |
| **Sale Price** | Optional | Decimal | Promotions |
| **Short Description** | Yes | 150 chars max | Product cards |
| **Full Description** | Yes | Rich text, 500+ words | Product detail page |
| **Features List** | Recommended | Bullet points | Key selling points |
| **Specifications** | Recommended | Key-value pairs | Technical details |
| **Images** | Yes | Multiple URLs | Product gallery |
| **Primary Image** | Yes | URL | Thumbnail, cards |
| **Weight** | Yes | Pounds (decimal) | Shipping calculation |
| **Dimensions (L×W×H)** | Yes | Inches (decimal) | Shipping calculation |
| **In Stock** | Yes | Boolean | Availability |
| **Build to Order** | Optional | Boolean | Custom items |
| **Handling Days** | If BTO | Integer | Lead time |
| **Handling Unit** | If BTO | "Business Days" or "Weeks" | Lead time unit |
| **Free Shipping** | Optional | Boolean | Shipping override |
| **Featured** | Optional | Boolean | Homepage display |
| **SEO Title** | Recommended | 60 chars max | Search engines |
| **SEO Description** | Recommended | 160 chars max | Search results |
| **SEO Keywords** | Recommended | Comma-separated | Search optimization |

### Product Categories

Define your product categories before adding products. Categories should be:
- **Logical**: Group similar products together
- **Mutually Exclusive**: Products fit clearly in one category
- **Customer-Focused**: Use terms customers search for
- **Manageable**: 5-10 main categories ideal

**Sports Radar Ltd Categories:**
1. Radar Guns
2. Displays
3. Software
4. Accessories
5. Complete Kits

### Product Images

| **Specification** | **Requirement** | **Notes** |
|------------------|----------------|-----------|
| **Format** | JPG or PNG | PNG for transparency |
| **Resolution** | Minimum 800×800px | Higher for zoom feature |
| **Aspect Ratio** | Square (1:1) preferred | Consistent across catalog |
| **Background** | White or transparent | Professional appearance |
| **File Size** | Under 500KB each | Optimize for web |
| **Quantity** | 3-5 images per product | Multiple angles |
| **Naming** | Descriptive, consistent | e.g., product-sku-front.jpg |

**Image Types:**
- Main product photo (front view)
- Product in use / lifestyle shot
- Detail shots (controls, display, features)
- Packaging (if relevant)
- Size comparison (if helpful)

---

## Content & Media

### Website Content Requirements

Beyond product data, your website needs various content pages and media assets.

#### Required Pages

| **Page** | **Content Needed** | **Approximate Length** |
|----------|-------------------|----------------------|
| **Home** | Hero text, value propositions, featured products | 300-500 words |
| **About** | Company history, mission, team (optional) | 400-600 words |
| **Contact** | Contact form, address, business hours | Minimal text |
| **Policies** | Shipping, returns, warranty, privacy | 1,500-2,000 words |
| **FAQ** | Common questions and answers | 1,000-1,500 words |

#### Optional Pages

| **Page** | **Content Needed** | **Purpose** |
|----------|-------------------|-------------|
| **Applications** | Use cases, industry solutions | Educate buyers |
| **Testimonials** | Customer reviews, case studies | Build trust |
| **Blog** | Industry news, how-to guides | SEO, authority |
| **Comparison** | Product comparison tool | Help decision-making |

### Content Guidelines

**About Page** should include:
- Company founding story and history
- Mission statement and values
- What makes you different from competitors
- Team information (optional)
- Certifications or awards (if applicable)
- Contact information

**Policies Page** must cover:
- **Shipping Policy**: Processing times, carriers, costs, international shipping
- **Return Policy**: Return window (e.g., 30 days), RMA process, restocking fees
- **Warranty Policy**: Coverage period, what's covered, claim process
- **Privacy Policy**: Data collection, usage, protection (legally required)
- **Terms of Service**: User agreements, liability limitations

**FAQ Page** should address:
- Product selection and compatibility
- Ordering and payment questions
- Shipping and delivery expectations
- Returns and warranty procedures
- Technical support and troubleshooting

**Sports Radar Ltd Example:**
- About page: "Short and sweet" approach - key points only
- No phone/email published - contact form only
- Comprehensive policies covering all customer concerns

### Media Assets

| **Asset Type** | **Quantity** | **Purpose** |
|---------------|-------------|-------------|
| **Product Photos** | 3-5 per product | Product pages, cards |
| **Lifestyle Images** | 5-10 total | Homepage, about page |
| **Logo Variations** | 3-4 versions | Header, footer, emails, social |
| **Icons** | As needed | Features, benefits, navigation |
| **Video** | Optional | Product demos, tutorials |

---

## Hosting & Database

### HostGator Hosting (Deployment Target)

If deploying to HostGator or similar shared hosting, you'll need these details.

| **Information** | **Where to Find** | **Purpose** |
|----------------|------------------|-------------|
| **Database Host** | cPanel → MySQL Databases | Database connection |
| **Database Name** | cPanel → MySQL Databases | Database selection |
| **Database User** | cPanel → MySQL Databases | Database authentication |
| **Database Password** | Set during creation | Database authentication |
| **FTP/SFTP Host** | Hosting welcome email | File uploads |
| **FTP Username** | Hosting welcome email | File transfer |
| **FTP Password** | Hosting welcome email | File transfer |
| **Document Root** | Usually `/public_html/` | File deployment location |
| **PHP Version** | cPanel → MultiPHP Manager | Runtime environment |
| **Storage Quota** | Hosting plan details | File storage limits |

**Sports Radar Ltd HostGator Configuration:**
- **Database**: `fepu64ya_sportsradarltd_db`
- **User**: `fepu64ya_SportsRadar`
- **Password**: `SportsRadar1991!`
- **Host**: `localhost`
- **Storage**: 200GB NVMe SSD

### Database Backup Requirements

| **Backup Type** | **Frequency** | **Retention** | **Method** |
|----------------|--------------|--------------|------------|
| **Automated Daily** | Every 24 hours | 7 days (configurable 3-30) | Cron job |
| **Manual Download** | On-demand | User's discretion | Admin panel |
| **Corruption Detection** | Each backup | N/A | Automated verification |
| **Email Alerts** | On success/failure | N/A | To admin email |

**Backup Features Required:**
- Automated daily backups at specified time (e.g., 2 AM)
- Configurable retention period (3-30 days)
- Backup integrity verification (corruption detection)
- Email notifications to admin@sportsradarltd.com
- Manual backup download from admin panel
- Backup restoration capability
- Backup file naming with timestamps

---

## Admin Access

### Admin Account Setup

The website needs at least one administrator account with full access to all management features.

| **Information** | **Requirement** | **Purpose** |
|----------------|----------------|-------------|
| **Admin Email** | Valid email address | Login, notifications |
| **Admin Password** | Strong, unique password | Security |
| **Admin Name** | Full name | Display in admin panel |
| **2FA Phone** | Optional (if 2FA enabled) | Two-factor authentication |

**Sports Radar Ltd Admin:**
- **Email**: admin@sportsradarltd.com
- **Password**: Admin2024!Sports (change after first login)
- **2FA**: Disabled (user preference)

### Admin Panel Features Checklist

Ensure your admin panel includes these essential features:

**Order Management:**
- [ ] View all orders with search and filtering
- [ ] View individual order details
- [ ] Add/edit tracking numbers
- [ ] Mark orders as shipped
- [ ] Refund orders (if needed)
- [ ] Export orders to CSV
- [ ] View referral source analytics

**Product Management:**
- [ ] Add new products
- [ ] Edit existing products
- [ ] Delete products
- [ ] Upload product images
- [ ] Set featured products
- [ ] Manage product categories
- [ ] Set sale prices
- [ ] Manage inventory (if tracking)

**Customer Management:**
- [ ] View customer list
- [ ] View customer order history
- [ ] Export customer data to CSV
- [ ] View email marketing preferences
- [ ] Manage customer accounts

**Review Management:**
- [ ] View pending reviews
- [ ] Approve/reject reviews
- [ ] Delete inappropriate reviews
- [ ] View approved reviews
- [ ] Respond to reviews (optional)

**Marketing Tools:**
- [ ] Create promo codes
- [ ] Set discount amounts/percentages
- [ ] Set promo code expiration dates
- [ ] View promo code usage
- [ ] Manage abandoned carts
- [ ] Send abandoned cart recovery emails

**SEO Management:**
- [ ] Edit page meta tags
- [ ] Manage hidden keywords per page
- [ ] View analytics integration
- [ ] Edit product SEO fields

**Settings:**
- [ ] Update business information
- [ ] Manage API credentials
- [ ] Configure email settings
- [ ] Set shipping rules
- [ ] Manage categories
- [ ] Change admin password

---

## Implementation Checklist

Use this final checklist to ensure you've gathered all necessary information before starting development.

### Pre-Development Phase

- [ ] Business name, address, and contact information collected
- [ ] Logo files in multiple formats (PNG, SVG) obtained
- [ ] Brand colors (HEX codes) documented
- [ ] Tagline and mission statement written
- [ ] Product catalog compiled with all required fields
- [ ] Product images collected and optimized
- [ ] Content for all pages written (Home, About, Policies, FAQ)
- [ ] Admin email address decided

### Payment & Shipping Setup

- [ ] Square account created
- [ ] Square Application ID obtained
- [ ] Square Access Token generated
- [ ] Veeqo account created
- [ ] Veeqo API key generated
- [ ] UPS Developer account created
- [ ] UPS Client ID and Secret obtained
- [ ] UPS Account Number documented
- [ ] USPS Business account created
- [ ] USPS Consumer Key and Secret obtained
- [ ] Shipping rates and policies defined

### Communications Setup

**Choose ONE email option:**

**Option A: SMTP Email (Recommended - Included with Hosting)**
- [ ] Email account created in cPanel (e.g., noreply@yourdomain.com)
- [ ] SMTP settings obtained (host, port, username, password)
- [ ] SMTP host and port configured in `server/smtp-email.ts`
- [ ] `SMTP_PASSWORD` added to environment variables
- [ ] Test email sent successfully

**Option B: SendGrid (Alternative - Better Deliverability)**
- [ ] SendGrid account created
- [ ] SendGrid API key generated
- [ ] Sender email verified in SendGrid
- [ ] Code updated to use SendGrid API instead of SMTP
- [ ] `SENDGRID_API_KEY` added to environment variables

**Both Options:**
- [ ] Email templates designed (HTML with branding)
- [ ] Admin notification email address confirmed

### Security & Analytics

- [ ] Cloudflare account created
- [ ] Turnstile site created
- [ ] Turnstile Site Key and Secret Key obtained
- [ ] Google Analytics account created
- [ ] GA4 property created
- [ ] GA4 Measurement ID obtained

### Hosting & Deployment

- [ ] Hosting account created (HostGator or similar)
- [ ] Database created with credentials documented
- [ ] FTP/SFTP access credentials obtained
- [ ] Storage quota confirmed adequate
- [ ] Backup strategy planned
- [ ] SSL certificate obtained (usually included with hosting)

### Admin Configuration

- [ ] Admin account email decided
- [ ] Strong admin password created
- [ ] Admin panel features list reviewed
- [ ] User roles defined (if multiple admins)

---

## Quick Reference: Environment Variables

All sensitive credentials should be stored as environment variables. Here's a complete list:

```bash
# Payment Processing
VITE_SQUARE_APPLICATION_ID=sq0idp-xxxxx
SQUARE_ACCESS_TOKEN=xxxxx

# Shipping & Fulfillment
VEEQO_API_KEY=xxxxx
UPS_CLIENT_ID=xxxxx
UPS_CLIENT_SECRET=xxxxx
UPS_ACCOUNT_NUMBER=xxxxx
USPS_CONSUMER_KEY=xxxxx
USPS_CONSUMER_SECRET=xxxxx

# Email Service (choose one)
# Option A: SMTP (HostGator or similar)
SMTP_PASSWORD=your_email_password

# Option B: SendGrid (alternative)
# SENDGRID_API_KEY=xxxxx
# SENDGRID_FROM_EMAIL=noreply@yourdomain.com
# SENDGRID_FROM_NAME=Your Company Name

# Security
VITE_TURNSTILE_SITE_KEY=xxxxx
TURNSTILE_SECRET_KEY=xxxxx

# Analytics
VITE_GA4_MEASUREMENT_ID=G-XXXXXXXXXX

# Database (HostGator)
DATABASE_HOST=localhost
DATABASE_NAME=xxxxx_dbname
DATABASE_USER=xxxxx_username
DATABASE_PASSWORD=xxxxx

# Admin
ADMIN_EMAIL=admin@yourdomain.com
```

**Security Notes:**
- Never commit `.env` files to version control
- Use different credentials for development and production
- Rotate API keys periodically
- Restrict API key permissions to minimum required
- Store production credentials in secure password manager

---

## Timeline Expectations

Based on the Sports Radar Ltd project, here's a realistic timeline for building a similar e-commerce website:

| **Phase** | **Tasks** | **Estimated Time** |
|-----------|-----------|-------------------|
| **Planning** | Gather requirements, credentials, content | 3-5 days |
| **Design** | Create mockups, choose theme, brand integration | 2-3 days |
| **Development** | Build frontend, backend, database | 5-7 days |
| **Integration** | Connect APIs (payment, shipping, email) | 3-4 days |
| **Content** | Add products, write pages, upload images | 2-3 days |
| **Testing** | Test all features, fix bugs | 2-3 days |
| **Deployment** | Deploy to hosting, configure production | 1-2 days |
| **Total** | From start to launch | **18-27 days** |

**Note**: Timeline assumes all credentials and content are ready at project start. Delays in obtaining API access or content can extend the timeline significantly.

---

## Common Pitfalls to Avoid

Based on lessons learned from the Sports Radar Ltd project:

1. **Missing Product Dimensions**: Shipping rate calculations require accurate weight and dimensions for every product. Gather this data upfront.

2. **API Credential Delays**: Some APIs (UPS, USPS) require business verification that can take 3-5 business days. Apply early.

3. **Content Gaps**: Waiting for About page content or product descriptions can stall development. Have all content ready before starting.

4. **Image Quality Issues**: Low-resolution or inconsistent product images look unprofessional. Invest in quality product photography.

5. **Incomplete Policies**: Shipping and return policies must be clear and complete to avoid customer disputes.

6. **Testing with Production Credentials**: Always test payment processing in sandbox mode first to avoid real charges.

7. **Backup System Oversight**: Implement automated backups from day one - don't wait until after launch.

8. **Mobile Responsiveness**: Test on actual mobile devices, not just browser dev tools.

9. **Email Deliverability**: Configure SPF and DKIM records for your domain to avoid emails going to spam.

10. **SEO Neglect**: Add meta tags, structured data, and keywords from the start - harder to retrofit later.

---

## Support Resources

Keep these resources handy during development:

| **Service** | **Documentation** | **Support** |
|------------|------------------|-------------|
| **Square** | https://developer.squareup.com/docs | Developer forum, email support |
| **Veeqo** | https://help.veeqo.com | Help center, live chat |
| **UPS** | https://developer.ups.com | Developer portal, technical support |
| **USPS** | https://www.usps.com/business/web-tools-apis | Business customer gateway |
| **SendGrid** | https://docs.sendgrid.com | Support tickets, community |
| **Cloudflare** | https://developers.cloudflare.com | Community forum, support tickets |
| **Google Analytics** | https://support.google.com/analytics | Help center, community |

---

## Conclusion

This checklist represents the complete set of requirements gathered during the Sports Radar Ltd e-commerce website project. By having all this information ready before starting development, you can significantly reduce delays, avoid back-and-forth requests, and ensure a smoother development process.

**Key Takeaway**: The most time-consuming part of e-commerce development isn't the coding - it's gathering credentials, content, and product data. Invest time upfront in preparation, and the development phase will proceed much faster.

For questions or clarifications about any item in this checklist, refer to the specific service's documentation or contact their support team.

---

**Document Version**: 1.0  
**Last Updated**: December 1, 2024  
**Project Reference**: Sports Radar Ltd (sportsradarltd.com)
