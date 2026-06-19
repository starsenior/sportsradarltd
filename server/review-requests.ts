import { nanoid } from 'nanoid';
import * as db from './db';
import { sendMarketingEmail } from './email.ts';

/**
 * Process automated review requests for eligible customers
 * Called by cron job for orders delivered exactly 14 days ago
 */
export async function processAutomatedReviewRequests(params: {
  customerId: number;
  customerEmail: string;
  customerName: string;
  orderNumber: string;
}) {
  const { customerId, customerEmail, customerName, orderNumber } = params;
  
  // Get site settings for discount percentage
  const settings = await db.getSiteSettings();
  const discountPercent = settings?.reviewDiscountPercent || 15;
  
  // Generate unique discount code
  const uniqueCode = nanoid(8).toUpperCase();
  const discountCode = `REVIEW${discountPercent}-${uniqueCode}`;
  
  // Set expiration to 30 days from now
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);
  
  // Update customer with discount code
  await db.updateCustomerReviewDiscount(customerId, {
    reviewDiscountCode: discountCode,
    reviewDiscountExpiresAt: expiresAt,
    reviewRequestSent: new Date(),
  });
  
  // Send review request email
  await sendReviewRequestEmail({
    customerEmail,
    customerName,
    orderNumber,
    discountCode,
    discountPercent,
    expiresAt,
  });
  
  console.log(`Review request sent to ${customerEmail} with code ${discountCode}`);
}

/**
 * Send review request email with discount code
 */
async function sendReviewRequestEmail(params: {
  customerEmail: string;
  customerName: string;
  orderNumber: string;
  discountCode: string;
  discountPercent: number;
  expiresAt: Date;
}) {
  const { customerEmail, customerName, orderNumber, discountCode, discountPercent, expiresAt } = params;
  
  const expiryDateStr = expiresAt.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  
  const subject = `How was your experience with Sports Radar Ltd?`;
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #1e40af; color: white; padding: 20px; text-align: center; }
        .content { padding: 30px 20px; background: #f9fafb; }
        .discount-box { background: #fef3c7; border: 2px solid #f59e0b; padding: 20px; margin: 20px 0; text-align: center; border-radius: 8px; }
        .discount-code { font-size: 24px; font-weight: bold; color: #1e40af; letter-spacing: 2px; margin: 10px 0; }
        .button { display: inline-block; background: #1e40af; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>We'd Love Your Feedback!</h1>
        </div>
        
        <div class="content">
          <p>Hi ${customerName},</p>
          
          <p>Thank you for being a valued customer of Sports Radar Ltd! ${orderNumber.startsWith('IMPORTED-') ? 'We hope you\'re enjoying your equipment.' : `We hope you're enjoying your recent order (${orderNumber})!`}</p>
          
          <p>We'd really appreciate it if you could take a moment to share your experience with us. Your feedback helps us improve and helps other customers make informed decisions.</p>
          
          <div class="discount-box">
            <h2 style="margin-top: 0;">Leave a Review, Get ${discountPercent}% Off!</h2>
            <p>As a thank you for sharing your feedback, we're giving you an exclusive discount code:</p>
            <div class="discount-code">${discountCode}</div>
            <p style="margin-bottom: 0;">Valid until ${expiryDateStr}</p>
          </div>
          
          <p style="text-align: center;">
            <a href="https://www.sportsradarltd.com/account" class="button">Leave a Review</a>
          </p>
          
          <p><strong>How to use your discount:</strong></p>
          <ol>
            <li>Click the button above to leave your review</li>
            <li>Use code <strong>${discountCode}</strong> at checkout on your next order</li>
            <li>Save ${discountPercent}% on your purchase!</li>
          </ol>
          
          <p>Your honest feedback is incredibly valuable to us and the Sports Radar community. Whether you had a great experience or encountered any issues, we want to hear from you!</p>
          
          <p>Best regards,<br>
          The Sports Radar Ltd Team</p>
        </div>
        
        <div class="footer">
          <p>Sports Radar Ltd - Professional Speed Measurement Systems<br>
          Accurate, rugged, USA-based radar systems since 1991</p>
        </div>
      </div>
    </body>
    </html>
  `;
  
  await sendMarketingEmail({
    recipients: [customerEmail],
    subject,
    message: `Hi ${customerName},\n\nThank you for being a valued customer of Sports Radar Ltd! ${orderNumber.startsWith('IMPORTED-') ? 'We hope you\'re enjoying your equipment.' : `We hope you're enjoying your recent order (${orderNumber})!`}\n\nWe'd really appreciate it if you could take a moment to share your experience with us. Your feedback helps us improve and helps other customers make informed decisions.\n\nAs a thank you for sharing your feedback, we're giving you an exclusive discount code: ${discountCode}\n\nValid until ${expiryDateStr}\n\nYour honest feedback is incredibly valuable to us and the Sports Radar community. Whether you had a great experience or encountered any issues, we want to hear from you!\n\nBest regards,\nThe Sports Radar Ltd Team`,
    promoCode: discountCode,
  });
}
