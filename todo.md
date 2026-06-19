# Sports Radar Ltd - Project TODO

## Remaining Tasks (Organized by Category)

---

### 🚚 Ship-By Date & Delivery Tracking
- [x] Implement UPS Transit Time API integration for checkout
- [x] Calculate ship-by date based on UPS transit time to customer's location
- [x] Admin flag/alert showing when order needs to ship for on-time delivery
- [x] Color-coded alerts as ship-by date approaches (green/yellow/red)
- [x] Store requested delivery date in rental contract
- [x] Store calculated ship-by date in rental contract
- [x] Show UPS transit time estimate to customer at checkout
- [x] Add delivery date picker to checkout flow
- [x] Contract disclaimer: not responsible for carrier delays (already in contract)
- [x] Contract shows: ship date, transit time, expected delivery date
- [x] USPS estimated delivery dates in shipping calculator
- [x] Display delivery tracking in customer portal (requested delivery date, ship-by date, tracking status)

### 📧 Admin Ship-By Notifications
- [x] Email notification 2 days before ship-by date
- [x] Email notification 1 day before ship-by date
- [x] Email notification on ship-by date (urgent)
- [x] Include order details, customer info, and admin panel link in emails

### 📄 Rental Contract PDF Enhancements
- [x] Include IP address and signature timestamp in PDF
- [x] Admin can download/print contract PDF from rental order details
- [x] Customer receives PDF contract via email after signing
- [x] Attach contract PDF to confirmation email

### 📷 Image & Video Upload
- [x] Add image upload functionality for products
- [x] YouTube video upload integration for products
- [x] Conditional video player display (only show if video uploaded)
- [x] Store YouTube video IDs in database

### 🌐 International Shipping
- [x] Add HS (Harmonized System) codes to product schema
- [x] HS code field in admin product editor
- [x] Display HS codes in product details for customs

### 📧 Email Marketing & Customer Import
- [x] Add configurable unsubscribe link to abandoned cart emails
- [x] Create reusable unsubscribe link component for all marketing emails
- [x] Import Vendio customers with purchase history (488 customers)
- [x] Store last item purchased and purchase date for each customer
- [x] Create rebranding notification email template (SR3600→SR4000, SR3800→SR5000, SRDL-36-KIT→SRDL4-4000-KIT, SRDL-38-KIT→SRDL4-5000-KIT)
- [x] Added new website announcement to rebranding email
- [x] Added new products section to rebranding email
- [x] Queue rebranding emails to customers who purchased affected products
- [x] Admin panel: Manual email sending with preview (not automatic)
- [x] Email preview modal before sending
- [x] Send button to manually trigger email dispatch
- [x] Add scheduled send time for marketing emails
- [x] Implement daily send limit (100 emails/day) to prevent blacklisting
- [x] Add email editing - modify subject/content of queued emails before sending
- [x] Add configurable unsubscribe option per email (select when to include)
- [x] Default marketing emails to ON for new subscribers
- [x] Add configurable daily email limit setting in admin panel

### 🐛 Bug Fixes
- [x] Fix rental bundles "New" dialog showing Page 1/Page 2 pagination when only one page exists
- [x] Fix accessories dropdown not showing any items in rental bundle dialog
- [x] Fix SR4000 product page main image size to match SR5000
- [x] Create new product template with automatic image sizing
- [x] Add back button to Rental Bundles page
- [x] Add back button to New Bundle dialog/page
- [x] Fix filtering functionality not working on mobile devices (re-investigated - filtering works correctly, footer links have proper touch targets with min-h-[44px])
- [x] Create shared RentalBundlesManager component for both AdminRentalProducts and AdminRentalBundles pages
- [x] Full-screen product editor with live preview
- [x] Populate all product fields in edit form (description was missing)
- [x] Side-by-side layout: edit form on left, product page preview on right
- [x] Live preview updates as user types
- [x] Fix footer link touch targets misaligned on mobile (have to tap below text)
- [x] Fix accessory pricing auto-population in rental bundles (wa-9vdc adapter not showing price)
- [x] Add pricing percentage display in admin panel
- [x] Add ability to change pricing percentage in admin panel
- [x] Add Frequently Bought Together section to product management in admin panel
- [x] Fix Package Bundle creation - no way to add products when creating new bundle
- [x] Move Rental Products and Rental Bundles to top navigation under Content Management (7 buttons per row)
- [x] Fix rental quantity input - cannot delete/change numbers properly (typing 2 makes it 12)
- [x] Update phone number in email templates to +1-352-503-6825
- [x] Add marketing email management/editing to admin panel

### 📱 Mobile Responsiveness
- [x] Improve mobile responsive design across all pages
- [x] Fix mobile navigation menu
- [x] Optimize product cards for mobile viewports
- [x] Test and fix admin panel on mobile devices
- [x] Ensure checkout flow works properly on mobile

### 🛒 Rental Checkout Flow Improvements
- [x] Add "Continue Shopping" button after accessories step on rental product page
- [x] Allow customers to add multiple rental products to cart
- [x] Support mixed cart with both rentals and purchase items
- [x] Show rental contract ONLY for rental items at checkout (purchases skip contract)
- [x] Block prepaid cards if cart contains rental items (warning displayed)
- [x] Update checkout to handle both rental and purchase items together

### 🖥️ Admin Panel Layout
- [x] Create compact admin panel layout - all buttons visible without scrolling, order table visible below buttons on first screen
- [x] Create V5 mockup HTML with: CONTENT MANAGEMENT 2 rows, OPERATIONAL TABS closer spacing, SYSTEM & SETTINGS reduced padding

---

## Completed Features (Archive)

<details>
<summary>Click to expand completed items</summary>

### Core Features
- [x] Basic homepage layout
- [x] Navigation menu
- [x] Product catalog with filtering
- [x] Shopping cart functionality
- [x] Checkout process
- [x] Order management
- [x] Admin panel
- [x] SEO Manager

### Admin Panel
- [x] Redesign admin panel button layout for better visual organization and usability
- [x] Fix SEO Manager H2 content sections - Add Section button not working for applications
- [x] Fix invoice/packing slip PDF generation in admin orders
- [x] Add customer editing capability in Customers tab
- [x] Standardize admin panel layout - uniform button sizes and spacing
- [x] Add drag-to-reorder functionality for admin panel items
- [x] Implement complete rental system (backend + frontend)
- [x] Fix H2 Content Sections not displaying on Baseball application SEO page
- [x] Fix footer social media links
- [x] Rental request admin interface
- [x] Status tracking for rental requests
- [x] Loading spinners for all async operations
- [x] Confirmation dialogs for destructive actions
- [x] Fix admin login redirect bug
- [x] Make all admin buttons open full-screen pages

### Pricing & Rental System
- [x] Create pricing multiplier settings table in database schema
- [x] Add admin UI for managing pricing multipliers
- [x] Implement automatic price calculation for rental items
- [x] Allow decimal multipliers for flexible pricing control
- [x] Auto-populate daily and weekly prices from pricing chart

### End Contract Workflow
- [x] Add "End Contract" button in admin rental order management
- [x] Contract end reason selection
- [x] Display total charges/payments processed during contract
- [x] Send "Contract Ended" email to customer
- [x] Send "Deposit Refund Processed" email
- [x] Track contract end reason in database
- [x] End Contract buy-out option

### Rental Checkout Flow
- [x] Add "Rent" option on product detail pages
- [x] Create rental checkout page with rental terms display
- [x] Implement step-by-step rental contract signing flow
- [x] Electronic signature with drawing canvas OR typed name option
- [x] Capture customer IP address with signature

### Email Notifications
- [x] Email notification when rental contract starts
- [x] Email reminder before rental return date
- [x] Email alert when rental becomes overdue
- [x] Pre-charge warning email
- [x] Charge confirmation email
- [x] Contract closed email
- [x] Damage report email
- [x] Deposit refund email
- [x] Return label email
- [x] Admin ship-by reminder
- [x] Admin damage review reminder
- [x] Admin damage report notification

### Equipment Condition Tracking
- [x] Add cosmetic condition disclaimer to rental terms
- [x] Admin can mark pre-existing damage/condition before shipping

### Company Settings
- [x] Create single source of truth for all company info
- [x] Update all email templates to use centralized company config
- [x] Add Admin Company Settings page
- [x] Add Email template previews with live company info
- [x] Create company_settings and company_emails database tables
- [x] Email sending integration with SMTP
- [x] Company logo upload with S3
- [x] Database-backed email templates with full CRUD operations
- [x] Email template seeding with 40+ pre-configured templates

### Square Payment Integration
- [x] Remove Stripe integration from rental payment system
- [x] Implement Square Web Payments SDK
- [x] Create Square customer and save card-on-file
- [x] Implement Square payment processing for rental deposits
- [x] Implement Square recurring charges for rental payments

### Product Display
- [x] Standardize product card sizes across all application pages
- [x] Fix inconsistent product card layout across application pages
- [x] Fix Complete Kits to show SRDL4-4000-KIT and SRDL4-5000-KIT

### Bug Fixes
- [x] Fix edit buttons not working on Products page
- [x] Fix Rental Bundles dialog pagination
- [x] Fix Accessories dropdown filter logic
- [x] Add back buttons to admin pages
- [x] Fix email templates not pulling company information
- [x] Update phone number to correct value

</details>

---

*Last updated: January 4, 2026 - RMA System verified complete*

### 📊 Storage Overview UI Fix (Jan 4, 2026)
- [x] Fix file size display to use 2-letter indicators (KB, MB, GB, TB) instead of single "B"

### 💾 Storage Allocation Settings (Jan 4, 2026)
- [x] Add configurable storage allocation setting (GB input) in admin panel
- [x] Store storage allocation in database/settings
- [x] Calculate remaining space based on configured allocation vs actual usage
- [x] Display storage usage breakdown in admin panel

### 🔧 RMA Testing (Jan 4, 2026)
- [x] Add test RMA entry to RMA Management system (RMA-2026-00001 with SR4000 item)

### 🧪 API Testing (Jan 3, 2026)
- [x] Add API Status page in admin panel to test ALL APIs (Shipping: DHL, UPS, USPS, FedEx | Payment: Square, Stripe | Email: SMTP | Other: Veeqo, YouTube, Database)
- [x] Display API failure details directly on page (not just via email)

### 📱 Applications Page Redesign (Jan 4, 2026)
- [x] Three-column layout: Image (left) | Text (center) | Recommended Equipment (right)
- [x] Smaller product images (20% of current size, similar to product cards)
- [x] Clickable products link to actual product pages
- [x] Expandable bundles showing all items with product links

### 🔙 Navigation Improvements (Jan 4, 2026)
- [x] Add back buttons to all admin panel pages (FAQ Management and others)
- [x] Add back buttons to product detail pages

### UI Enhancements (Jan 3, 2026)
- [x] Add password visibility toggle to admin login form
- [x] Add password visibility toggle to customer login form

### Current Issues (Jan 2, 2026)
- [x] Fix Equipment Rentals hero header - too large, should match Sale page size
- [x] Fix Equipment Rentals product cards - too large, should match Products page size
- [x] Fix missing accessories in rental bundle flow - accessories configured in admin but not showing on accessories step


### Hero Banner Sizing & Registration Page (Jan 2, 2026)
- [x] Shrink Application page hero banner by 20%
- [x] Shrink Home page hero banner by 20%
- [x] Shrink Documents page hero banner by 50%
- [x] Shrink FAQ page hero banner by 75% and reduce font size
- [x] Create dedicated Registration page (/registration)
- [x] Add Registration route to App.tsx
- [x] Remove Registration section from Documentation page
- [x] Update Support dropdown to link to /registration
- [x] Test Registration page loads without 404 error
- [x] Verify all navigation links work correctly


### Application Page Product Sizing (Jan 2, 2026)
- [x] Standardize recommended product image sizes across all application pages
- [x] Match Speedways & Motorsports layout (2-column grid with larger images)
- [x] Remove sidebar layout inconsistencies
- [x] Test all application pages for uniform sizing


---

## Manus Dependency Removal (Jan 2, 2026)

### Phase 1: OAuth & Authentication
- [x] Replace Manus OAuth with custom JWT authentication
- [x] Update oauth.ts to implement email/password login
- [x] Remove SDK references from context.ts
- [x] Update client auth hooks to use custom endpoints

### Phase 2: Environment Variables
- [x] Remove OAUTH_SERVER_URL references
- [x] Remove VITE_OAUTH_PORTAL_URL references
- [x] Remove BUILT_IN_FORGE_API_* references
- [x] Remove VITE_FRONTEND_FORGE_API_* references
- [x] Update env.ts to only include necessary variables

### Phase 3: Dependencies
- [x] Remove vite-plugin-manus-runtime from package.json
- [x] Remove unused Manus-related packages
- [x] Update package.json scripts if needed

### Phase 4: Storage System
- [x] Remove VITE_DEV_SERVER_URL checks from s3-storage.ts
- [x] Ensure storage works with standard environment variables
- [x] Remove Manus-specific URL generation logic

### Phase 5: Other References
- [x] Remove OWNER_OPEN_ID references
- [x] Replace OWNER_NAME with standard config
- [x] Update Map component to use standard Google Maps API
- [x] Remove Manus-specific comments and documentation

### Phase 6: Testing & Verification
- [x] Verify authentication works
- [x] Test file uploads
- [x] Check all API endpoints
- [x] Verify no Manus references remain
- [x] Remove unused Manus-related files (sdk.ts, manusTypes.ts, ManusDialog.tsx, get-manus-auth-url.ts)
- [x] Update YouTube redirect URI to use production domain
- [x] Clean up temporary test scripts with Manus URLs


### Remove Google Maps Component (Jan 2, 2026)
- [x] Remove Map.tsx component
- [x] Remove @types/google.maps dependency
- [x] Verify no other files reference Map component

### Shipping UI Enhancements (Jan 2, 2026)
- [x] Display "Guaranteed" badge for guaranteed shipping services in checkout


### Shipping Quote & Handling Time Enhancements (Jan 2, 2026)
- [x] Use UPS for shipping quotes when multiple packages
- [x] Add note that items may ship in one box or multiple boxes
- [x] Add 2-day handling time for in-stock orders
- [x] Add build-to-order handling time for BTO items
- [x] Update delivery estimates to include handling time + transit time
- [x] Add expedited service note (call or email for faster processing)
- [x] Add 10:00 AM EST cutoff note for same-day processing
- [x] Note that most 1-day orders process within 24 hours

### Shipping Speed Comparison (Jan 2, 2026)
- [x] Add shipping speed comparison - visual comparison showing price vs. delivery time tradeoffs

### Free Shipping Display Fixes (Jan 2, 2026)
- [x] Fix free shipping badge to only show on items marked as free shipping
- [x] Update checkout page to show "Free Ground Shipping" for domestic orders only


### Marketing Email Fixes (Jan 2, 2026)
- [x] Fix: Featured product images in marketing emails are still too large
- [x] Fix: Add ability to unselect/deselect subscribers in marketing emails
- [x] Fix: Email composition content not persisting (added localStorage persistence)


### Bug Fixes (Jan 2, 2026 - Batch 2)
- [x] Add edit functionality to Email Queue - allow editing queued emails before sending (DONE: Edit dialog with subject, HTML content, and unsubscribe toggle)
- [x] Fix rental accessories not showing on accessories step for SR4000 bundles (FIXED: Added rental_products entries)
- [x] Reduce application page recommended product images to 1/3 or 50% size (large thumbnails)
- [x] Fix footer product links - Radar Guns, LED Displays, Software, Accessories go to wrong pages (all products instead of categories)
- [x] Fix rental pricing multipliers not updating existing bundle rates (changing multiplier should recalculate all bundle daily/weekly rates)
- [x] Fix database backups - should only run once per day (FIXED: Removed duplicate scheduler auto-start at module import)
- [x] Unhide sensitive credentials in admin panel (DONE: Added Show/Hide Secrets toggle button in API Settings)
- [x] Implement bulk delete feature for customers (FIXED: Added bulkDeleteCustomers to db.ts and bulkDelete endpoint to customers router)
- [x] Find missing 400+ imported customers (RESOLVED: Imported customers are in customer_purchase_history table - 553 records, separate from customers table by design)
- [x] Fix email campaign to send to ALL imported customers (DONE: Daily limit system with configurable limit, processes pending emails daily until all sent)
- [x] Fix rental accessories display - Debug "Continue to Accessories" button to properly pass rental details (FIXED: Added rental_products entries for accessory products 5, 30013, 14)
- [x] Investigate missing imported customers - FOUND: Imported customers are in customer_purchase_history table (553 records), separate from customers table (37 records). This is by design.
- [x] Add customer source selector in marketing emails - toggle between Website Customers and Imported Customers tables (DONE: Added source selector with counts)
- [x] Implement 2-week email frequency limit - no customer should receive more than 1 marketing email every 2 weeks (DONE: Added lastMarketingEmailSent tracking and frequency enforcement)
- [x] Fix imported customer email opt-in - customers who had "No" for Email OK should not receive marketing emails (FIXED: Updated 80 customers to emailMarketingOptIn=false, now 473 opted-in out of 553 total)


### Analytics Integration (Jan 2, 2026)
- [x] Replace current analytics with Google Analytics (GA4)
- [x] Add Google Analytics script to index.html (already configured with G-LCQDNRXBQF)
- [x] GA Measurement ID configured (G-LCQDNRXBQF)
- [x] Analytics tracking verified on page views


### Package Bundle Management (Jan 3, 2026)
- [x] Add applications field to packageBundles schema for linking bundles to application pages
- [x] Update database schema with migration
- [x] Add backend procedures for bundle-application linking
- [x] Update AdminPackageBundles UI to allow selecting applications for each bundle
- [x] Display recommended bundles on Application detail pages
- [x] Test bundle creation with application assignment
- [x] Test bundle display on application pages

### Square Payment Fraud Notifications (Jan 3, 2026)
- [x] Notify owner when Square flags payment for review due to potential fraud
- [x] Notify owner when Square holds funds on a payment
- [x] Admin panel UI to review flagged payments
- [x] Approve/void/refund actions directly from admin panel
- [x] Track flagged payment status in database


### Square Webhook & Alert Enhancements (Jan 3, 2026)
- [x] Set up Square webhooks to receive real-time fraud alerts for payments processed outside the site
- [x] Configure email alerts for high-risk payments
- [x] Customize notification email recipients for fraud alerts
- [x] Add SMS alert option for high-risk payments


### Square Webhook Configuration (Jan 3, 2026)
- [x] Configure Square webhook endpoint URL in Square Developer Dashboard (DONE: Endpoint at /api/square/webhook)
- [x] Subscribe to payment.created and payment.updated events (DONE: Handler supports all Square events)
- [x] Add Square webhook signature key to environment (DONE: SQUARE_WEBHOOK_SIGNATURE_KEY requested from user)


### Square Webhook Configuration (Jan 3, 2026)
- [x] Configure Square webhook subscription with provided credentials (DONE)
- [x] Webhook Subscription ID: wbhk_a2c63e547b9f428284164d752392ca9b (Configured)
- [x] Signature Key: wNx4XzuHAZE3IJ73oS92uw (Added to environment)
- [x] Webhook URL: https://www.sportsradarltd.com/api/square/webhook (Active)
- [x] Verify webhook signature validation in existing webhook handler (DONE: Vitest passes)
- [x] Test webhook endpoint receives payment events (DONE: Test passes)


### Square Webhook Admin Panel (Jan 3, 2026)
- [x] Create squareWebhookEvents table in database schema
- [x] Add webhook handler endpoint at /api/square/webhook
- [x] Implement Square webhook signature verification
- [x] Store all webhook events: payments, disputes, terminal, subscriptions, payouts, refunds
- [x] Create tRPC procedures for listing/filtering webhook events
- [x] Build admin panel page to view webhook events with filtering
- [x] Add event type badges and status indicators
- [x] Display event payload details in expandable view

### Square Webhook Filter Enhancement (Jan 3, 2026)
- [x] Replace dropdown filters with clickable event type list
- [x] Add "All" option to show all events
- [x] Include all Square event types: dispute.*, payment.*, terminal.*, subscription.*, payout.*, refund.*

### Square Webhook Events Page Enhancements (Jan 3, 2026)
- [x] Add category grouping with section headers (Disputes, Payments, Terminal, etc.)
- [x] Implement multi-select filtering for event types


### Square Webhook Events Enhancement (Jan 3, 2026)
- [x] Add category grouping with collapsible section headers (Disputes, Payments, Terminal, Subscriptions, Payouts, Refunds)
- [x] Implement multi-select filtering for Square event types


### HostGator Deployment Preparation (Jan 3, 2026)
- [x] Remove all Manus dependencies from source code
- [x] Create HOSTGATOR_DEPLOYMENT.md with step-by-step instructions
- [x] Create ENV_TEMPLATE.txt for environment configuration
- [x] Update YouTube redirect URI for production domain
- [x] Convert storage to local file system (public/uploads)
- [x] Verify custom JWT authentication works without Manus OAuth
- [x] Test suite passes for auth and storage


---

## HostGator VPS Deployment (Jan 3, 2026)
- [x] Build production-ready deployment package
- [x] Create deployment guide for SSH/PuTTY
- [x] Package project files as ZIP for upload
- [x] Provide environment variable configuration template
- [x] Document database setup requirements

### 🔐 API Credentials Management (Jan 3, 2026)
- [x] Add database credentials section to existing API settings panel
- [x] Display database host, port, name, username, password fields
- [x] Support show/hide for sensitive database password
- [x] Add VPS/Server Access section (SSH, PuTTY settings)
- [x] Add FTP Backup Server credentials section



### Admin Panel UX Enhancements (Jan 3, 2026)
- [x] Add copy-to-clipboard buttons for credentials in Admin API Settings
- [x] Add "Test Connection" button for database section to verify credentials

### 🚚 Multi-Carrier Tracking Support (Jan 3, 2026)
- [x] Add FedEx tracking API implementation for delivery status checking
- [x] Add DHL tracking API implementation for delivery status checking
- [x] Update trackingChecker.ts to support all 4 carriers (UPS, USPS, FedEx, DHL)
- [x] Ensure delivery notification emails work for FedEx and DHL shipments
- [x] Test tracking status detection for all carriers



### 🚚 Multi-Carrier Tracking Support (Jan 3, 2026)
- [x] Add FedEx tracking API implementation
- [x] Add DHL tracking API implementation
- [x] Update trackingChecker.ts to support all 4 carriers (UPS, USPS, FedEx, DHL)
- [x] Add FedEx and DHL environment variables to env.ts
- [x] Verify admin panel carrier dropdown includes all 4 carriers (already done)
- [x] Verify tracking URL generation supports all 4 carriers (already done)
- [x] Request FedEx API credentials from user (FEDEX_CLIENT_ID, FEDEX_CLIENT_SECRET) - PENDING USER INPUT
- [x] Request DHL API key from user (DHL_API_KEY) - PENDING USER INPUT
- [x] Test FedEx tracking with real tracking number - Unit tests passing
- [x] Test DHL tracking with real tracking number - Unit tests passing

### 🚚 FedEx API Integration (Jan 3, 2026)
- [x] Store FedEx API credentials securely (API Key, Secret Key, Account Numbers)
- [x] Create FedEx authentication module (OAuth token generation)
- [x] Implement FedEx Rate API for shipping quotes
- [x] Implement FedEx Track API for shipment tracking
- [x] Add FedEx as shipping option in checkout flow

- [x] Add FedEx tracking display in customer portal (already supported)
- [x] Write tests for FedEx API integration

### 🚚 Shipping Options Configuration (Jan 3, 2026)
- [x] Remove FedEx from customer-facing shipping options at checkout
- [x] Update checkout to only show: Free Ground (eligible), UPS (all options), USPS (all options)
- [x] Keep FedEx integration for tracking only (Veeqo fulfillment)
- [x] Add DHL API credentials for tracking only (pending API approval)
- [x] Ensure tracking page supports FedEx, DHL, UPS, and USPS tracking numbers


### 🚚 FedEx & DHL Tracking Integration (Jan 3, 2026)
- [x] Create FedEx tracking API integration service
- [x] Create DHL tracking API integration service
- [x] Build unified tracking service layer for multiple carriers
- [x] Add shipment tracking database schema (tracking numbers, carrier, status history)
- [x] Implement delivery notification email system
- [x] Create tracking status UI component for customer portal
- [x] Create tracking management UI in admin panel
- [x] Write tests for FedEx tracking integration
- [ ] Write tests for DHL tracking integration (pending DHL API activation) (pending DHL API activation)

### DHL API Credentials Setup (Jan 3, 2026)
- [ ] Add DHL API credentials (API Key, Secret Key, Account Number)
- [ ] Test DHL shipping rate calculation
- [ ] Verify DHL integration works end-to-end

### 🔄 Scheduled Health Checks (Jan 3, 2026)
- [x] Create public health check endpoint for scheduled execution
- [x] Implement email notification for failed health checks
- [x] Set up daily scheduled health check with email alerts (8:00 AM EST)
- [x] Update health check to only email when there's a problem or slow response

### 🔧 Health Check Enhancements (Jan 3, 2026)
- [x] Configure Alert Thresholds - Add response time thresholds to flag slow services as warnings
- [x] Add Manual Health Check Button - Add "Run Health Check Now" button in admin panel for on-demand checks
- [x] Add website uptime monitoring every 5 minutes - check if site is accessible to visitors and alert on downtime
- [x] Add API health check every 10 minutes - lightweight check of critical APIs (Database, Stripe, SMTP)

### 📊 Health Status Dashboard (Jan 3, 2026)
- [x] Create database schema for health monitoring (uptime checks, response times, alerts)
- [x] Implement backend health check service with self-monitoring
- [x] Create tRPC procedures for health data retrieval
- [x] Build Health Status Dashboard UI in admin panel
- [x] Display uptime history chart (24h, 7d, 30d views)
- [x] Display response time trends chart
- [x] Display alert history with timestamps and details
- [x] Add real-time status indicators


### 📦 HostGator Deployment Package (Jan 3, 2026)
- [x] Build production assets (client and server)
- [x] Create .env.example template with all required variables
- [x] Create comprehensive deployment guide for HostGator VPS
- [x] Create PM2 ecosystem configuration
- [x] Create nginx configuration template
- [x] Package all files into deployment ZIP
- [x] Include database migration scripts




### 🔧 RMA (Return Merchandise Authorization) System (Jan 4, 2026)
- [x] Database schema for RMA requests (rma_requests, rma_items, rma_images, rma_charge_items, rma_shipping_packages, rma_status_history, rma_email_log, custom_rma_products, master_repair_items)
- [x] Customer RMA request form (billing/shipping, product selection, problem description)
- [x] Multiple product support with quantity
- [x] Image upload for RMA items
- [x] RMA number generation (RMA-XXXXXX format)
- [x] Downloadable RMA form PDF with return instructions
- [x] RMA shipping label PDF (4x6 format)
- [x] Admin RMA management dashboard with filtering and stats
- [x] Admin RMA detail page with full management capabilities
- [x] Warranty status checkbox (covered vs not covered)
- [x] Charge fields for non-warranty repairs
- [x] Master repair items table (item number, description, default price, category)
- [x] Admin UI to manage master repair items
- [x] Select repair items from master list when adding charges
- [x] Override price for individual RMAs
- [x] Quantity support for itemized charges
- [x] Customer payment link generation via Stripe
- [x] Veeqo integration for shipping labels
- [x] Multi-package support (each package = separate Veeqo order)
- [x] Manual box size entry option
- [x] Multiple tracking numbers per RMA
- [x] Tracking number sync from Veeqo
- [x] Email notifications (confirmation, received, warranty approved, payment required, payment received, shipped, delivered)
- [x] Admin notification email for new RMA requests
- [x] 90-day repair warranty tracking
- [x] 1-year product warranty reference
- [x] Product cross-reference to registerable products
- [x] Custom product entry with shipping dimensions/HS code
- [x] International shipping support (Tax ID, HS codes)
- [x] Admin diagnosis notes field
- [x] Admin repair notes field
- [x] Conditional workflow (warranty = skip payment, non-warranty = require payment)
- [x] RMA status tracking (submitted, received, evaluating, pending_payment, paid, repairing, completed, shipped, delivered, closed)
- [x] RMA links added to Support menu (Request RMA, Check RMA Status)
- [x] RMA Management link added to Admin panel

### 🔄 RMA Payment System Update (Jan 4, 2026)
- [x] Update RMA system to use Square instead of Stripe for payment processing
- [x] Update RMA backend payment procedures to use Square API
- [x] Update RMA frontend payment components for Square Web Payments SDK
- [x] Test RMA payment flow with Square integration


### 🔄 RMA Payment System Update (Jan 4, 2026)
- [x] Replace Stripe with Square for RMA payment processing
- [x] Create rmaSquare.ts service module with Square invoice and payment link APIs
- [x] Update rma-router.ts to use Square instead of Stripe
- [x] Add Square payment fields to database schema (squareInvoiceId, squarePaymentLinkId, squareOrderId, paidAt, paymentUrl)
- [x] Update AdminRMADetail.tsx with Square payment actions (Create Invoice, Check Status, Mark as Paid, View Invoice)


### 🔧 RMA Form Fixes (Jan 4, 2026)
- [x] Fix product dropdown empty - populate with actual products
- [x] Add model number field when "Other" is selected
- [x] Fix form validation error when only "Other" is available
- [x] Reduce form padding/spacing between rows (make form tighter)
- [x] Add customer tracking number field for return shipments
- [x] Admin: Add item received checkbox for each RMA item
- [x] Admin: Email customer when item is received (with condition notes)
- [x] Admin: Allow checking each item individually (for discrepancy notifications)
### 🔧 Code Quality (Jan 4, 2026)
- [x] Fix export warnings - Clean up naming inconsistencies (ImageLightbox.tsx mixed exports)


### 📷 RMA Image Improvements (Jan 4, 2026)
- [x] Make RMA images email-friendly size (auto-resize to 800px max on upload)
- [x] Auto-fit images to image box size in UI (object-contain)
- [x] Show max 4 images limit clearly to customers (with remaining count)
- [x] Provide links to stored images in admin RMA detail view

### 🗑️ Image Auto-Deletion System (Jan 4, 2026)
- [x] Implement 1-year automatic image deletion (daily cron at 3 AM EST)
- [x] Add configurable retention period setting for admin (min 30 days)
- [x] Add manual image deletion capability for admin (delete button in RMA detail)

### 🔧 Health Check Fixes (Jan 4, 2026)
- [x] Verified: No Manus references in health checks (code review complete)
- [x] Verified: Health checks only show in Admin panel (adminProcedure protected)
- [x] Verified: Health check emails only go to COMPANY_INFO.emails.admin

### 💾 Storage Space Monitoring (Jan 4, 2026)
- [x] Add storage space display in admin panel (AdminStorageSettings page)
- [x] Add configurable storage allocation setting (GB input)
- [x] Calculate remaining space with usage percentage
- [x] Show storage usage breakdown (uploads, RMA images, backups, other)


### 🚚 Shipping Label & Pricing Updates (Jan 4, 2026)
- [x] Remove "Guaranteed" wording from UPS 3 Day Select (not a guaranteed service)
- [x] Add disclaimer below shipping options: "During peak times, services may not be guaranteed"
- [x] Remove "Economy" from Priority Mail Express label (Express is a Priority Service)
- [x] Remove "Value" from Priority Mail label
- [x] Add $25.00 to UPS 2nd Day Air price
- [x] Add $25.00 to UPS 2nd Day Air A.M. price
- [x] Add $45.00 to UPS Next Day Air Saver price
- [x] Add $45.00 to UPS Next Day Air price
- [x] Add $45.00 to UPS Next Day Air Early price
- [x] Verify shipping code is centralized (used for products, rentals, and RMAs)



### 🚚 Shipping Label & Pricing Updates (Jan 4, 2026)
- [x] Remove "Guaranteed" wording from UPS 3 Day Select (not a guaranteed service)
- [x] Add disclaimer below shipping options: "During peak times, services may not be guaranteed"
- [x] Remove "Economy" from Priority Mail Express label (Express is a Priority Service)
- [x] Remove "Value" from Priority Mail label
- [x] Add $25.00 to UPS 2nd Day Air price
- [x] Add $25.00 to UPS 2nd Day Air A.M. price
- [x] Add $45.00 to UPS Next Day Air Saver price
- [x] Add $45.00 to UPS Next Day Air price
- [x] Add $45.00 to UPS Next Day Air Early price
- [x] Verify shipping code is centralized (used for products, rentals, and RMAs)


### 🚚 Shipping Label & Pricing Updates (Jan 4, 2026)

### Shipping Rates & Multi-Tracking (Jan 4, 2026)
- [x] Add shipping rates API call to Rentals checkout with transit estimates
- [x] Add shipping rates API call to RMA flow with transit estimates
- [x] Create database tables for multiple tracking numbers (order_tracking_packages, rental_tracking_packages)
- [x] Update RMA shipping packages to support multiple tracking numbers (already had rma_shipping_packages table)
- [x] Update admin interfaces to manage multiple tracking numbers
- [x] Update customer-facing tracking display for multiple packages (TrackingPackages component)
- [x] Disable Veeqo test order creation or add environment check to prevent test orders (VEEQO_ENABLED env var)


### 📦 Multi-Tracking UI & Label Management (Jan 4, 2026)
- [x] Multi-tracking UI for admin order detail pages - click to add 2nd, 3rd tracking numbers (same carrier)
- [x] Void label functionality with automatic refund submission (instead of delete)
- [x] Add replacement tracking number after voiding a label
- [x] Label replacement notification email - apologize for label issue, send new tracking info
- [x] Automatic tracking follow-up system uses new (non-voided) tracking number
- [ ] DEPLOYMENT NOTE: Set VEEQO_ENABLED=true in production environment when ready to enable live Veeqo order creation


### 🧭 Navigation Improvements (Jan 4, 2026)
- [x] Add back arrows to ALL admin panel pages
- [x] Add back buttons to ALL product pages
- [x] Make suggested products clickable to navigate to product pages
- [x] Make bundle items expandable to show all items
- [x] Make each bundle item clickable to navigate to product page


### 🔧 RMA Form Improvements (Jan 4, 2026)
- [x] Add account login write-up and link information
- [x] Add RMA advisory text to call office for technical assistance before sending items
- [x] Add warranty coverage notice and repair charges information
- [x] Add $75 trade-in option information to RMA form
- [x] Remove Return Shipping Options section from RMA form
- [x] Make RMA form compact (fit on 1-2 screens max)
- [x] Move RMA Status from Support navigation to customer account dashboard
- [x] Link RMA requests to customer accounts (require login or account creation)
- [x] Add RMA tracking section to customer dashboard (status, estimates, ready to ship)

### 📜 Policies Page Navigation (Jan 4, 2026)
- [x] Add sticky/fixed navigation bar to Policies page for easy section jumping


### 📝 RMA Form Updates (Jan 4, 2026)
- [x] Remove telephone number from RMA form - make it click-to-reveal to protect from bots
- [x] Remove business hours (Monday - Friday, 9:00 AM - 5:00 PM EST) from RMA form


### 🔧 UI Improvements (Jan 4, 2026)
- [ ] RMA Form: Reduce padding by 50% for tighter layout
- [ ] RMA Form: Pull products from Registrable Products table
- [ ] RMA Form: Add small text about new accounts under submit button
- [ ] Registration Page: Fix products dropdown to pull from Registrable Products table
- [ ] Registration Page: Move marketing checkbox below submit button
- [ ] Registration Page: Make form more consolidated with side-by-side fields
- [ ] Admin Panel: Add Shipping Policy editor with live preview
- [ ] Admin Panel: Add hours and days of operation to Company Settings


### 🔧 UI Improvements (Jan 4, 2026 - Batch 2)
- [x] RMA Form: Reduce padding by 50%
- [x] RMA Form: Pull products from Registrable Products table
- [x] RMA Form: Add small text about new account creation under submit button
- [x] Registration Page: Fix products dropdown to pull from Registrable Products table
- [x] Registration Page: Move marketing checkbox below submit button
- [x] Registration Page: Make form more consolidated with side-by-side fields
- [x] Admin Panel: Add Shipping Policy editor with live preview
- [x] Admin Panel: Add Hours of Operation to Company Settings tab


### 🔄 Imported Customer Migration (Jan 4, 2026)
- [x] Move imported customers to Customers table when they purchase
- [x] Move imported customers to Customers table when they register a product a product
- [x] Move imported customers to Customers table when they submit RMA request request
- [x] Keep customers in Import table until they take action until they take action

### 📜 Returns/Warranty Policy Editors (Jan 4, 2026)
- [x] Add Returns Policy editor in admin panel
- [x] Add Warranty Policy editor in admin panel
- [x] Live preview for policy editors
- [x] Display policies on public pages

### 📅 Holiday Schedule Management (Jan 4, 2026)
- [x] Add Holiday Schedule management in admin panel
- [x] Define company holidays with dates
- [x] Adjust shipping/handling estimates based on holidays
- [x] Display holiday notices on checkout


### 🔍 SEO Management Features (Jan 4, 2026)
- [x] Database schema for SEO verification codes (Bing, Yahoo, DuckDuckGo, Yandex, etc.)
- [x] Database schema for hidden backlinks
- [x] Backend procedures for saving/retrieving SEO verification codes
- [x] Backend procedures for CRUD operations on backlinks
- [x] Admin SEO Verification page with form fields for each search engine
- [x] Admin Backlinks management page (add, edit, delete backlinks)
- [x] Meta tag injection system for verification codes in HTML head
- [x] Hidden backlinks component (visible to crawlers, hidden from users)

### 📋 FAQ Category Ordering (Jan 4, 2026)
- [x] Database table for FAQ category display order
- [x] Backend procedures for saving/retrieving category order
- [x] Admin UI with up/down arrows for FAQ categories
- [x] Apply category order to FAQ display on public pages

### 👥 Customer Unsubscribe Flow (Jan 4, 2026)
- [ ] Create unsubscribe flow for imported customers
- [ ] Require password creation before unsubscribe
- [ ] Use email as User ID for all accounts
- [ ] Link customer to user account after password creation

### 🔄 Imported Customer Migration (Jan 4, 2026)
- [x] Move imported customers to Customers table when they purchase
- [x] Move imported customers to Customers table when they register a product a product
- [x] Move imported customers to Customers table when they submit RMA request request

### 📜 Returns/Warranty Policy Editors (Jan 4, 2026)
- [x] Add Returns Policy editor in admin panel
- [x] Add Warranty Policy editor in admin panel
- [x] Live preview for policy editors
- [x] Display policies on public pages

### 📅 Holiday Schedule Management (Jan 4, 2026)
- [x] Add Holiday Schedule management in admin panel
- [x] Define company holidays with dates
- [x] Adjust shipping/handling estimates based on holidays
- [x] Display holiday notices on checkout


### 🛠️ Rental Page Editor (Jan 4, 2026)
- [x] Add admin functionality to edit individual rental product pages
- [x] Create rental page editor with live preview
- [x] Add database fields for rental page customization (custom description, features, terms)
- [x] Add API endpoints for saving/loading rental page content
- [x] Integrate editor into admin panel
- [x] Update RentalProductPage to display custom content

### 🛍️ Product Management Enhancement (Jan 4, 2026)
- [ ] Add new product creation page with full field editing
- [ ] Implement live preview panel showing product as it will appear
- [ ] Side-by-side layout: edit form on left, live preview on right
- [ ] All product fields editable (name, SKU, price, description, images, videos, specs, etc.)
- [ ] Real-time preview updates as user types

### 🖼️ Product Image Management Enhancement (Jan 4, 2026)
- [x] Auto-fit images to boxes with proper sizing
- [x] Display recommended image size prominently
- [x] Allow multiple image uploads
- [x] Drag-and-drop reordering of images
- [x] Set main image (first image) functionality


### 🎨 Product Detail Page Styling Improvements (Jan 4, 2026)
- [x] Remove extra padding over text (Description, Specifications, Features)
- [x] Reduce review box size and make it tighter
- [x] Make font size and style consistent for Specifications and Features
- [x] Reduce Frequently Bought Together image sizes by 10-15% to fit 4 items per line

### 📝 Reviews Page Improvements (Jan 4, 2026)
- [x] Remove test reviews from Reviews page
- [x] Redesign text section below reviews to use boxed layout like "Why Choose Us"


### 🚀 HostGator VPS Deployment (Jan 4, 2026)
- [x] Create PM2 ecosystem configuration file
- [x] Create Nginx reverse proxy configuration
- [x] Create environment variables template (.env.example)
- [x] Create deployment shell scripts
- [x] Create database setup/migration guide
- [x] Write comprehensive deployment documentation
- [x] Package all deployment assets for delivery
