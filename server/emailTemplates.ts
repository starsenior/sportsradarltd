/**
 * Centralized Email Template System
 * All email templates use company info from shared/constants.ts
 * This ensures consistent branding and easy updates across all emails
 * Can also use dynamic company data from database when provided
 */

import { COMPANY_INFO } from '../shared/constants';

// Type for dynamic company data from database
export interface DynamicCompanyData {
  companyName: string;
  tagline?: string | null;
  website?: string | null;
  logoUrl?: string | null;
  founded?: string | null;
  addressStreet?: string | null;
  addressCity?: string | null;
  addressCounty?: string | null;
  addressState?: string | null;
  addressStateFullName?: string | null;
  addressZip?: string | null;
  addressCountry?: string | null;
  phone?: string | null;
  phoneFormatted?: string | null;
  jurisdictionState?: string | null;
  jurisdictionCounty?: string | null;
  socialLinks?: string | null;
  emailSignature?: string | null;
}

// Helper to get company info (from database or fallback to constants)
export function getCompanyInfo(dynamicData?: DynamicCompanyData | null) {
  if (dynamicData) {
    return {
      name: dynamicData.companyName || COMPANY_INFO.name,
      tagline: dynamicData.tagline || COMPANY_INFO.tagline,
      website: dynamicData.website || COMPANY_INFO.website,
      logo: dynamicData.logoUrl || COMPANY_INFO.logo,
      phone: dynamicData.phoneFormatted || COMPANY_INFO.phone,
      email: COMPANY_INFO.email, // Email comes from company_emails table
      emailSignature: dynamicData.emailSignature || 'From the Sports Radar Team',
      address: {
        street: dynamicData.addressStreet || COMPANY_INFO.address.street,
        city: dynamicData.addressCity || COMPANY_INFO.address.city,
        county: dynamicData.addressCounty || COMPANY_INFO.address.county,
        state: dynamicData.addressState || COMPANY_INFO.address.state,
        stateFullName: dynamicData.addressStateFullName || COMPANY_INFO.address.stateFullName,
        zip: dynamicData.addressZip || COMPANY_INFO.address.zip,
        country: dynamicData.addressCountry || COMPANY_INFO.address.country,
      },
    };
  }
  return COMPANY_INFO;
}

// Email template types for the admin management system
export interface EmailTemplateInfo {
  id: string;
  name: string;
  description: string;
  category: 'rental' | 'order' | 'admin' | 'customer';
  subject: string;
  variables: string[];
}

// Registry of all email templates with descriptions
export const EMAIL_TEMPLATES: EmailTemplateInfo[] = [
  // Rental Customer Emails
  {
    id: 'contract_confirmation',
    name: 'Contract Confirmation',
    description: 'Sent to customer when they sign a rental contract. Includes order details, rental period, and contract terms.',
    category: 'rental',
    subject: 'Rental Contract Confirmed - {{orderNumber}}',
    variables: ['customerName', 'orderNumber', 'productName', 'startDate', 'endDate', 'dailyRate', 'deposit', 'totalAmount'],
  },
  {
    id: 'contract_terms',
    name: 'Contract Terms',
    description: 'Sent with full rental contract terms and conditions after signing.',
    category: 'rental',
    subject: 'Rental Contract Terms - {{orderNumber}}',
    variables: ['customerName', 'orderNumber', 'productName', 'endDate', 'dailyRate', 'deposit'],
  },
  {
    id: 'return_label',
    name: 'Return Shipping Label',
    description: 'Sent with prepaid return shipping label when rental period is ending.',
    category: 'rental',
    subject: 'Return Shipping Label - {{orderNumber}}',
    variables: ['customerName', 'orderNumber', 'productName', 'endDate', 'trackingNumber'],
  },
  {
    id: 'day_before_reminder',
    name: 'Day Before Return Reminder',
    description: 'Reminder sent one day before the rental return date.',
    category: 'rental',
    subject: 'Reminder: Rental Return Tomorrow - {{orderNumber}}',
    variables: ['customerName', 'orderNumber', 'productName', 'endDate'],
  },
  {
    id: 'overdue_notice',
    name: 'Overdue Notice',
    description: 'Sent when rental equipment has not been returned by the due date.',
    category: 'rental',
    subject: 'OVERDUE: Rental Return Required - {{orderNumber}}',
    variables: ['customerName', 'orderNumber', 'productName', 'endDate', 'daysOverdue', 'dailyRate'],
  },
  {
    id: 'pre_charge_warning',
    name: 'Pre-Charge Warning',
    description: 'Warning sent before charging the customer for late fees or non-return.',
    category: 'rental',
    subject: 'Important: Upcoming Charge Notice - {{orderNumber}}',
    variables: ['customerName', 'orderNumber', 'chargeAmount', 'chargeDate', 'reason'],
  },
  {
    id: 'charge_confirmation',
    name: 'Charge Confirmation',
    description: 'Confirmation sent after a charge has been processed (late fees, damage, etc.).',
    category: 'rental',
    subject: 'Charge Processed - {{orderNumber}}',
    variables: ['customerName', 'orderNumber', 'chargeAmount', 'chargeReason'],
  },
  {
    id: 'contract_closed',
    name: 'Contract Closed',
    description: 'Sent when a rental contract is closed after equipment return.',
    category: 'rental',
    subject: 'Rental Contract Closed - {{orderNumber}}',
    variables: ['customerName', 'orderNumber', 'productName', 'returnDate'],
  },
  {
    id: 'damage_report',
    name: 'Damage Report',
    description: 'Sent when damage is reported on returned equipment.',
    category: 'rental',
    subject: 'Equipment Damage Report - {{orderNumber}}',
    variables: ['customerName', 'orderNumber', 'productName', 'damageDescription', 'chargeAmount'],
  },
  {
    id: 'deposit_refund',
    name: 'Deposit Refund',
    description: 'Confirmation that the security deposit has been refunded.',
    category: 'rental',
    subject: 'Deposit Refund Processed - {{orderNumber}}',
    variables: ['customerName', 'orderNumber', 'refundAmount'],
  },
  {
    id: 'contract_ended',
    name: 'Contract Ended',
    description: 'Summary email sent when a rental contract is fully completed.',
    category: 'rental',
    subject: 'Rental Contract Complete - {{orderNumber}}',
    variables: ['customerName', 'orderNumber', 'productName', 'totalCharges', 'depositRefunded'],
  },
  {
    id: 'quote_confirmation',
    name: 'Quote Confirmation',
    description: 'Sent to customer confirming their quote request was received.',
    category: 'rental',
    subject: 'Quote Request Received - {{productName}}',
    variables: ['customerName', 'productName', 'rentalDays', 'estimatedTotal'],
  },
  {
    id: 'inquiry_response',
    name: 'Inquiry Response',
    description: 'Response to a customer rental inquiry from admin.',
    category: 'rental',
    subject: 'Re: Your Rental Inquiry - Sports Radar Ltd',
    variables: ['customerName', 'message'],
  },
  // Admin Notification Emails
  {
    id: 'admin_ship_by_reminder',
    name: 'Admin Ship-By Reminder',
    description: 'Reminder to admin that an order needs to ship soon.',
    category: 'admin',
    subject: 'SHIP BY REMINDER: {{orderNumber}}',
    variables: ['orderNumber', 'customerName', 'shipByDate', 'productName'],
  },
  {
    id: 'admin_damage_review',
    name: 'Admin Damage Review',
    description: 'Notification to admin that damage photos need review.',
    category: 'admin',
    subject: 'Damage Review Required - {{orderNumber}}',
    variables: ['orderNumber', 'customerName', 'productName'],
  },
  {
    id: 'admin_damage_report',
    name: 'Admin Damage Report',
    description: 'Notification to admin when customer reports equipment damage.',
    category: 'admin',
    subject: 'Customer Damage Report - {{orderNumber}}',
    variables: ['orderNumber', 'customerName', 'productName', 'damageDescription', 'autoFlagged'],
  },
  {
    id: 'admin_quote_request',
    name: 'Admin Quote Request',
    description: 'Notification to admin when a customer requests a rental quote.',
    category: 'admin',
    subject: 'New Quote Request - {{productName}}',
    variables: ['customerName', 'customerEmail', 'productName', 'rentalDays', 'estimatedTotal', 'message'],
  },
  // Marketing Emails
  {
    id: 'product_rebranding',
    name: 'Product Rebranding Notification',
    description: 'Sent to customers who purchased products that have been rebranded with new model names.',
    category: 'customer',
    subject: 'Important Update: Your Sports Radar Product Has Been Upgraded',
    variables: ['customerName', 'oldProductName', 'newProductName', 'websiteUrl', 'unsubscribeUrl'],
  },
  // Order Emails
  {
    id: 'order_cancellation',
    name: 'Order Cancellation',
    description: 'Sent when an order or order item is cancelled.',
    category: 'order',
    subject: 'Order Cancellation - {{orderNumber}}',
    variables: ['customerName', 'orderNumber', 'cancelledItems', 'refundAmount', 'reason'],
  },
];

/**
 * Get formatted company address as a single line
 */
export function getFormattedAddress(dynamicData?: DynamicCompanyData | null): string {
  const info = getCompanyInfo(dynamicData);
  const addr = info.address;
  return `${addr.street}, ${addr.city}, ${addr.state} ${addr.zip}, ${addr.country}`;
}

/**
 * Get formatted company address as HTML (multi-line)
 */
export function getFormattedAddressHtml(dynamicData?: DynamicCompanyData | null): string {
  const info = getCompanyInfo(dynamicData);
  const addr = info.address;
  return `${addr.street}<br>${addr.city}, ${addr.state} ${addr.zip}<br>${addr.country}`;
}

/**
 * Base email template wrapper with company branding
 * All emails should use this wrapper for consistent styling
 * @param content - The email body content
 * @param options - Optional settings like hideFooter
 * @param dynamicData - Optional company data from database (overrides constants)
 */
export function wrapEmailContent(content: string, options?: { hideFooter?: boolean }, dynamicData?: DynamicCompanyData | null): string {
  const info = getCompanyInfo(dynamicData);
  const logoUrl = info.logo;
  const companyName = info.name;
  const tagline = info.tagline;
  const phone = info.phone;
  const email = info.email;
  const website = info.website;
  const emailSignature = info.emailSignature || 'The Sports Radar Team';
  const address = getFormattedAddressHtml(dynamicData);
  
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${companyName}</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, Helvetica, sans-serif; background-color: #f4f4f4;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f4f4;">
    <tr>
      <td align="center" style="padding: 20px 0;">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
          <!-- Header with Logo -->
          <tr>
            <td style="background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); padding: 24px; text-align: center;">
              <img src="${logoUrl}" alt="${companyName}" style="max-width: 200px; height: auto;" />
              <p style="color: #ffffff; font-size: 14px; margin: 8px 0 0 0; opacity: 0.9;">${tagline}</p>
            </td>
          </tr>
          
          <!-- Main Content -->
          <tr>
            <td style="padding: 32px 24px;">
              ${content}
            </td>
          </tr>
          
          <!-- Signature -->
          <tr>
            <td style="padding: 0 24px 24px 24px;">
              <p style="color: #374151; font-size: 14px; margin: 0;">
                Best regards,<br>
                <strong>${emailSignature}</strong>
              </p>
            </td>
          </tr>
          
          ${!options?.hideFooter ? `
          <!-- Footer -->
          <tr>
            <td style="background-color: #1e3a8a; padding: 24px; text-align: center;">
              <p style="color: #ffffff; font-size: 14px; margin: 0 0 8px 0; font-weight: bold;">
                ${companyName}
              </p>
              <p style="color: #93c5fd; font-size: 13px; margin: 0 0 8px 0;">
                ${address}
              </p>
              <p style="color: #93c5fd; font-size: 13px; margin: 0 0 8px 0;">
                <strong>Phone:</strong> ${phone} | <strong>Email:</strong> ${email}
              </p>
              <p style="color: #93c5fd; font-size: 12px; margin: 16px 0 0 0;">
                <a href="${website}" style="color: #93c5fd; text-decoration: underline;">${website}</a>
              </p>
              <p style="color: #6b7280; font-size: 11px; margin: 16px 0 0 0;">
                © ${new Date().getFullYear()} ${companyName}. All rights reserved.
              </p>
            </td>
          </tr>
          ` : ''}
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;
}

/**
 * Generate a preview of an email template with sample data
 * @param templateId - The template ID to preview
 * @param dynamicData - Optional company data from database for live preview
 */
export function generateTemplatePreview(templateId: string, dynamicData?: DynamicCompanyData | null): string {
  const template = EMAIL_TEMPLATES.find(t => t.id === templateId);
  if (!template) {
    return wrapEmailContent('<p>Template not found</p>', undefined, dynamicData);
  }

  // Sample data for preview
  const sampleData: Record<string, string> = {
    customerName: 'John Smith',
    orderNumber: 'RNT-2026-001234',
    productName: 'SR4000 Radar Gun',
    startDate: 'January 15, 2026',
    endDate: 'January 22, 2026',
    dailyRate: '49.99',
    weeklyRate: '179.99',
    deposit: '80.00',
    totalAmount: '429.93',
    trackingNumber: '1Z999AA10123456784',
    daysOverdue: '3',
    chargeAmount: '149.97',
    chargeDate: 'January 25, 2026',
    chargeReason: 'Late return fees (3 days)',
    reason: 'Late return',
    returnDate: 'January 25, 2026',
    damageDescription: 'Minor scratches on display screen',
    refundAmount: '80.00',
    totalCharges: '349.93',
    depositRefunded: 'Yes',
    rentalDays: '7',
    estimatedTotal: '259.99',
    message: 'I would like to rent this for a baseball tournament next month.',
    shipByDate: 'January 13, 2026',
    autoFlagged: 'Yes - reported within 24 hours',
    cancelledItems: '1x SR4000 Radar Gun - $319.99',
    customerEmail: 'john.smith@example.com',
    customerPhone: '(555) 123-4567',
    companyName: 'ABC Sports Academy',
  };

  // Generate content based on template type
  let content = '';
  
  switch (templateId) {
    case 'contract_confirmation':
      content = `
        <h2 style="color: #1e3a8a; margin: 0 0 16px 0;">Rental Contract Confirmed</h2>
        <p style="color: #374151; font-size: 15px; line-height: 1.6;">Dear ${sampleData.customerName},</p>
        <p style="color: #374151; font-size: 15px; line-height: 1.6;">Thank you for your rental order. Your contract has been confirmed.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
          <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Order Number:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${sampleData.orderNumber}</td></tr>
          <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Product:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${sampleData.productName}</td></tr>
          <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Rental Period:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${sampleData.startDate} - ${sampleData.endDate}</td></tr>
          <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Daily Rate:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">$${sampleData.dailyRate}</td></tr>
          <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Security Deposit:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">$${sampleData.deposit}</td></tr>
          <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Total Amount:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;"><strong>$${sampleData.totalAmount}</strong></td></tr>
        </table>
        <p style="color: #374151; font-size: 15px; line-height: 1.6;">Your equipment will be shipped shortly. You will receive tracking information once it ships.</p>
      `;
      break;
      
    case 'day_before_reminder':
      content = `
        <h2 style="color: #f59e0b; margin: 0 0 16px 0;">⏰ Rental Return Reminder</h2>
        <p style="color: #374151; font-size: 15px; line-height: 1.6;">Dear ${sampleData.customerName},</p>
        <p style="color: #374151; font-size: 15px; line-height: 1.6;">This is a friendly reminder that your rental is due for return <strong>tomorrow</strong>.</p>
        <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 16px; margin: 20px 0;">
          <p style="margin: 0; color: #92400e;"><strong>Order:</strong> ${sampleData.orderNumber}</p>
          <p style="margin: 8px 0 0 0; color: #92400e;"><strong>Product:</strong> ${sampleData.productName}</p>
          <p style="margin: 8px 0 0 0; color: #92400e;"><strong>Return By:</strong> ${sampleData.endDate}</p>
        </div>
        <p style="color: #374151; font-size: 15px; line-height: 1.6;">Please ensure the equipment is shipped on the last day of your rental to avoid late fees.</p>
      `;
      break;
      
    case 'overdue_notice':
      content = `
        <h2 style="color: #dc2626; margin: 0 0 16px 0;">⚠️ OVERDUE: Rental Return Required</h2>
        <p style="color: #374151; font-size: 15px; line-height: 1.6;">Dear ${sampleData.customerName},</p>
        <p style="color: #374151; font-size: 15px; line-height: 1.6;">Your rental equipment is now <strong>${sampleData.daysOverdue} days overdue</strong>.</p>
        <div style="background: #fef2f2; border-left: 4px solid #dc2626; padding: 16px; margin: 20px 0;">
          <p style="margin: 0; color: #991b1b;"><strong>Order:</strong> ${sampleData.orderNumber}</p>
          <p style="margin: 8px 0 0 0; color: #991b1b;"><strong>Product:</strong> ${sampleData.productName}</p>
          <p style="margin: 8px 0 0 0; color: #991b1b;"><strong>Was Due:</strong> ${sampleData.endDate}</p>
          <p style="margin: 8px 0 0 0; color: #991b1b;"><strong>Late Fee Accrued:</strong> $${sampleData.chargeAmount}</p>
        </div>
        <p style="color: #374151; font-size: 15px; line-height: 1.6;">Please return the equipment immediately. Late fees of $${sampleData.dailyRate}/day will continue to accrue until the equipment is returned.</p>
      `;
      break;
      
    case 'deposit_refund':
      content = `
        <h2 style="color: #059669; margin: 0 0 16px 0;">✓ Deposit Refund Processed</h2>
        <p style="color: #374151; font-size: 15px; line-height: 1.6;">Dear ${sampleData.customerName},</p>
        <p style="color: #374151; font-size: 15px; line-height: 1.6;">Great news! Your security deposit has been refunded.</p>
        <div style="background: #ecfdf5; border-left: 4px solid #059669; padding: 16px; margin: 20px 0;">
          <p style="margin: 0; color: #065f46;"><strong>Order:</strong> ${sampleData.orderNumber}</p>
          <p style="margin: 8px 0 0 0; color: #065f46;"><strong>Refund Amount:</strong> $${sampleData.refundAmount}</p>
        </div>
        <p style="color: #374151; font-size: 15px; line-height: 1.6;">The refund will appear on your original payment method within 5-10 business days.</p>
        <p style="color: #374151; font-size: 15px; line-height: 1.6;">Thank you for renting with us!</p>
      `;
      break;
      
    case 'admin_quote_request':
      content = `
        <h2 style="color: #1e3a8a; margin: 0 0 16px 0;">📋 New Quote Request</h2>
        <p style="color: #374151; font-size: 15px; line-height: 1.6;">A new rental quote request has been received.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
          <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Customer:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${sampleData.customerName}</td></tr>
          <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Email:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${sampleData.customerEmail}</td></tr>
          <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Product:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${sampleData.productName}</td></tr>
          <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Rental Days:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${sampleData.rentalDays}</td></tr>
          <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Estimated Total:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">$${sampleData.estimatedTotal}</td></tr>
        </table>
        <div style="background: #f3f4f6; padding: 16px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 0; color: #374151;"><strong>Customer Message:</strong></p>
          <p style="margin: 8px 0 0 0; color: #6b7280; font-style: italic;">"${sampleData.message}"</p>
        </div>
      `;
      break;
      
    default:
      content = `
        <h2 style="color: #1e3a8a; margin: 0 0 16px 0;">${template.name}</h2>
        <p style="color: #374151; font-size: 15px; line-height: 1.6;">Dear ${sampleData.customerName},</p>
        <p style="color: #374151; font-size: 15px; line-height: 1.6;">${template.description}</p>
        <p style="color: #6b7280; font-size: 13px; margin-top: 20px;"><em>This is a preview with sample data. Actual emails will contain real customer and order information.</em></p>
      `;
  }

  return wrapEmailContent(content, undefined, dynamicData);
}

/**
 * Get all email templates grouped by category
 */
export function getTemplatesByCategory(): Record<string, EmailTemplateInfo[]> {
  const grouped: Record<string, EmailTemplateInfo[]> = {
    rental: [],
    order: [],
    admin: [],
    customer: [],
  };
  
  for (const template of EMAIL_TEMPLATES) {
    grouped[template.category].push(template);
  }
  
  return grouped;
}
