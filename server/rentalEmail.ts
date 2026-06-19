/**
 * Rental Email Service
 * Handles all rental-related email notifications with audit logging
 */

import nodemailer from 'nodemailer';
import { getDb } from './db';
import { rentalEmailLog } from '../drizzle/schema';
import { wrapEmailContent } from './emailTemplates';
import { COMPANY_INFO } from '../shared/constants';

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || COMPANY_INFO.emails.admin;
const FROM_EMAIL = process.env.SMTP_FROM || COMPANY_INFO.emails.rentals;

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    });
  }
  return transporter;
}

interface EmailData {
  rentalOrderId: number;
  to: string;
  subject: string;
  html: string;
  text?: string;
  emailType: string;
  attachments?: Array<{ filename: string; path: string }>;
}

export async function sendRentalEmail(data: EmailData): Promise<boolean> {
  try {
    const transport = getTransporter();
    const mailOptions = {
      from: FROM_EMAIL,
      to: data.to,
      cc: ADMIN_EMAIL,
      subject: data.subject,
      html: data.html,
      text: data.text || data.html.replace(/<[^>]*>/g, ''),
      attachments: data.attachments,
    };

    const result = await transport.sendMail(mailOptions);

    const db = await getDb();
    if (!db) throw new Error('Database not available');
    await db.insert(rentalEmailLog).values({
      rentalOrderId: data.rentalOrderId,
      emailType: data.emailType,
      recipientEmail: data.to,
      ccEmail: ADMIN_EMAIL,
      subject: data.subject,
      bodyHtml: data.html,
      bodyText: data.text || '',
      attachments: data.attachments ? JSON.stringify(data.attachments.map(a => a.path)) : null,
      deliveryStatus: 'sent',
      messageId: result.messageId,
    });

    return true;
  } catch (error) {
    console.error('Failed to send rental email:', error);
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    await db.insert(rentalEmailLog).values({
      rentalOrderId: data.rentalOrderId,
      emailType: data.emailType,
      recipientEmail: data.to,
      ccEmail: ADMIN_EMAIL,
      subject: data.subject,
      bodyHtml: data.html,
      bodyText: data.text || '',
      deliveryStatus: 'failed',
    });
    return false;
  }
}

export async function sendContractTermsEmail(order: any) {
  const content = `
    <h2 style="color: #1e3a8a; margin: 0 0 16px 0;">Rental Contract Confirmation</h2>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Dear ${order.customerName},</p>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Thank you for your rental order <strong>${order.orderNumber}</strong>.</p>
    <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Product:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${order.productName}</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Return By:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${order.endDate.toLocaleDateString()}</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Daily Rate:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">$${order.dailyRate.toFixed(2)}</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Deposit:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">$${order.deposit.toFixed(2)}</td></tr>
    </table>
    <h3 style="color: #1e3a8a; margin: 24px 0 12px 0;">Contract Terms</h3>
    <ol style="color: #374151; font-size: 14px; line-height: 1.8; padding-left: 20px;">
      <li>Product must be shipped back by ${order.endDate.toLocaleDateString()}. Contract ends when tracking shows package in carrier possession.</li>
      <li>Late returns charged at $${order.dailyRate.toFixed(2)}/day.</li>
      <li>Maximum charges: $${order.maxChargeThreshold.toFixed(2)} plus processing fees (3.8% + $0.30/transaction). Once reached, contract closes.</li>
      <li>Deposit refunded within 5-10 business days upon satisfactory return inspection.</li>
      <li>Prepaid cards not accepted for rentals.</li>
    </ol>
    <p style="color: #6b7280; font-size: 13px; margin-top: 20px;">Sports Radar Ltd is not responsible for carrier delays.</p>
  `;
  const html = wrapEmailContent(content);

  return sendRentalEmail({
    rentalOrderId: order.id,
    to: order.customerEmail,
    subject: `Rental Contract - Order ${order.orderNumber}`,
    html,
    emailType: 'contract_terms',
  });
}

export async function sendReturnLabelEmail(order: any) {
  const content = `
    <h2 style="color: #1e3a8a; margin: 0 0 16px 0;">Your Rental Has Shipped - Return Label Enclosed</h2>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Dear ${order.customerName},</p>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Your rental <strong>${order.orderNumber}</strong> for <strong>${order.productName}</strong> has shipped.</p>
    <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 16px; margin: 20px 0;">
      <p style="margin: 0; color: #92400e;"><strong>Return Deadline:</strong> ${order.endDate.toLocaleDateString()}</p>
    </div>
    <h3 style="color: #1e3a8a; margin: 24px 0 12px 0;">Return Instructions</h3>
    <ol style="color: #374151; font-size: 14px; line-height: 1.8; padding-left: 20px;">
      <li>Repack equipment in original packaging</li>
      <li>Print attached return label</li>
      <li>Drop off at UPS or schedule pickup</li>
    </ol>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;"><strong>Important:</strong> Ship by ${order.endDate.toLocaleDateString()} to avoid late charges.</p>
  `;
  const html = wrapEmailContent(content);

  return sendRentalEmail({
    rentalOrderId: order.id,
    to: order.customerEmail,
    subject: `Rental Shipped - Return Label - Order ${order.orderNumber}`,
    html,
    emailType: 'return_label',
    attachments: order.returnLabelUrl ? [{ filename: 'return-label.pdf', path: order.returnLabelUrl }] : undefined,
  });
}

export async function sendDayBeforeReminderEmail(order: any) {
  const content = `
    <h2 style="color: #f59e0b; margin: 0 0 16px 0;">⏰ Reminder: Your Rental Ends Tomorrow</h2>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Dear ${order.customerName},</p>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Your rental of <strong>${order.productName}</strong> (Order ${order.orderNumber}) ends <strong>tomorrow, ${order.endDate.toLocaleDateString()}</strong>.</p>
    <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 16px; margin: 20px 0;">
      <p style="margin: 0; color: #92400e;"><strong>Action Required:</strong> Please ship using your prepaid return label today.</p>
      <p style="margin: 8px 0 0 0; color: #92400e;">Late returns will be charged at <strong>$${order.dailyRate.toFixed(2)}/day</strong>.</p>
    </div>
  `;
  const html = wrapEmailContent(content);

  return sendRentalEmail({
    rentalOrderId: order.id,
    to: order.customerEmail,
    subject: `REMINDER: Rental Ends Tomorrow - Order ${order.orderNumber}`,
    html,
    emailType: 'day_before_reminder',
    attachments: order.returnLabelUrl ? [{ filename: 'return-label.pdf', path: order.returnLabelUrl }] : undefined,
  });
}

export async function sendOverdueNoticeEmail(order: any) {
  const content = `
    <h2 style="color: #dc2626; margin: 0 0 16px 0;">⚠️ URGENT: Your Rental is Overdue</h2>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Dear ${order.customerName},</p>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Your rental of <strong>${order.productName}</strong> is <strong>${order.daysOverdue} day(s) overdue</strong>.</p>
    <div style="background: #fef2f2; border-left: 4px solid #dc2626; padding: 16px; margin: 20px 0;">
      <p style="margin: 0; color: #991b1b;"><strong>Current Late Charges:</strong> $${(order.dailyRate * order.daysOverdue).toFixed(2)}</p>
      <p style="margin: 8px 0 0 0; color: #991b1b;">Additional charges of $${order.dailyRate.toFixed(2)}/day will continue to accrue.</p>
    </div>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;"><strong>Please ship immediately</strong> to avoid additional charges.</p>
  `;
  const html = wrapEmailContent(content);

  return sendRentalEmail({
    rentalOrderId: order.id,
    to: order.customerEmail,
    subject: `URGENT: Rental ${order.daysOverdue} Day(s) Overdue - Order ${order.orderNumber}`,
    html,
    emailType: 'overdue_notice',
  });
}

export async function sendPreChargeWarningEmail(order: any) {
  const content = `
    <h2 style="color: #dc2626; margin: 0 0 16px 0;">⚠️ Notice: Upcoming Charge for Overdue Rental</h2>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Dear ${order.customerName},</p>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Your rental is <strong>${order.daysOverdue} days overdue</strong>.</p>
    <div style="background: #fef2f2; border-left: 4px solid #dc2626; padding: 16px; margin: 20px 0;">
      <p style="margin: 0; color: #991b1b;"><strong>Upcoming Charge:</strong> $${order.amountToCharge.toFixed(2)}</p>
      <p style="margin: 8px 0 0 0; color: #991b1b;"><strong>Charge Date:</strong> ${order.chargeDate.toLocaleDateString()}</p>
    </div>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Return the product before ${order.chargeDate.toLocaleDateString()} to avoid this charge.</p>
  `;
  const html = wrapEmailContent(content);

  return sendRentalEmail({
    rentalOrderId: order.id,
    to: order.customerEmail,
    subject: `Notice: Charge of $${order.amountToCharge.toFixed(2)} on ${order.chargeDate.toLocaleDateString()} - Order ${order.orderNumber}`,
    html,
    emailType: 'pre_charge_warning',
  });
}

export async function sendChargeConfirmationEmail(order: any) {
  const content = `
    <h2 style="color: #1e3a8a; margin: 0 0 16px 0;">Charge Confirmation</h2>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Dear ${order.customerName},</p>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Your card ending in <strong>${order.cardLast4}</strong> has been charged <strong>$${order.amountCharged.toFixed(2)}</strong> for overdue rental fees.</p>
    <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Amount Charged:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">$${order.amountCharged.toFixed(2)}</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Total to Date:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">$${order.totalChargedToDate.toFixed(2)}</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Max Before Close:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">$${order.maxThreshold.toFixed(2)}</td></tr>
    </table>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Return the product to stop additional charges.</p>
  `;
  const html = wrapEmailContent(content);

  return sendRentalEmail({
    rentalOrderId: order.id,
    to: order.customerEmail,
    subject: `Charge Confirmation: $${order.amountCharged.toFixed(2)} - Order ${order.orderNumber}`,
    html,
    emailType: 'charge_confirmation',
  });
}

export async function sendContractClosedEmail(order: any) {
  const content = `
    <h2 style="color: #1e3a8a; margin: 0 0 16px 0;">Rental Contract Closed - Full Product Value Collected</h2>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Dear ${order.customerName},</p>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Your rental contract <strong>${order.orderNumber}</strong> has been closed.</p>
    <div style="background: #f3f4f6; border-left: 4px solid #6b7280; padding: 16px; margin: 20px 0;">
      <p style="margin: 0; color: #374151;">Due to non-return of the <strong>${order.productName}</strong>, your accumulated charges have reached the full product value of <strong>$${order.totalCharged.toFixed(2)}</strong>.</p>
    </div>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">No further charges will be made and no return is required. The contract is now closed.</p>
  `;
  const html = wrapEmailContent(content);

  return sendRentalEmail({
    rentalOrderId: order.id,
    to: order.customerEmail,
    subject: `Rental Contract Closed - Order ${order.orderNumber}`,
    html,
    emailType: 'contract_closed',
  });
}

export async function sendDamageReportEmail(order: any) {
  const content = `
    <h2 style="color: #1e3a8a; margin: 0 0 16px 0;">Damage Report - Deposit Adjustment</h2>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Dear ${order.customerName},</p>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">We have inspected the <strong>${order.productName}</strong> returned under Order <strong>${order.orderNumber}</strong>.</p>
    <div style="background: #fef2f2; border-left: 4px solid #dc2626; padding: 16px; margin: 20px 0;">
      <p style="margin: 0; color: #991b1b;"><strong>Damage Found:</strong> ${order.damageDescription}</p>
    </div>
    <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Amount Retained:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">$${order.depositCharged.toFixed(2)}</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Amount Refunded:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">$${order.depositRefunded.toFixed(2)}</td></tr>
    </table>
  `;
  const html = wrapEmailContent(content);

  return sendRentalEmail({
    rentalOrderId: order.id,
    to: order.customerEmail,
    subject: `Damage Report - Order ${order.orderNumber}`,
    html,
    emailType: 'damage_report',
  });
}

export async function sendAdminShipByReminderEmail(order: any) {
  // Determine urgency level and styling
  const urgencyLevel = order.urgencyLevel || (order.daysUntilShipBy === 0 ? 'critical' : order.daysUntilShipBy === 1 ? 'urgent' : 'warning');
  
  const urgencyConfig: Record<string, { label: string; color: string; bgColor: string; emoji: string }> = {
    critical: { label: 'ACTION REQUIRED TODAY', color: '#dc2626', bgColor: '#fef2f2', emoji: '🚨' },
    urgent: { label: 'URGENT - Ship Tomorrow', color: '#ea580c', bgColor: '#fff7ed', emoji: '⚠️' },
    warning: { label: `Reminder - Ship in ${order.daysUntilShipBy} days`, color: '#d97706', bgColor: '#fffbeb', emoji: '📦' },
  };
  
  const config = urgencyConfig[urgencyLevel] || urgencyConfig.warning;
  const urgency = config.label;

  const content = `
    <div style="background: ${config.bgColor}; border: 2px solid ${config.color}; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
      <h2 style="color: ${config.color}; margin: 0; font-size: 20px;">${config.emoji} ${urgency}</h2>
      <p style="margin: 8px 0 0 0; color: #4b5563;">Rental order needs to ship to meet customer's requested delivery date</p>
    </div>
    
    <h3 style="color: #1f2937; margin: 20px 0 12px 0;">Order Details</h3>
    <table style="width: 100%; border-collapse: collapse; margin: 0 0 20px 0;">
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb; width: 40%;"><strong>Order Number:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${order.orderNumber}</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Customer:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${order.customerName}</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Product:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${order.productName}</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Requested Delivery:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${order.requestedDeliveryDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</td></tr>
      <tr style="background: ${config.bgColor};"><td style="padding: 12px; border: 1px solid #e5e7eb;"><strong style="color: ${config.color};">Ship By Date:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;"><strong style="color: ${config.color};">${order.shipByDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</strong></td></tr>
    </table>
    
    <div style="text-align: center; margin: 24px 0;">
      <a href="https://www.sportsradarltd.com/admin/rental-orders" 
         style="display: inline-block; background: ${config.color}; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600;">
        View Order in Admin Panel →
      </a>
    </div>
    
    <p style="color: #6b7280; font-size: 13px; margin-top: 20px; padding-top: 16px; border-top: 1px solid #e5e7eb;">
      This is an automated reminder. The order must ship by the date above to meet the customer's requested delivery date.
    </p>
  `;
  const html = wrapEmailContent(content);

  return sendRentalEmail({
    rentalOrderId: order.id,
    to: ADMIN_EMAIL,
    subject: `${config.emoji} ${urgency} - Order ${order.orderNumber}`,
    html,
    emailType: 'admin_ship_by_reminder',
  });
}

export async function sendAdminDamageReviewReminderEmail(order: any) {
  const urgency = order.daysRemaining === 0 ? 'LAST DAY - Auto-refund tonight'
    : order.daysRemaining === 1 ? 'URGENT - 1 day left'
    : `${order.daysRemaining} days left`;

  const content = `
    <h2 style="color: ${order.daysRemaining <= 1 ? '#dc2626' : '#f59e0b'}; margin: 0 0 16px 0;">Damage Review Required: ${urgency}</h2>
    <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Order:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${order.orderNumber}</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Customer:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${order.customerName}</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Product:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${order.productName}</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Delivered:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${order.deliveredAt.toLocaleDateString()}</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Review Deadline:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;"><strong>${order.reviewDeadline.toLocaleDateString()}</strong></td></tr>
    </table>
    <p style="color: #6b7280; font-size: 14px;">If no action taken by deadline, deposit will be auto-refunded.</p>
  `;
  const html = wrapEmailContent(content);

  return sendRentalEmail({
    rentalOrderId: order.id,
    to: ADMIN_EMAIL,
    subject: `Damage Review: ${urgency} - Order ${order.orderNumber}`,
    html,
    emailType: 'admin_damage_review_reminder',
  });
}

export async function sendDepositRefundEmail(order: any) {
  const content = `
    <h2 style="color: #059669; margin: 0 0 16px 0;">✓ Deposit Refund Processed</h2>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Dear ${order.customerName},</p>
    <div style="background: #ecfdf5; border-left: 4px solid #059669; padding: 16px; margin: 20px 0;">
      <p style="margin: 0; color: #065f46;"><strong>Refund Amount:</strong> $${order.depositAmount.toFixed(2)}</p>
      <p style="margin: 8px 0 0 0; color: #065f46;"><strong>Order:</strong> ${order.orderNumber}</p>
    </div>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Please allow 5-10 business days for the refund to appear in your account.</p>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Thank you for renting with us!</p>
  `;
  const html = wrapEmailContent(content);

  return sendRentalEmail({
    rentalOrderId: order.id,
    to: order.customerEmail,
    subject: `Deposit Refunded - Order ${order.orderNumber}`,
    html,
    emailType: 'deposit_refund',
  });
}


/**
 * Send Contract Ended Email
 * Notifies customer that their rental contract has been officially ended
 */
export async function sendContractEndedEmail(order: {
  id: number;
  orderNumber: string;
  customerEmail: string;
  customerName: string;
  productName: string;
  reason: string;
  notes?: string;
  depositRefundAmount: number;
  depositChargeAmount: number;
  totalCharges: number;
}) {
  const reasonLabels: Record<string, string> = {
    'returned_good': 'Product returned in good condition',
    'returned_damaged': 'Product returned with damage',
    'buy_out': 'Customer purchased the equipment',
    'early_termination': 'Early contract termination',
    'max_threshold': 'Maximum charge threshold reached',
    'other': 'Contract ended by administrator',
  };

  const reasonText = reasonLabels[order.reason] || order.reason;

  const content = `
    <h2 style="color: #1e3a8a; margin: 0 0 16px 0;">Rental Contract Ended</h2>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Dear ${order.customerName},</p>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Your rental contract for Order <strong>${order.orderNumber}</strong> has been officially ended.</p>
    
    <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Product:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${order.productName}</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Reason:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${reasonText}</td></tr>
      ${order.notes ? `<tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Notes:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${order.notes}</td></tr>` : ''}
    </table>
    
    <h3 style="color: #1e3a8a; margin: 24px 0 12px 0;">Financial Summary</h3>
    <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Total Rental Charges:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">$${order.totalCharges.toFixed(2)}</td></tr>
      ${order.depositRefundAmount > 0 ? `<tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Deposit Refunded:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb; color: #059669;">$${order.depositRefundAmount.toFixed(2)}</td></tr>` : ''}
      ${order.depositChargeAmount > 0 ? `<tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Deposit Retained:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">$${order.depositChargeAmount.toFixed(2)}</td></tr>` : ''}
    </table>
    
    ${order.depositRefundAmount > 0 ? '<p style="color: #374151; font-size: 15px; line-height: 1.6;">Your deposit refund will be processed within 5-10 business days.</p>' : ''}
    
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Thank you for renting with us. We appreciate your business!</p>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">If you have any questions about this contract closure, please contact us.</p>
  `;
  const html = wrapEmailContent(content);

  return sendRentalEmail({
    rentalOrderId: order.id,
    to: order.customerEmail,
    subject: `Contract Ended - Order ${order.orderNumber}`,
    html,
    emailType: 'contract_ended',
  });
}


/**
 * Send Contract Confirmation Email
 * Sent immediately after customer completes rental checkout
 * Includes signed contract PDF as attachment
 */
export async function sendContractConfirmationEmail(order: {
  id: number;
  orderNumber: string;
  customerEmail: string;
  customerName: string;
  customerPhone?: string;
  companyName?: string;
  productName: string;
  startDate: Date;
  endDate: Date;
  rentalPeriodDays: number;
  dailyRate: number;
  weeklyRate?: number;
  totalAmount: number;
  depositAmount: number;
  shippingAddress: {
    address1: string;
    address2?: string;
    city: string;
    state: string;
    zip: string;
    country: string;
  };
  signatureType: 'drawn' | 'typed';
  signatureData: string;
  signatureIpAddress: string;
  signatureUserAgent?: string;
  signedAt: Date;
  termsVersion: string;
  damageInspectionInitials?: string;
  financialObligationsInitials?: string;
}) {
  const content = `
    <h2 style="color: #059669; margin: 0 0 16px 0;">✓ Rental Order Confirmed!</h2>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Dear ${order.customerName},</p>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Thank you for your rental order. Your contract has been successfully signed and your order is being processed.</p>
    
    <h3 style="color: #1e3a8a; margin: 24px 0 12px 0;">Order Details</h3>
    <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Order Number:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${order.orderNumber}</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Product:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${order.productName}</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Rental Start:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${order.startDate.toLocaleDateString()}</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Return By:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${order.endDate.toLocaleDateString()}</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Rental Fee:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">$${order.totalAmount.toFixed(2)}</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Security Deposit:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">$${order.depositAmount.toFixed(2)} (refundable)</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Total Charged:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;"><strong>$${(order.totalAmount + order.depositAmount).toFixed(2)}</strong></td></tr>
    </table>
    
    <h3 style="color: #1e3a8a; margin: 24px 0 12px 0;">What's Next?</h3>
    <ol style="color: #374151; font-size: 14px; line-height: 1.8; padding-left: 20px;">
      <li>We will ship your equipment to arrive by your rental start date.</li>
      <li>You'll receive tracking information via email once shipped.</li>
      <li>When you receive the equipment, please inspect it and report any issues within 24 hours.</li>
      <li>A prepaid return shipping label will be included with your shipment.</li>
    </ol>
    
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Your signed rental contract is attached to this email as a PDF. You can also view your rental details and download your contract at any time by visiting your account.</p>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Thank you for choosing us!</p>
  `;
  const html = wrapEmailContent(content);

  // Generate the contract PDF
  let attachments: Array<{ filename: string; path: string }> | undefined;
  try {
    const { generateRentalContractPdf } = await import('./rentalContractPdf');
    const { storagePut } = await import('./storage');
    
    const pdfBuffer = await generateRentalContractPdf({
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      customerPhone: order.customerPhone,
      companyName: order.companyName,
      productName: order.productName,
      startDate: order.startDate,
      endDate: order.endDate,
      rentalPeriodDays: order.rentalPeriodDays,
      dailyRate: order.dailyRate,
      weeklyRate: order.weeklyRate,
      deposit: order.depositAmount,
      totalAmount: order.totalAmount + order.depositAmount,
      shippingAddress: order.shippingAddress,
      signatureType: order.signatureType,
      signatureData: order.signatureData,
      signatureIpAddress: order.signatureIpAddress,
      signatureUserAgent: order.signatureUserAgent,
      signedAt: order.signedAt,
      termsVersion: order.termsVersion,
      financialObligationsInitials: order.financialObligationsInitials,
      damageInspectionInitials: order.damageInspectionInitials,
    });
    
    // Upload PDF to S3 and get URL
    const fileKey = `rental-contracts/${order.orderNumber}-contract-${Date.now()}.pdf`;
    const { url } = await storagePut(fileKey, pdfBuffer, 'application/pdf');
    
    attachments = [{ filename: `Rental-Contract-${order.orderNumber}.pdf`, path: url }];
  } catch (error) {
    console.error('Failed to generate contract PDF for email attachment:', error);
    // Continue sending email without attachment if PDF generation fails
  }

  return sendRentalEmail({
    rentalOrderId: order.id,
    to: order.customerEmail,
    subject: `Rental Confirmed - Order ${order.orderNumber}`,
    html,
    emailType: 'contract_confirmation',
    attachments,
  });
}

/**
 * Send Admin Notification for Customer-Reported Damage
 * Sent when customer reports damage upon receiving equipment
 */
export async function sendAdminDamageReportNotification(order: {
  orderId: number;
  orderNumber: string;
  customerName: string;
  productName: string;
  notes: string;
  autoFlagged?: boolean;
}) {
  const autoFlagNote = order.autoFlagged 
    ? `<div style="background: #ecfdf5; border-left: 4px solid #059669; padding: 16px; margin: 20px 0;">
        <p style="margin: 0; color: #065f46;"><strong>✓ AUTO-FLAGGED:</strong> Photos were uploaded within 24 hours of delivery.</p>
        <p style="margin: 8px 0 0 0; color: #065f46;">Equipment marked as "Received with Damage" - customer will NOT be charged for these documented issues.</p>
       </div>`
    : `<div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 16px; margin: 20px 0;">
        <p style="margin: 0; color: #92400e;"><strong>⚠️ LATE REPORT:</strong> Photos were uploaded more than 24 hours after delivery.</p>
        <p style="margin: 8px 0 0 0; color: #92400e;">Customer may still be liable for damage - review carefully.</p>
       </div>`;

  const content = `
    <h2 style="color: #dc2626; margin: 0 0 16px 0;">⚠️ Customer Reported Damage on Receipt</h2>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">A customer has reported damage upon receiving their rental equipment.</p>
    
    ${autoFlagNote}
    
    <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Order Number:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${order.orderNumber}</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Customer:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${order.customerName}</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Product:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${order.productName}</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Customer Notes:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${order.notes || 'No notes provided'}</td></tr>
    </table>
    
    <p style="color: #374151; font-size: 15px; line-height: 1.6;"><strong>Action Required:</strong> Please review the customer's photos and notes in the admin panel and contact the customer if necessary.</p>
  `;
  const html = wrapEmailContent(content);

  return sendRentalEmail({
    rentalOrderId: order.orderId,
    to: ADMIN_EMAIL,
    subject: `⚠️ Damage Reported - Order ${order.orderNumber}`,
    html,
    emailType: 'admin_damage_report_notification',
  });
}


/**
 * Send Quote Request to Admin
 * Notifies admin when a customer requests a quote
 */
export async function sendQuoteRequestToAdmin(data: {
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  companyName?: string;
  productName: string;
  startDate?: string;
  rentalDays: number;
  rentalType: string;
  estimatedTotal: number;
  message?: string;
}) {
  const content = `
    <h2 style="color: #1e3a8a; margin: 0 0 16px 0;">📋 New Rental Quote Request</h2>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">A customer has requested a rental quote.</p>
    
    <h3 style="color: #1e3a8a; margin: 24px 0 12px 0;">Customer Information</h3>
    <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb; width: 150px;"><strong>Name:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${data.customerName}</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Email:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;"><a href="mailto:${data.customerEmail}" style="color: #1e3a8a;">${data.customerEmail}</a></td></tr>
      ${data.customerPhone ? `<tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Phone:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;"><a href="tel:${data.customerPhone}" style="color: #1e3a8a;">${data.customerPhone}</a></td></tr>` : ''}
      ${data.companyName ? `<tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Company:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${data.companyName}</td></tr>` : ''}
    </table>
    
    <h3 style="color: #1e3a8a; margin: 24px 0 12px 0;">Rental Details</h3>
    <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb; width: 150px;"><strong>Product:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${data.productName}</td></tr>
      ${data.startDate ? `<tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Start Date:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${new Date(data.startDate).toLocaleDateString()}</td></tr>` : ''}
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Duration:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${data.rentalDays} days (${data.rentalType} rate)</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Estimated Total:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;"><strong>$${data.estimatedTotal.toFixed(2)}</strong></td></tr>
    </table>
    
    ${data.message ? `<h3 style="color: #1e3a8a; margin: 24px 0 12px 0;">Customer Message</h3><p style="background: #f3f4f6; padding: 16px; border-radius: 8px; color: #374151;">${data.message}</p>` : ''}
    
    <p style="color: #374151; font-size: 15px; line-height: 1.6;"><strong>Action Required:</strong> Please review this quote request and respond to the customer.</p>
  `;
  const html = wrapEmailContent(content);

  try {
    const transport = getTransporter();
    await transport.sendMail({
      from: FROM_EMAIL,
      to: COMPANY_INFO.emails.admin,
      subject: `📋 New Quote Request - ${data.productName} - ${data.customerName}`,
      html,
      text: html.replace(/<[^>]*>/g, ''),
    });
    return true;
  } catch (error) {
    console.error('Failed to send quote request email to admin:', error);
    return false;
  }
}

/**
 * Send Quote Confirmation to Customer
 * Confirms to customer that their quote request was received
 */
export async function sendQuoteConfirmationToCustomer(data: {
  customerName: string;
  customerEmail: string;
  productName: string;
  startDate?: string;
  rentalDays: number;
  rentalType: string;
  estimatedTotal: number;
}) {
  const content = `
    <h2 style="color: #059669; margin: 0 0 16px 0;">✓ Thank You for Your Quote Request!</h2>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Dear ${data.customerName},</p>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">We have received your rental quote request and will get back to you shortly.</p>
    
    <h3 style="color: #1e3a8a; margin: 24px 0 12px 0;">Quote Summary</h3>
    <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb; width: 150px;"><strong>Product:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${data.productName}</td></tr>
      ${data.startDate ? `<tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Start Date:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${new Date(data.startDate).toLocaleDateString()}</td></tr>` : ''}
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Duration:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;">${data.rentalDays} days (${data.rentalType} rate)</td></tr>
      <tr><td style="padding: 12px; border: 1px solid #e5e7eb; background: #f9fafb;"><strong>Estimated Total:</strong></td><td style="padding: 12px; border: 1px solid #e5e7eb;"><strong>$${data.estimatedTotal.toFixed(2)}</strong></td></tr>
    </table>
    
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">Our team will review your request and contact you within 1-2 business days with a detailed quote.</p>
    <p style="color: #374151; font-size: 15px; line-height: 1.6;">If you have any questions in the meantime, please don't hesitate to contact us.</p>
  `;
  const html = wrapEmailContent(content);

  try {
    const transport = getTransporter();
    await transport.sendMail({
      from: FROM_EMAIL,
      to: data.customerEmail,
      subject: `Quote Request Received - ${data.productName}`,
      html,
      text: html.replace(/<[^>]*>/g, ''),
    });
    return true;
  } catch (error) {
    console.error('Failed to send quote confirmation email to customer:', error);
    return false;
  }
}

/**
 * Send Inquiry Response to Customer
 * Sends admin's response to a rental inquiry
 */
export async function sendInquiryResponse(data: {
  customerName: string;
  customerEmail: string;
  message: string;
}) {
  const html = `<h2>Response to Your Rental Inquiry</h2>
<p>Dear ${data.customerName},</p>

<div style="background:#f5f5f5;padding:20px;border-radius:4px;margin:20px 0;">
${data.message.replace(/\n/g, '<br>')}
</div>

<p>If you have any further questions, please don't hesitate to reply to this email.</p>

<p>Best regards,<br>${COMPANY_INFO.name}</p>`;

  try {
    const transport = getTransporter();
    await transport.sendMail({
      from: FROM_EMAIL,
      to: data.customerEmail,
      replyTo: COMPANY_INFO.emails.admin,
      subject: `Re: Your Rental Inquiry - ${COMPANY_INFO.name}`,
      html,
      text: html.replace(/<[^>]*>/g, ''),
    });
    return true;
  } catch (error) {
    console.error('Failed to send inquiry response email:', error);
    return false;
  }
}
