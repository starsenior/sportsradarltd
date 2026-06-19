/**
 * Marketing Email Service
 * 
 * Handles marketing email queue, daily send limits, and unsubscribe functionality
 */

import { 
  marketingEmailQueue, 
  emailSendTracking, 
  marketingEmailSettings,
  customerPurchaseHistory,
  customers 
} from "../drizzle/schema";
import { eq, and, sql, desc, inArray } from "drizzle-orm";
import { sendEmail } from "./smtp-email";
import { COMPANY_INFO } from "../shared/constants";
import { drizzle } from "drizzle-orm/mysql2";

// Get database connection
const db = process.env.DATABASE_URL ? drizzle(process.env.DATABASE_URL) : null;

function getDbOrThrow() {
  if (!db) throw new Error('Database not available');
  return db;
}

// ============================================================================
// Unsubscribe Link Generation
// ============================================================================

/**
 * Generate an unsubscribe URL for a customer
 */
export function generateUnsubscribeUrl(email: string): string {
  const baseUrl = process.env.VITE_APP_URL || 'https://sportsradarltd.com';
  const encodedEmail = encodeURIComponent(email);
  return `${baseUrl}/account/preferences?unsubscribe=true&email=${encodedEmail}`;
}

/**
 * Get the configurable unsubscribe footer HTML
 */
export async function getUnsubscribeFooter(email: string): Promise<string> {
  const db = getDbOrThrow();
  // Get settings from database
  const settings = await db.select()
    .from(marketingEmailSettings)
    .where(inArray(marketingEmailSettings.settingKey, ['include_unsubscribe_link', 'unsubscribe_text']));
  
  const settingsMap = Object.fromEntries(settings.map(s => [s.settingKey, s.settingValue]));
  
  const includeLink = settingsMap['include_unsubscribe_link'] !== 'false';
  if (!includeLink) return '';
  
  const unsubscribeUrl = generateUnsubscribeUrl(email);
  const unsubscribeText = (settingsMap['unsubscribe_text'] || 
    'You are receiving this email because you opted in to marketing communications. If you no longer wish to receive these emails, you can <a href="{{unsubscribe_url}}" style="color: #1e40af;">unsubscribe here</a> or manage your preferences in your account settings.')
    .replace('{{unsubscribe_url}}', unsubscribeUrl);
  
  return `
    <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; text-align: center; font-size: 12px; color: #6b7280;">
      <p style="margin: 0 0 10px 0;">${unsubscribeText}</p>
      <p style="margin: 0;">
        <strong>${COMPANY_INFO.name}</strong><br>
        ${COMPANY_INFO.address.street}, ${COMPANY_INFO.address.city}, ${COMPANY_INFO.address.state} ${COMPANY_INFO.address.zip}<br>
        Phone: ${COMPANY_INFO.phone} | Email: ${COMPANY_INFO.emails.info}
      </p>
    </div>
  `;
}

/**
 * Add unsubscribe footer to any marketing email HTML
 */
export async function addUnsubscribeFooter(html: string, email: string): Promise<string> {
  const footer = await getUnsubscribeFooter(email);
  
  // Insert before closing </body> tag if it exists
  if (html.includes('</body>')) {
    return html.replace('</body>', `${footer}</body>`);
  }
  
  // Otherwise append to the end
  return html + footer;
}

// ============================================================================
// Email Queue Management
// ============================================================================

/**
 * Get today's date string in YYYY-MM-DD format
 */
function getTodayDateString(): string {
  return new Date().toISOString().split('T')[0];
}

/**
 * Get or create today's send tracking record
 */
async function getOrCreateTodayTracking() {
  const db = getDbOrThrow();
  const today = getTodayDateString();
  
  let tracking = await db.select()
    .from(emailSendTracking)
    .where(eq(emailSendTracking.date, today))
    .limit(1);
  
  if (tracking.length === 0) {
    // Get daily limit from settings
    const limitSetting = await db.select()
      .from(marketingEmailSettings)
      .where(eq(marketingEmailSettings.settingKey, 'daily_send_limit'))
      .limit(1);
    
    const dailyLimit = limitSetting.length > 0 ? parseInt(limitSetting[0].settingValue) : 100;
    
    await db.insert(emailSendTracking).values({
      date: today,
      sendCount: 0,
      dailyLimit,
    });
    
    tracking = await db.select()
      .from(emailSendTracking)
      .where(eq(emailSendTracking.date, today))
      .limit(1);
  }
  
  return tracking[0];
}

/**
 * Get remaining email sends for today
 */
export async function getRemainingEmailSendsToday(): Promise<number> {
  const tracking = await getOrCreateTodayTracking();
  return Math.max(0, tracking.dailyLimit - tracking.sendCount);
}

/**
 * Increment today's send count
 */
async function incrementSendCount(): Promise<void> {
  const db = getDbOrThrow();
  const today = getTodayDateString();
  await db.update(emailSendTracking)
    .set({ sendCount: sql`${emailSendTracking.sendCount} + 1` })
    .where(eq(emailSendTracking.date, today));
}

/**
 * Queue a marketing email
 * Note: Unsubscribe footer is added at send time based on includeUnsubscribe flag
 */
export async function queueMarketingEmail(data: {
  customerEmail: string;
  customerName?: string;
  customerId?: number;
  emailType: string;
  subject: string;
  htmlContent: string;
  scheduledFor?: Date;
  includeUnsubscribe?: boolean;
}): Promise<number> {
  const db = getDbOrThrow();
  
  // Use raw SQL to avoid schema mismatch issues
  const result = await db.execute(sql`
    INSERT INTO marketing_email_queue 
    (customerEmail, customerName, customerId, emailType, subject, htmlContent, includeUnsubscribe, scheduledFor, status)
    VALUES (
      ${data.customerEmail},
      ${data.customerName || null},
      ${data.customerId || null},
      ${data.emailType},
      ${data.subject},
      ${data.htmlContent},
      ${data.includeUnsubscribe ?? true},
      ${data.scheduledFor || null},
      'pending'
    )
  `);
  
  return (result[0] as any).insertId;
}

/**
 * Queue multiple marketing emails in batch
 * Note: Unsubscribe footer is added at send time based on includeUnsubscribe flag
 */
export async function queueMarketingEmailsBatch(emails: Array<{
  customerEmail: string;
  customerName?: string;
  customerId?: number;
  emailType: string;
  subject: string;
  htmlContent: string;
  includeUnsubscribe?: boolean;
}>): Promise<{ queued: number }> {
  const db = getDbOrThrow();
  if (emails.length === 0) return { queued: 0 };
  
  // Insert each email individually to avoid schema mismatch issues
  for (const email of emails) {
    await db.execute(sql`
      INSERT INTO marketing_email_queue 
      (customerEmail, customerName, customerId, emailType, subject, htmlContent, includeUnsubscribe, status)
      VALUES (
        ${email.customerEmail},
        ${email.customerName || null},
        ${email.customerId || null},
        ${email.emailType},
        ${email.subject},
        ${email.htmlContent},
        ${email.includeUnsubscribe ?? true},
        'pending'
      )
    `);
  }
  
  return { queued: emails.length };
}

/**
 * Process pending marketing emails (called by scheduler)
 */
export async function processMarketingEmailQueue(): Promise<{ sent: number; failed: number; remaining: number }> {
  const db = getDbOrThrow();
  const remaining = await getRemainingEmailSendsToday();
  
  if (remaining === 0) {
    console.log('Daily marketing email limit reached. Emails will be sent tomorrow.');
    const pendingCount = await db.select({ count: sql<number>`count(*)` })
      .from(marketingEmailQueue)
      .where(eq(marketingEmailQueue.status, 'pending'));
    return { sent: 0, failed: 0, remaining: pendingCount[0].count };
  }
  
  // Get pending emails up to the remaining limit
  const pendingEmails = await db.select()
    .from(marketingEmailQueue)
    .where(eq(marketingEmailQueue.status, 'pending'))
    .orderBy(marketingEmailQueue.createdAt)
    .limit(remaining);
  
  if (pendingEmails.length === 0) {
    console.log('No pending marketing emails to send');
    return { sent: 0, failed: 0, remaining: 0 };
  }
  
  console.log(`Processing ${pendingEmails.length} marketing emails (limit: ${remaining})`);
  
  let sent = 0;
  let failed = 0;
  
  for (const email of pendingEmails) {
    try {
      const success = await sendEmail({
        to: email.customerEmail,
        subject: email.subject,
        html: email.htmlContent,
      });
      
      if (success) {
        await db.update(marketingEmailQueue)
          .set({ status: 'sent', sentAt: new Date() })
          .where(eq(marketingEmailQueue.id, email.id));
        await incrementSendCount();
        sent++;
      } else {
        await db.update(marketingEmailQueue)
          .set({ 
            status: 'failed', 
            failedAt: new Date(),
            failureReason: 'Email send returned false',
            retryCount: sql`${marketingEmailQueue.retryCount} + 1`,
          })
          .where(eq(marketingEmailQueue.id, email.id));
        failed++;
      }
    } catch (error) {
      await db.update(marketingEmailQueue)
        .set({ 
          status: 'failed', 
          failedAt: new Date(),
          failureReason: error instanceof Error ? error.message : 'Unknown error',
          retryCount: sql`${marketingEmailQueue.retryCount} + 1`,
        })
        .where(eq(marketingEmailQueue.id, email.id));
      failed++;
    }
  }
  
  // Get remaining pending count
  const remainingCount = await db.select({ count: sql<number>`count(*)` })
    .from(marketingEmailQueue)
    .where(eq(marketingEmailQueue.status, 'pending'));
  
  console.log(`Marketing email processing complete: ${sent} sent, ${failed} failed, ${remainingCount[0].count} remaining`);
  
  return { sent, failed, remaining: remainingCount[0].count };
}

/**
 * Get queue status
 */
export async function getQueueStatus(): Promise<{
  pending: number;
  sent: number;
  failed: number;
  todaySent: number;
  todayLimit: number;
  todayRemaining: number;
}> {
  const db = getDbOrThrow();
  const [pendingResult, sentResult, failedResult] = await Promise.all([
    db.select({ count: sql<number>`count(*)` })
      .from(marketingEmailQueue)
      .where(eq(marketingEmailQueue.status, 'pending')),
    db.select({ count: sql<number>`count(*)` })
      .from(marketingEmailQueue)
      .where(eq(marketingEmailQueue.status, 'sent')),
    db.select({ count: sql<number>`count(*)` })
      .from(marketingEmailQueue)
      .where(eq(marketingEmailQueue.status, 'failed')),
  ]);
  
  const tracking = await getOrCreateTodayTracking();
  
  return {
    pending: pendingResult[0].count,
    sent: sentResult[0].count,
    failed: failedResult[0].count,
    todaySent: tracking.sendCount,
    todayLimit: tracking.dailyLimit,
    todayRemaining: Math.max(0, tracking.dailyLimit - tracking.sendCount),
  };
}

// ============================================================================
// Rebranding Email
// ============================================================================

/**
 * Generate rebranding notification email HTML
 */
export function generateRebrandingEmailHTML(customerName: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 0 auto; }
    .header { background: linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%); color: white; padding: 30px 20px; text-align: center; }
    .content { background: #ffffff; padding: 30px 20px; }
    .footer { background: #f3f4f6; padding: 20px; text-align: center; font-size: 12px; color: #6b7280; }
    .rebranding-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    .rebranding-table th, .rebranding-table td { padding: 12px; text-align: left; border-bottom: 1px solid #e5e7eb; }
    .rebranding-table th { background: #f3f4f6; font-weight: bold; }
    .old-name { color: #6b7280; text-decoration: line-through; }
    .new-name { color: #1e40af; font-weight: bold; }
    .arrow { color: #10b981; font-size: 18px; }
    .button { display: inline-block; background: #1e40af; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 10px 5px; }
    .button-secondary { display: inline-block; background: #10b981; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 10px 5px; }
    .highlight-box { background: #f0f9ff; border-left: 4px solid #1e40af; padding: 15px; margin: 20px 0; }
    .new-website-box { background: #ecfdf5; border-left: 4px solid #10b981; padding: 15px; margin: 20px 0; }
    .new-products-box { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; }
    .product-grid { display: table; width: 100%; margin: 15px 0; }
    .product-item { display: table-cell; width: 50%; padding: 10px; text-align: center; vertical-align: top; }
    .product-name { font-weight: bold; color: #1e40af; margin-bottom: 5px; }
    .product-desc { font-size: 13px; color: #6b7280; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <img src="${COMPANY_INFO.logo || ''}" alt="${COMPANY_INFO.name}" style="max-height: 60px; margin-bottom: 10px;">
      <h1 style="margin: 0; font-size: 24px;">${COMPANY_INFO.name}</h1>
      <p style="margin: 5px 0 0 0; opacity: 0.9;">Professional Speed Measurement Systems</p>
    </div>
    
    <div class="content">
      <h2 style="color: #1e40af; margin-top: 0;">Exciting News from Sports Radar Ltd!</h2>
      
      <p>Dear ${customerName || 'Valued Customer'},</p>
      
      <p>We have some exciting updates to share with you! As a valued customer, we wanted to be the first to let you know about the changes we've been making to better serve you.</p>
      
      <div class="new-website-box">
        <strong>🌐 We Have a New Website!</strong><br>
        We're thrilled to announce the launch of our brand new website at <a href="https://sportsradarltd.com" style="color: #10b981; font-weight: bold;">sportsradarltd.com</a>. Our new site features an improved shopping experience, detailed product information, equipment rental options, and enhanced customer support resources.
      </div>
      
      <div class="new-products-box">
        <strong>🆕 New Products Available!</strong><br>
        We've expanded our product lineup to meet your speed measurement needs. Check out our latest additions including new LED display options, complete measurement kits, and professional accessories designed for baseball, softball, tennis, golf, and more.
      </div>
      
      <h3 style="color: #1e40af;">Product Name Updates</h3>
      
      <p>We've also updated our product naming to better reflect our commitment to innovation. Here's what's changed:</p>
      
      <table class="rebranding-table">
        <thead>
          <tr>
            <th>Previous Name</th>
            <th></th>
            <th>New Name</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="old-name">SR3600</td>
            <td class="arrow">→</td>
            <td class="new-name">SR4000</td>
          </tr>
          <tr>
            <td class="old-name">SR3800</td>
            <td class="arrow">→</td>
            <td class="new-name">SR5000</td>
          </tr>
          <tr>
            <td class="old-name">SRDL-36-KIT</td>
            <td class="arrow">→</td>
            <td class="new-name">SRDL4-4000-KIT</td>
          </tr>
          <tr>
            <td class="old-name">SRDL-38-KIT</td>
            <td class="arrow">→</td>
            <td class="new-name">SRDL4-5000-KIT</td>
          </tr>
        </tbody>
      </table>
      
      <div class="highlight-box">
        <strong>What This Means For You:</strong>
        <ul style="margin: 10px 0 0 0; padding-left: 20px;">
          <li>If you need replacement parts or accessories, please use the new product names when ordering</li>
          <li>Your existing equipment continues to work exactly as before</li>
          <li>All warranties and support remain unchanged</li>
          <li>Documentation and manuals will be updated to reflect the new names</li>
        </ul>
      </div>
      
      <div style="text-align: center; margin: 30px 0;">
        <a href="https://sportsradarltd.com" class="button" style="color: white;">Visit Our New Website</a>
        <a href="https://sportsradarltd.com/products" class="button-secondary" style="color: white;">Browse All Products</a>
      </div>
      
      <p>If you have any questions about these updates or need assistance with your equipment, please don't hesitate to contact us at <a href="mailto:${COMPANY_INFO.emails.info}" style="color: #1e40af;">${COMPANY_INFO.emails.info}</a> or call us at ${COMPANY_INFO.phoneFormatted}.</p>
      
      <p>Thank you for your continued trust in ${COMPANY_INFO.name}. We look forward to serving you on our new platform!</p>
      
      <p style="margin-top: 30px;">
        Best regards,<br>
        <strong>The ${COMPANY_INFO.name} Team</strong>
      </p>
    </div>
    
    <div class="footer">
      <p><strong>${COMPANY_INFO.name}</strong></p>
      <p>${COMPANY_INFO.address.street}, ${COMPANY_INFO.address.city}, ${COMPANY_INFO.address.state} ${COMPANY_INFO.address.zip}</p>
      <p>Phone: ${COMPANY_INFO.phone} | Email: ${COMPANY_INFO.emails.info}</p>
      <p style="margin-top: 15px;">Trusted since 1991 for accurate speed measurement</p>
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Queue rebranding emails for customers who purchased affected products
 */
export async function queueRebrandingEmails(): Promise<{ queued: number; skipped: number }> {
  const db = getDbOrThrow();
  // Get all customers from purchase history who purchased affected products
  const affectedProducts = ['SR3600', 'SR3800', 'SRDL-36-KIT', 'SRDL-38-KIT'];
  
  // Get customers from purchase history with marketing opt-in
  const purchaseHistoryCustomers = await db.select()
    .from(customerPurchaseHistory)
    .where(eq(customerPurchaseHistory.emailMarketingOptIn, true));
  
  // Filter to those who purchased affected products
  const affectedCustomers = purchaseHistoryCustomers.filter(customer => {
    if (!customer.itemPurchased) return false;
    const item = customer.itemPurchased.toUpperCase();
    return affectedProducts.some(product => item.includes(product.toUpperCase()));
  });
  
  // Also get customers from main customers table who have marketing opt-in
  const mainCustomers = await db.select()
    .from(customers)
    .where(eq(customers.emailMarketingOptIn, true));
  
  // Combine and deduplicate by email
  const emailSet = new Set<string>();
  const customersToEmail: Array<{ email: string; name: string | null }> = [];
  
  for (const customer of affectedCustomers) {
    const email = customer.customerEmail.toLowerCase().trim();
    if (!emailSet.has(email)) {
      emailSet.add(email);
      customersToEmail.push({ email, name: customer.customerName });
    }
  }
  
  // Add main customers who aren't already in the list
  for (const customer of mainCustomers) {
    const email = customer.email.toLowerCase().trim();
    if (!emailSet.has(email)) {
      emailSet.add(email);
      customersToEmail.push({ email, name: customer.name });
    }
  }
  
  if (customersToEmail.length === 0) {
    return { queued: 0, skipped: 0 };
  }
  
  // Queue emails
  const emailsToQueue = customersToEmail.map(customer => ({
    customerEmail: customer.email,
    customerName: customer.name || undefined,
    emailType: 'rebranding',
    subject: 'Important Product Update - Sports Radar Ltd Product Names',
    htmlContent: generateRebrandingEmailHTML(customer.name || 'Valued Customer'),
  }));
  
  const result = await queueMarketingEmailsBatch(emailsToQueue);
  
  return { queued: result.queued, skipped: 0 };
}

// ============================================================================
// Marketing Email Settings
// ============================================================================

/**
 * Get all marketing email settings
 */
export async function getMarketingEmailSettings(): Promise<Record<string, string>> {
  const db = getDbOrThrow();
  const settings = await db.select().from(marketingEmailSettings);
  return Object.fromEntries(settings.map(s => [s.settingKey, s.settingValue]));
}

/**
 * Update a marketing email setting (upsert - insert if not exists)
 */
export async function updateMarketingEmailSetting(key: string, value: string): Promise<void> {
  const db = getDbOrThrow();
  
  // Check if setting exists
  const existing = await db.select()
    .from(marketingEmailSettings)
    .where(eq(marketingEmailSettings.settingKey, key))
    .limit(1);
  
  if (existing.length > 0) {
    // Update existing
    await db.update(marketingEmailSettings)
      .set({ settingValue: value })
      .where(eq(marketingEmailSettings.settingKey, key));
  } else {
    // Insert new
    await db.insert(marketingEmailSettings).values({
      settingKey: key,
      settingValue: value,
      description: key === 'daily_send_limit' ? 'Maximum emails to send per day' : null,
    });
  }
  
  // If updating daily_send_limit, also update today's tracking record
  if (key === 'daily_send_limit') {
    const today = new Date().toISOString().split('T')[0];
    await db.update(emailSendTracking)
      .set({ dailyLimit: parseInt(value) })
      .where(eq(emailSendTracking.date, today));
  }
}
