/**
 * RMA Email Notifications
 * Handles all email communications for the RMA workflow
 */

import { sendEmail } from './smtp-email';
import { COMPANY_INFO } from '../shared/constants';
import * as db from './db';

/**
 * Generate HTML email template for RMA emails
 */
function generateRMAEmailHTML(content: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%); color: white; padding: 30px 20px; text-align: center; }
    .content { background: #ffffff; padding: 30px 20px; }
    .footer { background: #f3f4f6; padding: 20px; text-align: center; font-size: 12px; color: #6b7280; }
    .button { display: inline-block; background: #1e40af; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
    .rma-box { background: #f9fafb; padding: 15px; border-left: 4px solid #f59e0b; margin: 20px 0; }
    .warning-box { background: #fef3c7; padding: 15px; border-left: 4px solid #f59e0b; margin: 20px 0; }
    .success-box { background: #d1fae5; padding: 15px; border-left: 4px solid #10b981; margin: 20px 0; }
    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    th, td { padding: 10px; text-align: left; border-bottom: 1px solid #e5e7eb; }
    th { background: #f3f4f6; font-weight: bold; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin: 0;">Sports Radar Ltd</h1>
      <p style="margin: 5px 0 0 0;">RMA Service Department</p>
    </div>
    <div class="content">
      ${content}
    </div>
    <div class="footer">
      <p><strong>Sports Radar Ltd - Service Department</strong></p>
      <p>${COMPANY_INFO.address.street}, ${COMPANY_INFO.address.city}, ${COMPANY_INFO.address.state} ${COMPANY_INFO.address.zip}</p>
      <p>Phone: ${COMPANY_INFO.phone} | Email: ${COMPANY_INFO.email}</p>
      <p style="margin-top: 15px; font-size: 11px;">This is an automated message from our RMA system.</p>
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Log email to database
 */
async function logRmaEmail(rmaId: number, emailType: string, recipientEmail: string, subject: string, success: boolean): Promise<void> {
  try {
    await db.logRmaEmail({
      rmaId,
      emailType,
      recipientEmail,
      subject,
      sentAt: new Date(),
      status: success ? 'sent' : 'failed',
    });
  } catch (error) {
    console.error('Failed to log RMA email:', error);
  }
}

/**
 * Send RMA Confirmation Email
 * Sent when customer submits an RMA request
 */
export async function sendRmaConfirmationEmail(data: {
  rmaId: number;
  rmaNumber: string;
  customerEmail: string;
  customerName: string;
  items: Array<{ modelNumber: string; problemDescription: string }>;
}): Promise<boolean> {
  const itemsHTML = data.items.map(item => `
    <tr>
      <td>${item.modelNumber}</td>
      <td>${item.problemDescription}</td>
    </tr>
  `).join('');

  const content = `
    <h2>RMA Request Received</h2>
    <p>Dear ${data.customerName},</p>
    <p>Thank you for submitting your Return Merchandise Authorization (RMA) request. We have received your request and will review it shortly.</p>
    
    <div class="rma-box">
      <h3 style="margin-top: 0; color: #f59e0b;">RMA Number: ${data.rmaNumber}</h3>
      <p><strong>Important:</strong> Please write this RMA number on the outside of your shipping box when returning items.</p>
    </div>
    
    <h4>Items Submitted for Return/Repair:</h4>
    <table>
      <thead>
        <tr>
          <th>Model Number</th>
          <th>Problem Description</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHTML}
      </tbody>
    </table>
    
    <h4>Next Steps:</h4>
    <ol>
      <li>Download and print your RMA form from our website</li>
      <li>Include the form inside your package</li>
      <li>Write <strong>${data.rmaNumber}</strong> on the outside of the box</li>
      <li>Ship to: ${COMPANY_INFO.name}, ATTN: RMA Department, ${COMPANY_INFO.address.street}, ${COMPANY_INFO.address.city}, ${COMPANY_INFO.address.state} ${COMPANY_INFO.address.zip}</li>
    </ol>
    
    <p>You can check the status of your RMA at any time by visiting our website and entering your RMA number.</p>
    
    <p>Thank you for choosing Sports Radar Ltd!</p>
  `;

  const html = generateRMAEmailHTML(content);
  const subject = `RMA Request Confirmed - ${data.rmaNumber}`;
  
  const success = await sendEmail({
    to: data.customerEmail,
    subject,
    html,
    emailType: 'rma_confirmation',
  });
  
  await logRmaEmail(data.rmaId, 'confirmation', data.customerEmail, subject, success);
  return success;
}

/**
 * Send RMA Received Email
 * Sent when we receive the returned items
 */
export async function sendRmaReceivedEmail(data: {
  rmaId: number;
  rmaNumber: string;
  customerEmail: string;
  customerName: string;
}): Promise<boolean> {
  const content = `
    <h2>RMA Package Received</h2>
    <p>Dear ${data.customerName},</p>
    <p>We have received your returned items for RMA <strong>${data.rmaNumber}</strong>.</p>
    
    <div class="success-box">
      <p style="margin: 0;"><strong>Status:</strong> Your items are now being evaluated by our service department.</p>
    </div>
    
    <p>Our technicians will inspect your items and determine if the repair is covered under warranty. You will receive another email once the evaluation is complete.</p>
    
    <p><strong>Typical evaluation time:</strong> 2-3 business days</p>
    
    <p>If you have any questions, please reference your RMA number: <strong>${data.rmaNumber}</strong></p>
    
    <p>Thank you for your patience!</p>
  `;

  const html = generateRMAEmailHTML(content);
  const subject = `RMA Package Received - ${data.rmaNumber}`;
  
  const success = await sendEmail({
    to: data.customerEmail,
    subject,
    html,
    emailType: 'rma_received',
  });
  
  await logRmaEmail(data.rmaId, 'received', data.customerEmail, subject, success);
  return success;
}

/**
 * Send RMA Evaluation Complete Email (Warranty Covered)
 * Sent when repair is covered under warranty
 */
export async function sendRmaWarrantyApprovedEmail(data: {
  rmaId: number;
  rmaNumber: string;
  customerEmail: string;
  customerName: string;
  diagnosisNotes?: string;
  estimatedRepairDays?: number;
}): Promise<boolean> {
  const content = `
    <h2>RMA Evaluation Complete - Warranty Approved</h2>
    <p>Dear ${data.customerName},</p>
    <p>Great news! We have completed the evaluation of your RMA <strong>${data.rmaNumber}</strong> and the repair is <strong>covered under warranty</strong>.</p>
    
    <div class="success-box">
      <p style="margin: 0;"><strong>Warranty Status:</strong> COVERED - No charges will apply</p>
    </div>
    
    ${data.diagnosisNotes ? `
    <h4>Diagnosis:</h4>
    <p>${data.diagnosisNotes}</p>
    ` : ''}
    
    <p>Our technicians will proceed with the repair. Once completed, we will ship your repaired item(s) back to you.</p>
    
    <p><strong>Estimated repair time:</strong> ${data.estimatedRepairDays || 5-7} business days</p>
    
    <p>You will receive tracking information once your repaired items ship.</p>
    
    <p>Thank you for choosing Sports Radar Ltd!</p>
  `;

  const html = generateRMAEmailHTML(content);
  const subject = `RMA Warranty Approved - ${data.rmaNumber}`;
  
  const success = await sendEmail({
    to: data.customerEmail,
    subject,
    html,
    emailType: 'rma_warranty_approved',
  });
  
  await logRmaEmail(data.rmaId, 'warranty_approved', data.customerEmail, subject, success);
  return success;
}

/**
 * Send RMA Payment Required Email
 * Sent when repair is not covered under warranty
 */
export async function sendRmaPaymentRequiredEmail(data: {
  rmaId: number;
  rmaNumber: string;
  customerEmail: string;
  customerName: string;
  diagnosisNotes?: string;
  charges: Array<{ description: string; quantity: number; unitPrice: number; totalPrice: number }>;
  totalCharges: number;
  paymentUrl: string;
}): Promise<boolean> {
  const chargesHTML = data.charges.map(charge => `
    <tr>
      <td>${charge.description}</td>
      <td style="text-align: center;">${charge.quantity}</td>
      <td style="text-align: right;">$${charge.unitPrice.toFixed(2)}</td>
      <td style="text-align: right;">$${charge.totalPrice.toFixed(2)}</td>
    </tr>
  `).join('');

  const content = `
    <h2>RMA Evaluation Complete - Payment Required</h2>
    <p>Dear ${data.customerName},</p>
    <p>We have completed the evaluation of your RMA <strong>${data.rmaNumber}</strong>. Unfortunately, the repair is <strong>not covered under warranty</strong>.</p>
    
    <div class="warning-box">
      <p style="margin: 0;"><strong>Warranty Status:</strong> NOT COVERED - Payment required to proceed</p>
    </div>
    
    ${data.diagnosisNotes ? `
    <h4>Diagnosis:</h4>
    <p>${data.diagnosisNotes}</p>
    ` : ''}
    
    <h4>Repair Charges:</h4>
    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th style="text-align: center;">Qty</th>
          <th style="text-align: right;">Unit Price</th>
          <th style="text-align: right;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${chargesHTML}
        <tr style="border-top: 2px solid #1e40af; font-size: 16px;">
          <td colspan="3"><strong>Total Due</strong></td>
          <td style="text-align: right;"><strong>$${data.totalCharges.toFixed(2)}</strong></td>
        </tr>
      </tbody>
    </table>
    
    <p>Please click the button below to pay for your repair:</p>
    
    <p style="text-align: center;">
      <a href="${data.paymentUrl}" class="button" style="color: white;">Pay Now - $${data.totalCharges.toFixed(2)}</a>
    </p>
    
    <p><strong>Note:</strong> Repairs carry a 90-day warranty from the date of completion.</p>
    
    <p>If you have any questions about the charges, please contact us at ${COMPANY_INFO.phone} or ${COMPANY_INFO.email}.</p>
  `;

  const html = generateRMAEmailHTML(content);
  const subject = `RMA Payment Required - ${data.rmaNumber}`;
  
  const success = await sendEmail({
    to: data.customerEmail,
    subject,
    html,
    emailType: 'rma_payment_required',
  });
  
  await logRmaEmail(data.rmaId, 'payment_required', data.customerEmail, subject, success);
  return success;
}

/**
 * Send RMA Payment Received Email
 * Sent when customer pays for repair
 */
export async function sendRmaPaymentReceivedEmail(data: {
  rmaId: number;
  rmaNumber: string;
  customerEmail: string;
  customerName: string;
  amountPaid: number;
}): Promise<boolean> {
  const content = `
    <h2>Payment Received</h2>
    <p>Dear ${data.customerName},</p>
    <p>Thank you! We have received your payment of <strong>$${data.amountPaid.toFixed(2)}</strong> for RMA <strong>${data.rmaNumber}</strong>.</p>
    
    <div class="success-box">
      <p style="margin: 0;"><strong>Payment Status:</strong> PAID - Your repair will now proceed</p>
    </div>
    
    <p>Our technicians will complete the repair and ship your item(s) back to you. You will receive tracking information once your repaired items ship.</p>
    
    <p><strong>Estimated completion:</strong> 5-7 business days</p>
    
    <p>Thank you for choosing Sports Radar Ltd!</p>
  `;

  const html = generateRMAEmailHTML(content);
  const subject = `RMA Payment Received - ${data.rmaNumber}`;
  
  const success = await sendEmail({
    to: data.customerEmail,
    subject,
    html,
    emailType: 'rma_payment_received',
  });
  
  await logRmaEmail(data.rmaId, 'payment_received', data.customerEmail, subject, success);
  return success;
}

/**
 * Send RMA Shipped Email
 * Sent when repaired items are shipped back
 */
export async function sendRmaShippedEmail(data: {
  rmaId: number;
  rmaNumber: string;
  customerEmail: string;
  customerName: string;
  trackingNumbers: Array<{ trackingNumber: string; carrier: string }>;
}): Promise<boolean> {
  const trackingHTML = data.trackingNumbers.map(t => `
    <p><strong>${t.carrier}:</strong> ${t.trackingNumber}</p>
  `).join('');

  const content = `
    <h2>Your Repaired Items Have Shipped!</h2>
    <p>Dear ${data.customerName},</p>
    <p>Great news! Your repaired items for RMA <strong>${data.rmaNumber}</strong> have been shipped.</p>
    
    <div class="success-box">
      <h4 style="margin-top: 0;">Tracking Information:</h4>
      ${trackingHTML}
    </div>
    
    <p><strong>Repair Warranty:</strong> Your repair is covered by a 90-day warranty from today's date.</p>
    
    <p>If you have any questions or concerns about your repair, please don't hesitate to contact us.</p>
    
    <p>Thank you for choosing Sports Radar Ltd!</p>
  `;

  const html = generateRMAEmailHTML(content);
  const subject = `RMA Shipped - ${data.rmaNumber}`;
  
  const success = await sendEmail({
    to: data.customerEmail,
    subject,
    html,
    emailType: 'rma_shipped',
  });
  
  await logRmaEmail(data.rmaId, 'shipped', data.customerEmail, subject, success);
  return success;
}

/**
 * Send RMA Delivered Email
 * Sent when tracking shows delivery
 */
export async function sendRmaDeliveredEmail(data: {
  rmaId: number;
  rmaNumber: string;
  customerEmail: string;
  customerName: string;
}): Promise<boolean> {
  const content = `
    <h2>Your Repaired Items Have Been Delivered!</h2>
    <p>Dear ${data.customerName},</p>
    <p>Your repaired items for RMA <strong>${data.rmaNumber}</strong> have been delivered.</p>
    
    <div class="success-box">
      <p style="margin: 0;"><strong>Status:</strong> DELIVERED</p>
    </div>
    
    <p><strong>Important Reminders:</strong></p>
    <ul>
      <li>Your repair is covered by a 90-day warranty</li>
      <li>Please inspect your items upon receipt</li>
      <li>Contact us immediately if you notice any issues</li>
    </ul>
    
    <p>Thank you for your business! We hope you're satisfied with our service.</p>
    
    <p>If you have a moment, we'd appreciate your feedback on our repair service.</p>
  `;

  const html = generateRMAEmailHTML(content);
  const subject = `RMA Delivered - ${data.rmaNumber}`;
  
  const success = await sendEmail({
    to: data.customerEmail,
    subject,
    html,
    emailType: 'rma_delivered',
  });
  
  await logRmaEmail(data.rmaId, 'delivered', data.customerEmail, subject, success);
  return success;
}

/**
 * Send Admin RMA Notification
 * Sent to admin when new RMA is submitted
 */
export async function sendAdminRmaNotification(data: {
  rmaId: number;
  rmaNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  items: Array<{ modelNumber: string; problemDescription: string }>;
}): Promise<boolean> {
  const itemsHTML = data.items.map(item => `
    <tr>
      <td>${item.modelNumber}</td>
      <td>${item.problemDescription}</td>
    </tr>
  `).join('');

  const content = `
    <h2 style="color: #f59e0b;">🔧 New RMA Request Submitted</h2>
    
    <div class="rma-box">
      <h3 style="margin-top: 0;">RMA Number: ${data.rmaNumber}</h3>
    </div>
    
    <h4>Customer Information:</h4>
    <p>
      <strong>Name:</strong> ${data.customerName}<br>
      <strong>Email:</strong> ${data.customerEmail}<br>
      <strong>Phone:</strong> ${data.customerPhone}
    </p>
    
    <h4>Items for Return/Repair:</h4>
    <table>
      <thead>
        <tr>
          <th>Model Number</th>
          <th>Problem Description</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHTML}
      </tbody>
    </table>
    
    <p style="margin-top: 20px; padding: 15px; background: #fef3c7; border-left: 4px solid #f59e0b;">
      <strong>⚠️ Action Required:</strong> Please process this RMA request in the admin panel.
    </p>
  `;

  const html = generateRMAEmailHTML(content);
  const subject = `🔧 New RMA Request - ${data.rmaNumber}`;
  
  const success = await sendEmail({
    to: COMPANY_INFO.email,
    subject,
    html,
    emailType: 'rma_admin_notification',
  });
  
  await logRmaEmail(data.rmaId, 'admin_notification', COMPANY_INFO.email, subject, success);
  return success;
}


/**
 * Send Item Received Email
 * Sent when admin marks an individual item as received
 */
export async function sendItemReceivedEmail(data: {
  rmaNumber: string;
  customerEmail: string;
  customerName: string;
  itemModelNumber: string;
  condition: 'as_described' | 'different_than_described' | 'damaged_in_shipping';
  conditionNotes?: string;
  allItemsReceived: boolean;
}): Promise<boolean> {
  const conditionText = {
    'as_described': 'The item was received in the condition described in your RMA request.',
    'different_than_described': 'The item condition differs from what was described in your RMA request. Our team will contact you if additional information is needed.',
    'damaged_in_shipping': 'The item appears to have been damaged during shipping. Please contact your shipping carrier to file a claim.',
  };

  const conditionBox = data.condition === 'as_described' 
    ? `<div class="success-box"><p style="margin: 0;">${conditionText[data.condition]}</p></div>`
    : `<div class="warning-box"><p style="margin: 0;">${conditionText[data.condition]}</p></div>`;

  const content = `
    <h2>RMA Item Received</h2>
    <p>Dear ${data.customerName},</p>
    <p>We have received the following item for your RMA <strong>${data.rmaNumber}</strong>:</p>
    
    <div class="rma-box">
      <p style="margin: 0;"><strong>Item:</strong> ${data.itemModelNumber}</p>
    </div>
    
    ${conditionBox}
    
    ${data.conditionNotes ? `
    <p><strong>Notes:</strong> ${data.conditionNotes}</p>
    ` : ''}
    
    ${data.allItemsReceived ? `
    <div class="success-box">
      <p style="margin: 0;"><strong>All items received!</strong> Your RMA is now being processed by our service department.</p>
    </div>
    <p>Our technicians will evaluate your items and determine if the repair is covered under warranty. You will receive another email once the evaluation is complete.</p>
    ` : `
    <p>We are still waiting to receive additional items for this RMA. You will be notified as each item arrives.</p>
    `}
    
    <p>If you have any questions, please reference your RMA number: <strong>${data.rmaNumber}</strong></p>
    
    <p>Thank you for your patience!</p>
  `;

  const html = generateRMAEmailHTML(content);
  const subject = data.allItemsReceived 
    ? `All RMA Items Received - ${data.rmaNumber}` 
    : `RMA Item Received - ${data.rmaNumber}`;
  
  const success = await sendEmail({
    to: data.customerEmail,
    subject,
    html,
    emailType: 'rma_item_received',
  });
  
  // Note: We don't have rmaId here, so we skip logging
  // In a production environment, you'd want to pass rmaId and log this
  return success;
}
