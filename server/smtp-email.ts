import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { COMPANY_INFO } from '../shared/constants';
import { getCompanyEmailByPurpose } from './db';

// Email type to sender purpose mapping
export type EmailType = 
  | 'order'           // Order confirmations, shipping, delivery
  | 'rental'          // Rental contracts, reminders, returns
  | 'support'         // Support inquiries, help requests
  | 'admin'           // Admin notifications
  | 'customer'        // Account emails, password reset, 2FA
  | 'marketing'       // Promotional emails
  | 'invoice'         // Invoices and payment receipts
  | 'noreply';        // System notifications

// Map email types to company email purposes
const EMAIL_TYPE_TO_PURPOSE: Record<EmailType, string> = {
  order: 'orders',
  rental: 'rentals',
  support: 'support',
  admin: 'admin',
  customer: 'noreply',
  marketing: 'info',
  invoice: 'orders',
  noreply: 'noreply',
};

// SMTP Configuration for HostGator
const SMTP_CONFIG = {
  host: 'mail.sportsradarltd.com',
  port: 465,
  secure: true, // use SSL
  auth: {
    user: process.env.SMTP_USER || COMPANY_INFO.emails.noreply,
    pass: process.env.SMTP_PASSWORD || '',
  },
};

const DEFAULT_FROM_EMAIL = process.env.SMTP_FROM_EMAIL || COMPANY_INFO.emails.noreply;
const DEFAULT_FROM_NAME = process.env.SMTP_FROM_NAME || COMPANY_INFO.name;

// Create reusable transporter
let transporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (!transporter) {
    transporter = nodemailer.createTransport(SMTP_CONFIG);
  }
  return transporter;
}

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  emailType?: EmailType;
  fromEmail?: string;
  fromName?: string;
  attachments?: Array<{
    filename: string;
    path?: string;
    href?: string;
  }>;
}

/**
 * Get sender email and name based on email type
 */
async function getSenderInfo(emailType?: EmailType, overrideEmail?: string, overrideName?: string): Promise<{ email: string; name: string }> {
  // If explicit override provided, use it
  if (overrideEmail) {
    return {
      email: overrideEmail,
      name: overrideName || DEFAULT_FROM_NAME,
    };
  }

  // If no email type, use default
  if (!emailType) {
    return {
      email: DEFAULT_FROM_EMAIL,
      name: DEFAULT_FROM_NAME,
    };
  }

  // Look up company email by purpose
  const purpose = EMAIL_TYPE_TO_PURPOSE[emailType];
  try {
    const companyEmail = await getCompanyEmailByPurpose(purpose);
    if (companyEmail && companyEmail.isActive) {
      return {
        email: companyEmail.email,
        name: companyEmail.displayName || DEFAULT_FROM_NAME,
      };
    }
  } catch (error) {
    console.warn(`Failed to get company email for purpose ${purpose}:`, error);
  }

  // Fallback to default
  return {
    email: DEFAULT_FROM_EMAIL,
    name: DEFAULT_FROM_NAME,
  };
}

/**
 * Send email via HostGator SMTP with automatic sender selection
 */
export async function sendEmail(options: EmailOptions): Promise<boolean> {
  try {
    const transporter = getTransporter();
    
    // Get sender info based on email type
    const sender = await getSenderInfo(options.emailType, options.fromEmail, options.fromName);
    
    const mailOptions = {
      from: `${sender.name} <${sender.email}>`,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text || options.html.replace(/<[^>]*>/g, ''), // Strip HTML for text version
      attachments: options.attachments?.map(att => ({
        filename: att.filename,
        path: att.href || att.path, // Use href (URL) or path (file path)
      })),
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Email sent successfully via ${sender.email}:`, info.messageId);
    return true;
  } catch (error) {
    console.error('Error sending email:', error);
    return false;
  }
}

/**
 * Send email with specific sender purpose (directly specify company email purpose)
 */
export async function sendEmailWithPurpose(
  options: Omit<EmailOptions, 'emailType'>,
  senderPurpose: string
): Promise<boolean> {
  try {
    const transporter = getTransporter();
    
    // Look up company email by purpose
    let senderEmail = DEFAULT_FROM_EMAIL;
    let senderName = DEFAULT_FROM_NAME;
    
    try {
      const companyEmail = await getCompanyEmailByPurpose(senderPurpose);
      if (companyEmail && companyEmail.isActive) {
        senderEmail = companyEmail.email;
        senderName = companyEmail.displayName || DEFAULT_FROM_NAME;
      }
    } catch (error) {
      console.warn(`Failed to get company email for purpose ${senderPurpose}:`, error);
    }
    
    const mailOptions = {
      from: `${senderName} <${senderEmail}>`,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text || options.html.replace(/<[^>]*>/g, ''),
      attachments: options.attachments?.map(att => ({
        filename: att.filename,
        path: att.href || att.path,
      })),
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Email sent successfully via ${senderEmail} (${senderPurpose}):`, info.messageId);
    return true;
  } catch (error) {
    console.error('Error sending email:', error);
    return false;
  }
}

/**
 * Test SMTP connection
 */
export async function testSMTPConnection(): Promise<boolean> {
  try {
    const transporter = getTransporter();
    await transporter.verify();
    console.log('SMTP connection verified successfully');
    return true;
  } catch (error) {
    console.error('SMTP connection failed:', error);
    return false;
  }
}

/**
 * Get all available sender emails with their purposes
 */
export async function getAvailableSenders(): Promise<Array<{ purpose: string; email: string; displayName: string }>> {
  const { getAllCompanyEmails } = await import('./db');
  try {
    const emails = await getAllCompanyEmails();
    return emails
      .filter(e => e.isActive)
      .map(e => ({
        purpose: e.purpose,
        email: e.email,
        displayName: e.displayName || COMPANY_INFO.name,
      }));
  } catch (error) {
    console.error('Failed to get available senders:', error);
    return [{
      purpose: 'default',
      email: DEFAULT_FROM_EMAIL,
      displayName: DEFAULT_FROM_NAME,
    }];
  }
}
