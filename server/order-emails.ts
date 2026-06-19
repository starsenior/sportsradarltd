import { sendEmail } from "./smtp-email";

import { COMPANY_INFO } from '../shared/constants';

interface CancellationEmailData {
  customerEmail: string;
  customerName: string;
  orderNumber: string;
  cancelledItems: Array<{
    productName: string;
    quantity: number;
    price: number;
  }>;
  refundAmount: number;
  reason: string;
}

/**
 * Send cancellation notification email to customer and admin
 */
export async function sendCancellationEmail(data: CancellationEmailData) {
  const {
    customerEmail,
    customerName,
    orderNumber,
    cancelledItems,
    refundAmount,
    reason,
  } = data;

  const itemsList = cancelledItems
    .map(
      (item) =>
        `<li>${item.quantity}x ${item.productName} - $${item.price.toFixed(2)}</li>`
    )
    .join("");

  const isFullCancellation = cancelledItems.length > 1 || cancelledItems[0].quantity > 0;
  const subject = isFullCancellation
    ? `Order Cancellation - ${orderNumber}`
    : `Item Cancelled from Order ${orderNumber}`;

  // Email to customer
  const customerEmailContent = `
    <html>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #d32f2f;">Order Cancellation Notice</h2>
          
          <p>Dear ${customerName},</p>
          
          <p>We're writing to confirm that ${isFullCancellation ? 'your order has been cancelled' : 'an item from your order has been cancelled'}.</p>
          
          <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <p style="margin: 5px 0;"><strong>Order Number:</strong> ${orderNumber}</p>
            <p style="margin: 5px 0;"><strong>Cancellation Reason:</strong> ${reason}</p>
          </div>
          
          <h3>Cancelled Item(s):</h3>
          <ul style="list-style-type: none; padding: 0;">
            ${itemsList}
          </ul>
          
          ${refundAmount > 0 ? `
          <div style="background-color: #e8f5e9; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <p style="margin: 5px 0;"><strong>Refund Amount:</strong> $${refundAmount.toFixed(2)}</p>
            <p style="margin: 5px 0; font-size: 14px;">The refund will be processed to your original payment method within 5-10 business days.</p>
          </div>
          ` : `
          <div style="background-color: #fff3e0; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <p style="margin: 5px 0;">No refund is required as payment had not been processed.</p>
          </div>
          `}
          
          <p>If you have any questions about this cancellation, please don't hesitate to contact us.</p>
          
          <p>Best regards,<br>
          ${COMPANY_INFO.name}<br>
          <a href="mailto:${COMPANY_INFO.emails.noreply}">${COMPANY_INFO.emails.noreply}</a></p>
        </div>
      </body>
    </html>
  `;

  await sendEmail({
    to: customerEmail,
    subject,
    html: customerEmailContent,
  });

  // Email to admin
  const adminEmail = COMPANY_INFO.emails.admin;
  const adminEmailContent = `
    <html>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #d32f2f;">Order Cancellation Alert</h2>
          
          <p>${isFullCancellation ? 'An order has been cancelled' : 'An item has been cancelled from an order'}.</p>
          
          <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <p style="margin: 5px 0;"><strong>Order Number:</strong> ${orderNumber}</p>
            <p style="margin: 5px 0;"><strong>Customer:</strong> ${customerName} (${customerEmail})</p>
            <p style="margin: 5px 0;"><strong>Reason:</strong> ${reason}</p>
            <p style="margin: 5px 0;"><strong>Refund Amount:</strong> $${refundAmount.toFixed(2)}</p>
          </div>
          
          <h3>Cancelled Item(s):</h3>
          <ul>
            ${itemsList}
          </ul>
          
          <p>Please review this cancellation in the admin panel.</p>
        </div>
      </body>
    </html>
  `;

  await sendEmail({
    to: adminEmail,
    subject: `[Admin Alert] ${subject}`,
    html: adminEmailContent,
  });
}


interface LabelReplacementEmailData {
  customerEmail: string;
  customerName: string;
  orderNumber: string;
  oldTrackingNumber: string;
  newTrackingNumber: string;
  trackingCarrier: string;
  trackingUrl: string;
}

/**
 * Send label replacement notification email to customer
 * Used when a shipping label needs to be voided and replaced with a new one
 */
export async function sendLabelReplacementEmail(data: LabelReplacementEmailData) {
  const {
    customerEmail,
    customerName,
    orderNumber,
    oldTrackingNumber,
    newTrackingNumber,
    trackingCarrier,
    trackingUrl,
  } = data;

  const subject = `Updated Shipping Information - Order ${orderNumber}`;

  const customerEmailContent = `
    <html>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #1976d2;">Updated Shipping Information</h2>
          
          <p>Dear ${customerName},</p>
          
          <p>We apologize for any inconvenience, but we needed to replace the shipping label for your order. 
          Please disregard any previous tracking information you may have received.</p>
          
          <div style="background-color: #e3f2fd; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #1565c0;">New Tracking Information</h3>
            <p style="margin: 10px 0;"><strong>Order Number:</strong> ${orderNumber}</p>
            <p style="margin: 10px 0;"><strong>Carrier:</strong> ${trackingCarrier}</p>
            <p style="margin: 10px 0;"><strong>New Tracking Number:</strong> ${newTrackingNumber}</p>
            <p style="margin: 15px 0;">
              <a href="${trackingUrl}" 
                 style="display: inline-block; background-color: #1976d2; color: white; padding: 12px 24px; 
                        text-decoration: none; border-radius: 5px; font-weight: bold;">
                Track Your Package
              </a>
            </p>
          </div>
          
          ${oldTrackingNumber ? `
          <div style="background-color: #ffebee; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <p style="margin: 5px 0; color: #c62828;"><strong>Previous Tracking (No Longer Valid):</strong></p>
            <p style="margin: 5px 0; text-decoration: line-through; color: #999;">${oldTrackingNumber}</p>
          </div>
          ` : ''}
          
          <p>Your package is on its way! You will receive automatic updates as your shipment progresses.</p>
          
          <p>If you have any questions about your shipment, please don't hesitate to contact us.</p>
          
          <p>Thank you for your patience and understanding.</p>
          
          <p>Best regards,<br>
          ${COMPANY_INFO.name}<br>
          Phone: ${COMPANY_INFO.phone}<br>
          <a href="mailto:${COMPANY_INFO.emails.support}">${COMPANY_INFO.emails.support}</a></p>
        </div>
      </body>
    </html>
  `;

  await sendEmail({
    to: customerEmail,
    subject,
    html: customerEmailContent,
  });

  // Also notify admin about the label replacement
  const adminEmail = COMPANY_INFO.emails.admin;
  const adminEmailContent = `
    <html>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #ff9800;">Shipping Label Replaced</h2>
          
          <p>A shipping label has been voided and replaced for an order.</p>
          
          <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <p style="margin: 5px 0;"><strong>Order Number:</strong> ${orderNumber}</p>
            <p style="margin: 5px 0;"><strong>Customer:</strong> ${customerName} (${customerEmail})</p>
            <p style="margin: 5px 0;"><strong>Carrier:</strong> ${trackingCarrier}</p>
            <p style="margin: 5px 0; color: #c62828;"><strong>Old Tracking:</strong> <span style="text-decoration: line-through;">${oldTrackingNumber || 'N/A'}</span></p>
            <p style="margin: 5px 0; color: #2e7d32;"><strong>New Tracking:</strong> ${newTrackingNumber}</p>
          </div>
          
          <p>A refund request has been submitted for the voided label.</p>
          <p>The customer has been notified of the updated tracking information.</p>
        </div>
      </body>
    </html>
  `;

  await sendEmail({
    to: adminEmail,
    subject: `[Admin Alert] Label Replaced - Order ${orderNumber}`,
    html: adminEmailContent,
  });
}
