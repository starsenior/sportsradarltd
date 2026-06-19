#!/usr/bin/env python3

from docx import Document
from docx.shared import Inches, Pt
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.style import WD_STYLE_TYPE
import re

def create_website_checklist_docx():
    # Create a new document
    doc = Document()
    
    # Set document margins
    sections = doc.sections
    for section in sections:
        section.top_margin = Inches(1)
        section.bottom_margin = Inches(1)
        section.left_margin = Inches(0.75)
        section.right_margin = Inches(0.75)
    
    # Title
    title = doc.add_heading('E-Commerce Website Setup Checklist', 0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    # Document info
    doc.add_paragraph('Document Purpose: This comprehensive checklist consolidates all requirements, credentials, and information needed to build a complete e-commerce website similar to Sports Radar Ltd. Use this as a reference for future projects to ensure smoother setup and avoid delays.')
    
    info_para = doc.add_paragraph()
    info_para.add_run('Created: ').bold = True
    info_para.add_run('December 1, 2024\n')
    info_para.add_run('Author: ').bold = True
    info_para.add_run('Manus AI\n')
    info_para.add_run('Project: ').bold = True
    info_para.add_run('Sports Radar Ltd (sportsradarltd.com)')
    
    # Table of Contents
    doc.add_heading('Table of Contents', level=1)
    toc_items = [
        '1. Business Information',
        '2. Payment Processing',
        '3. Shipping & Fulfillment',
        '4. Email & Communications',
        '5. Security & Anti-Spam',
        '6. Analytics & Tracking',
        '7. Product Data',
        '8. Content & Media',
        '9. Hosting & Database',
        '10. Admin Access'
    ]
    for item in toc_items:
        doc.add_paragraph(item, style='List Number')
    
    # 1. Business Information
    doc.add_heading('1. Business Information', level=1)
    
    doc.add_heading('Company Details', level=2)
    doc.add_paragraph('The foundation of your website starts with accurate business information that will appear throughout the site and in legal documents.')
    
    # Create a simple list format instead of complex tables
    doc.add_paragraph().add_run('Required Information:').bold = True
    
    business_info = [
        ('Legal Business Name', 'Full registered company name', 'Footer, About page, Legal documents'),
        ('Doing Business As (DBA)', 'Trade name if different from legal name', 'Marketing materials, Header'),
        ('Physical Address', 'Complete street address with city, state, ZIP', 'Contact page, Footer, Shipping origin'),
        ('Mailing Address', 'If different from physical address', 'Returns, Legal correspondence'),
        ('Business Phone', 'Customer service number (optional for website)', 'Contact methods'),
        ('Business Email', 'General inquiry email (optional for website)', 'Contact form notifications'),
        ('Year Established', 'Founding year', 'About page, Trust signals'),
        ('Tax ID / EIN', 'For business verification', 'Payment processor setup')
    ]
    
    for info_type, details, usage in business_info:
        p = doc.add_paragraph(style='List Bullet')
        p.add_run(f'{info_type}: ').bold = True
        p.add_run(f'{details} (Used in: {usage})')
    
    # Sports Radar Ltd Example
    doc.add_paragraph().add_run('Sports Radar Ltd Example:').bold = True
    example_items = [
        'Name: Sports Radar Ltd',
        'Address: 7397 S Suncoast Blvd, Homosassa, FL 34446',
        'Established: 1991',
        'Policy: No phone/email published on website (contact form only)'
    ]
    for item in example_items:
        doc.add_paragraph(item, style='List Bullet')
    
    # Brand Identity
    doc.add_heading('Brand Identity', level=2)
    
    brand_assets = [
        ('Logo', 'PNG/SVG with transparent background, minimum 500px width', 'Header, favicon, emails'),
        ('Favicon', '32x32px and 192x192px versions', 'Browser tab icon'),
        ('Brand Colors', 'Primary, secondary, accent colors (HEX codes)', 'Website theme, emails'),
        ('Tagline', 'Short memorable phrase (5-10 words)', 'Hero section, meta descriptions'),
        ('Mission Statement', '2-3 sentences describing company purpose', 'About page')
    ]
    
    for asset, specs, purpose in brand_assets:
        p = doc.add_paragraph(style='List Bullet')
        p.add_run(f'{asset}: ').bold = True
        p.add_run(f'{specs} (Purpose: {purpose})')
    
    # 2. Payment Processing
    doc.add_heading('2. Payment Processing', level=1)
    
    doc.add_heading('Square Payment Integration', level=2)
    doc.add_paragraph('Square is the payment processor used for this project. You\'ll need both sandbox (testing) and production credentials.')
    
    square_creds = [
        ('Application ID', 'Square Developer Dashboard → Applications', 'VITE_SQUARE_APPLICATION_ID', 'Frontend SDK initialization'),
        ('Access Token', 'Square Developer Dashboard → Credentials', 'SQUARE_ACCESS_TOKEN', 'Backend payment processing'),
        ('Location ID', 'Square Dashboard → Locations', 'Used in payment requests', 'Transaction processing')
    ]
    
    doc.add_paragraph().add_run('Required Credentials:').bold = True
    for cred, location, env_var, purpose in square_creds:
        p = doc.add_paragraph(style='List Bullet')
        p.add_run(f'{cred}: ').bold = True
        p.add_run(f'Find in {location}. Environment Variable: {env_var}. Used for: {purpose}')
    
    doc.add_paragraph().add_run('Setup Steps:').bold = True
    square_steps = [
        'Create Square Developer account at https://developer.squareup.com',
        'Create new application in Developer Dashboard',
        'Generate Production Access Token (keep secure - never expose to frontend)',
        'Copy Application ID (safe to expose in frontend)',
        'Note your Location ID from Square Dashboard',
        'Enable Web Payments SDK in application settings',
        'Configure allowed domains for production deployment'
    ]
    for step in square_steps:
        doc.add_paragraph(step, style='List Number')
    
    # 3. Shipping & Fulfillment
    doc.add_heading('3. Shipping & Fulfillment', level=1)
    
    doc.add_heading('Veeqo Integration', level=2)
    doc.add_paragraph('Veeqo is used for order fulfillment and inventory management. Orders placed on the website automatically sync to Veeqo.')
    
    p = doc.add_paragraph()
    p.add_run('API Key: ').bold = True
    p.add_run('Find in Veeqo Settings → API Keys. Environment Variable: VEEQO_API_KEY. Used for order creation and inventory sync.')
    
    # 4. Email & Communications
    doc.add_heading('4. Email & Communications', level=1)
    
    doc.add_heading('Email Service Options', level=2)
    doc.add_paragraph('You have two primary options for sending transactional emails (order confirmations, shipping notifications, abandoned cart recovery):')
    
    doc.add_paragraph('1. SMTP via Your Hosting Provider (Recommended for most users)', style='List Number')
    doc.add_paragraph('2. Third-Party Email Service (SendGrid, Resend, Mailgun, etc.)', style='List Number')
    
    doc.add_heading('Option 1: SMTP Email (HostGator or Similar Hosting)', level=2)
    doc.add_paragraph('Most hosting providers include SMTP email service at no additional cost. This is the simplest option if you already have web hosting.')
    
    doc.add_paragraph().add_run('Setup Steps:').bold = True
    smtp_steps = [
        'Log into your hosting provider\'s cPanel (HostGator, Bluehost, SiteGround, etc.)',
        'Navigate to Email Accounts',
        'Create a new email account (e.g., noreply@yourdomain.com or orders@yourdomain.com)',
        'Set a strong password for the email account',
        'Click "Connect Devices" or "Configure Email Client" to view SMTP settings',
        'Note the SMTP Host (usually mail.yourdomain.com), Port (465 for SSL or 587 for TLS), Username (full email), and Password',
        'Update server/smtp-email.ts with your SMTP host, port, and email address',
        'Add SMTP_PASSWORD to environment variables via Management UI → Settings → Secrets'
    ]
    for i, step in enumerate(smtp_steps, 1):
        doc.add_paragraph(f'{i}. {step}')
    
    doc.add_paragraph().add_run('Sports Radar Ltd SMTP Configuration:').bold = True
    smtp_config = [
        'SMTP Host: mail.sportsradarltd.com',
        'SMTP Port: 465 (SSL)',
        'Email Address: noreply@sportsradarltd.com',
        'Password: Stored in SMTP_PASSWORD environment variable',
        'From Name: "Sports Radar Ltd"'
    ]
    for config in smtp_config:
        doc.add_paragraph(config, style='List Bullet')
    
    doc.add_paragraph().add_run('Advantages:').bold = True
    advantages = [
        'No additional cost (included with hosting)',
        'Simple setup (5-10 minutes)',
        'No third-party dependencies',
        'Works immediately'
    ]
    for advantage in advantages:
        doc.add_paragraph(f'✅ {advantage}', style='List Bullet')
    
    doc.add_paragraph().add_run('Limitations:').bold = True
    limitations = [
        'Daily sending limits (usually 500-1000 emails/day)',
        'May have lower deliverability than specialized services',
        'No advanced analytics or tracking'
    ]
    for limitation in limitations:
        doc.add_paragraph(f'⚠️ {limitation}', style='List Bullet')
    
    # Email Types
    doc.add_heading('Email Types Configured', level=2)
    email_types = [
        ('Order Confirmation', 'Payment successful', 'Customer', 'Order details, items, shipping address'),
        ('Admin Order Notification', 'New order placed', 'Admin', 'Order summary, customer info, referral source'),
        ('Shipping Notification', 'Tracking number added', 'Customer', 'Tracking number, carrier, estimated delivery'),
        ('Abandoned Cart (1st)', '1 hour after abandonment', 'Customer', 'Cart items, recovery link'),
        ('Abandoned Cart (2nd)', 'Manual send after 24 hours', 'Customer', 'Follow-up reminder'),
        ('Abandoned Cart (3rd)', 'Manual send after 7 days', 'Customer', 'Last chance offer'),
        ('Review Submitted', 'Customer submits review', 'Admin', 'Review content, approval link')
    ]
    
    for email_type, trigger, recipient, content in email_types:
        p = doc.add_paragraph(style='List Bullet')
        p.add_run(f'{email_type}: ').bold = True
        p.add_run(f'Triggered by {trigger}. Sent to {recipient}. Contains {content}.')
    
    # 5. Security & Anti-Spam
    doc.add_heading('5. Security & Anti-Spam', level=1)
    
    doc.add_heading('Cloudflare Turnstile CAPTCHA', level=2)
    doc.add_paragraph('Cloudflare Turnstile protects contact forms from bot submissions (free alternative to reCAPTCHA).')
    
    turnstile_creds = [
        ('Site Key', 'Cloudflare Dashboard → Turnstile', 'VITE_TURNSTILE_SITE_KEY', 'Frontend widget'),
        ('Secret Key', 'Cloudflare Dashboard → Turnstile', 'TURNSTILE_SECRET_KEY', 'Backend verification')
    ]
    
    for cred, location, env_var, purpose in turnstile_creds:
        p = doc.add_paragraph(style='List Bullet')
        p.add_run(f'{cred}: ').bold = True
        p.add_run(f'Find in {location}. Environment Variable: {env_var}. Used for: {purpose}')
    
    # 6. Analytics & Tracking
    doc.add_heading('6. Analytics & Tracking', level=1)
    
    doc.add_heading('Google Analytics 4', level=2)
    doc.add_paragraph('Google Analytics tracks visitor behavior, conversions, and traffic sources.')
    
    p = doc.add_paragraph()
    p.add_run('Measurement ID: ').bold = True
    p.add_run('Find in Google Analytics → Admin → Data Streams. Environment Variable: VITE_GA4_MEASUREMENT_ID. Used for tracking code.')
    
    doc.add_paragraph().add_run('Key Metrics to Monitor:').bold = True
    metrics = [
        'Visitor count and unique visitors',
        'Conversion rate (visitors to customers)',
        'Average order value',
        'Cart abandonment rate',
        'Traffic sources (organic, direct, referral, social)',
        'Product page views and add-to-cart rates'
    ]
    for metric in metrics:
        doc.add_paragraph(metric, style='List Bullet')
    
    # 7. Product Data
    doc.add_heading('7. Product Data', level=1)
    
    doc.add_heading('Product Information Requirements', level=2)
    doc.add_paragraph('Each product in your catalog needs comprehensive information for proper display and functionality.')
    
    doc.add_paragraph().add_run('Required Fields:').bold = True
    product_fields = [
        'Product ID/SKU (unique identifier)',
        'Product Name (100 chars max)',
        'Category (predefined list)',
        'Price (decimal format)',
        'Sale Price (optional)',
        'Short Description (150 chars max)',
        'Full Description (500+ words)',
        'Features List (bullet points)',
        'Specifications (key-value pairs)',
        'Images (multiple URLs)',
        'Primary Image (thumbnail)',
        'Weight (pounds, decimal)',
        'Dimensions L×W×H (inches, decimal)',
        'In Stock (boolean)',
        'Build to Order (optional boolean)',
        'Handling Days (if BTO)',
        'Free Shipping (optional boolean)',
        'Featured (optional boolean)',
        'SEO Title (60 chars max)',
        'SEO Description (160 chars max)',
        'SEO Keywords (comma-separated)'
    ]
    for field in product_fields:
        doc.add_paragraph(field, style='List Bullet')
    
    # Product Images
    doc.add_heading('Product Images', level=2)
    doc.add_paragraph().add_run('Image Specifications:').bold = True
    image_specs = [
        'Format: JPG or PNG (PNG for transparency)',
        'Resolution: Minimum 800×800px (higher for zoom feature)',
        'Aspect Ratio: Square (1:1) preferred for consistency',
        'Background: White or transparent for professional appearance',
        'File Size: Under 500KB each (optimize for web)',
        'Quantity: 3-5 images per product (multiple angles)',
        'Naming: Descriptive, consistent (e.g., product-sku-front.jpg)'
    ]
    for spec in image_specs:
        doc.add_paragraph(spec, style='List Bullet')
    
    # 8. Content & Media
    doc.add_heading('8. Content & Media', level=1)
    
    doc.add_heading('Required Pages', level=2)
    required_pages = [
        ('Home', 'Hero text, value propositions, featured products', '300-500 words'),
        ('About', 'Company history, mission, team (optional)', '400-600 words'),
        ('Contact', 'Contact form, address, business hours', 'Minimal text'),
        ('Policies', 'Shipping, returns, warranty, privacy', '1,500-2,000 words'),
        ('FAQ', 'Common questions and answers', '1,000-1,500 words')
    ]
    
    for page, content, length in required_pages:
        p = doc.add_paragraph(style='List Bullet')
        p.add_run(f'{page}: ').bold = True
        p.add_run(f'{content} (Approximately {length})')
    
    # 9. Hosting & Database
    doc.add_heading('9. Hosting & Database', level=1)
    
    doc.add_heading('HostGator Hosting (Deployment Target)', level=2)
    doc.add_paragraph('If deploying to HostGator or similar shared hosting, you\'ll need these details.')
    
    hosting_info = [
        ('Database Host', 'cPanel → MySQL Databases', 'Database connection'),
        ('Database Name', 'cPanel → MySQL Databases', 'Database selection'),
        ('Database User', 'cPanel → MySQL Databases', 'Database authentication'),
        ('Database Password', 'Set during creation', 'Database authentication'),
        ('FTP/SFTP Host', 'Hosting welcome email', 'File uploads'),
        ('FTP Username', 'Hosting welcome email', 'File transfer'),
        ('FTP Password', 'Hosting welcome email', 'File transfer'),
        ('Document Root', 'Usually /public_html/', 'File deployment location'),
        ('PHP Version', 'cPanel → MultiPHP Manager', 'Runtime environment'),
        ('Storage Quota', 'Hosting plan details', 'File storage limits')
    ]
    
    for info, location, purpose in hosting_info:
        p = doc.add_paragraph(style='List Bullet')
        p.add_run(f'{info}: ').bold = True
        p.add_run(f'Find in {location}. Used for: {purpose}')
    
    # 10. Admin Access
    doc.add_heading('10. Admin Access', level=1)
    
    doc.add_heading('Admin Account Setup', level=2)
    doc.add_paragraph('The website needs at least one administrator account with full access to all management features.')
    
    admin_info = [
        ('Admin Email', 'Valid email address', 'Login, notifications'),
        ('Admin Password', 'Strong, unique password', 'Security'),
        ('Admin Name', 'Full name', 'Display in admin panel'),
        ('2FA Phone', 'Optional (if 2FA enabled)', 'Two-factor authentication')
    ]
    
    for info, requirement, purpose in admin_info:
        p = doc.add_paragraph(style='List Bullet')
        p.add_run(f'{info}: ').bold = True
        p.add_run(f'{requirement} (Used for: {purpose})')
    
    # Implementation Checklist
    doc.add_heading('Implementation Checklist', level=1)
    doc.add_paragraph('Use this final checklist to ensure you\'ve gathered all necessary information before starting development.')
    
    doc.add_heading('Pre-Development Phase', level=2)
    pre_dev_tasks = [
        'Business name, address, and contact information collected',
        'Logo files in multiple formats (PNG, SVG) obtained',
        'Brand colors (HEX codes) documented',
        'Tagline and mission statement written',
        'Product catalog compiled with all required fields',
        'Product images collected and optimized',
        'Content for all pages written (Home, About, Policies, FAQ)',
        'Admin email address decided'
    ]
    for task in pre_dev_tasks:
        doc.add_paragraph(f'☐ {task}')
    
    doc.add_heading('Payment & Shipping Setup', level=2)
    payment_tasks = [
        'Square account created',
        'Square Application ID obtained',
        'Square Access Token generated',
        'Veeqo account created',
        'Veeqo API key generated',
        'UPS Developer account created',
        'UPS Client ID and Secret obtained',
        'UPS Account Number documented',
        'USPS Business account created',
        'USPS Consumer Key and Secret obtained',
        'Shipping rates and policies defined'
    ]
    for task in payment_tasks:
        doc.add_paragraph(f'☐ {task}')
    
    doc.add_heading('Communications Setup', level=2)
    doc.add_paragraph().add_run('Choose ONE email option:').bold = True
    
    doc.add_paragraph().add_run('Option A: SMTP Email (Recommended - Included with Hosting)').bold = True
    smtp_tasks = [
        'Email account created in cPanel (e.g., noreply@yourdomain.com)',
        'SMTP settings obtained (host, port, username, password)',
        'SMTP host and port configured in server/smtp-email.ts',
        'SMTP_PASSWORD added to environment variables',
        'Test email sent successfully'
    ]
    for task in smtp_tasks:
        doc.add_paragraph(f'☐ {task}')
    
    doc.add_paragraph().add_run('Option B: SendGrid (Alternative - Better Deliverability)').bold = True
    sendgrid_tasks = [
        'SendGrid account created',
        'SendGrid API key generated',
        'Sender email verified in SendGrid',
        'Code updated to use SendGrid API instead of SMTP',
        'SENDGRID_API_KEY added to environment variables'
    ]
    for task in sendgrid_tasks:
        doc.add_paragraph(f'☐ {task}')
    
    doc.add_paragraph().add_run('Both Options:').bold = True
    both_tasks = [
        'Email templates designed (HTML with branding)',
        'Admin notification email address confirmed'
    ]
    for task in both_tasks:
        doc.add_paragraph(f'☐ {task}')
    
    # Environment Variables
    doc.add_heading('Quick Reference: Environment Variables', level=1)
    doc.add_paragraph('All sensitive credentials should be stored as environment variables. Here\'s a complete list:')
    
    env_vars = '''# Payment Processing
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
ADMIN_EMAIL=admin@yourdomain.com'''
    
    # Add code block
    code_para = doc.add_paragraph()
    code_run = code_para.add_run(env_vars)
    code_run.font.name = 'Courier New'
    code_run.font.size = Pt(9)
    
    # Timeline Expectations
    doc.add_heading('Timeline Expectations', level=1)
    doc.add_paragraph('Based on the Sports Radar Ltd project, here\'s a realistic timeline for building a similar e-commerce website:')
    
    timeline = [
        ('Planning', 'Gather requirements, credentials, content', '3-5 days'),
        ('Design', 'Create mockups, choose theme, brand integration', '2-3 days'),
        ('Development', 'Build frontend, backend, database', '5-7 days'),
        ('Integration', 'Connect APIs (payment, shipping, email)', '3-4 days'),
        ('Content', 'Add products, write pages, upload images', '2-3 days'),
        ('Testing', 'Test all features, fix bugs', '2-3 days'),
        ('Deployment', 'Deploy to hosting, configure production', '1-2 days'),
        ('Total', 'From start to launch', '18-27 days')
    ]
    
    for phase, tasks, time in timeline:
        p = doc.add_paragraph(style='List Bullet')
        p.add_run(f'{phase}: ').bold = True
        p.add_run(f'{tasks} ({time})')
    
    doc.add_paragraph('Note: Timeline assumes all credentials and content are ready at project start. Delays in obtaining API access or content can extend the timeline significantly.')
    
    # Conclusion
    doc.add_heading('Conclusion', level=1)
    doc.add_paragraph('This checklist represents the complete set of requirements gathered during the Sports Radar Ltd e-commerce website project. By having all this information ready before starting development, you can significantly reduce delays, avoid back-and-forth requests, and ensure a smoother development process.')
    
    doc.add_paragraph().add_run('Key Takeaway: ').bold = True
    doc.add_paragraph('The most time-consuming part of e-commerce development isn\'t the coding - it\'s gathering credentials, content, and product data. Invest time upfront in preparation, and the development phase will proceed much faster.')
    
    doc.add_paragraph('For questions or clarifications about any item in this checklist, refer to the specific service\'s documentation or contact their support team.')
    
    # Document metadata
    footer_para = doc.add_paragraph()
    footer_para.add_run('Document Version: ').bold = True
    footer_para.add_run('1.0\n')
    footer_para.add_run('Last Updated: ').bold = True
    footer_para.add_run('December 1, 2024\n')
    footer_para.add_run('Project Reference: ').bold = True
    footer_para.add_run('Sports Radar Ltd (sportsradarltd.com)')
    
    # Save the document
    doc.save('/home/ubuntu/sportsradarltd-website/Website_Setup_Checklist.docx')
    print("DOCX document created successfully!")

if __name__ == "__main__":
    create_website_checklist_docx()
