/**
 * Email Templates Seed Script
 * Pre-populates all email templates for Sports Radar Ltd business operations
 */

import { getDb } from './db';
import { emailTemplates } from '../drizzle/schema';
import { eq } from 'drizzle-orm';
import { COMPANY_INFO } from '../shared/constants';

// Use company phone from constants
const PHONE = COMPANY_INFO.phoneFormatted;

export const ALL_EMAIL_TEMPLATES = [
  // ============================================================================
  // ORDER EMAILS
  // ============================================================================
  {
    templateId: "order_confirmation",
    name: "Order Confirmation",
    description: "Sent to customers immediately after placing an order",
    category: "order",
    subject: "Order Confirmation #{{orderNumber}} - Sports Radar Ltd",
    senderPurpose: "orders",
    variables: JSON.stringify(["customerName", "orderNumber", "orderDate", "items", "subtotal", "shipping", "tax", "total", "shippingAddress", "billingAddress", "paymentMethod"]),
    bodyHtml: `<h2>Thank You for Your Order!</h2>
<p>Dear {{customerName}},</p>
<p>We've received your order and it's being processed. You'll receive another email when your order ships.</p>

<div class="order-details">
  <h3>Order #{{orderNumber}}</h3>
  <p><strong>Order Date:</strong> {{orderDate}}</p>
  
  <h4>Items Ordered:</h4>
  {{items}}
  
  <div class="order-summary">
    <p><strong>Subtotal:</strong> {{subtotal}}</p>
    <p><strong>Shipping:</strong> {{shipping}}</p>
    <p><strong>Tax:</strong> {{tax}}</p>
    <p class="total"><strong>Total:</strong> {{total}}</p>
  </div>
  
  <h4>Shipping Address:</h4>
  <p>{{shippingAddress}}</p>
  
  <h4>Billing Address:</h4>
  <p>{{billingAddress}}</p>
  
  <p><strong>Payment Method:</strong> {{paymentMethod}}</p>
</div>

<div class="highlight-box info">
  <p><strong>What's Next?</strong></p>
  <p>We'll send you a shipping confirmation email with tracking information once your order ships. Most orders ship within 1-2 business days.</p>
</div>

<p>If you have any questions about your order, please contact us at info@sportsradarltd.com or call ${PHONE}.</p>
<p>Thank you for choosing Sports Radar Ltd!</p>`,
    isActive: true,
  },
  {
    templateId: "order_processing",
    name: "Order Processing",
    description: "Sent when order is being prepared for shipment",
    category: "order",
    subject: "Your Order #{{orderNumber}} is Being Prepared - Sports Radar Ltd",
    senderPurpose: "orders",
    variables: JSON.stringify(["customerName", "orderNumber", "items", "estimatedShipDate"]),
    bodyHtml: `<h2>Your Order is Being Prepared!</h2>
<p>Dear {{customerName}},</p>
<p>Great news! Your order <strong>#{{orderNumber}}</strong> is now being prepared for shipment.</p>

<div class="order-details">
  <h3>Order Items:</h3>
  {{items}}
  
  <p><strong>Estimated Ship Date:</strong> {{estimatedShipDate}}</p>
</div>

<p>You'll receive another email with tracking information once your order ships.</p>
<p>Thank you for your patience!</p>`,
    isActive: true,
  },
  {
    templateId: "order_shipped",
    name: "Order Shipped",
    description: "Sent when an order has been shipped with tracking information",
    category: "order",
    subject: "Your Order Has Shipped! #{{orderNumber}} - Sports Radar Ltd",
    senderPurpose: "orders",
    variables: JSON.stringify(["customerName", "orderNumber", "trackingNumber", "trackingCarrier", "trackingUrl", "estimatedDelivery", "items", "shippingAddress"]),
    bodyHtml: `<h2>Your Order Has Shipped!</h2>
<p>Dear {{customerName}},</p>
<p>Great news! Your order <strong>#{{orderNumber}}</strong> has been shipped and is on its way to you.</p>

<div class="order-details">
  <h3>Tracking Information</h3>
  <p><strong>Carrier:</strong> {{trackingCarrier}}</p>
  <p><strong>Tracking Number:</strong> {{trackingNumber}}</p>
  <p><strong>Estimated Delivery:</strong> {{estimatedDelivery}}</p>
  
  <div style="text-align: center; margin: 20px 0;">
    <a href="{{trackingUrl}}" class="button">Track Your Package</a>
  </div>
  
  <h4>Items Shipped:</h4>
  {{items}}
  
  <h4>Shipping To:</h4>
  <p>{{shippingAddress}}</p>
</div>

<div class="highlight-box info">
  <p><strong>Delivery Tips:</strong></p>
  <ul>
    <li>Someone should be available to receive the package</li>
    <li>Check with neighbors if you miss delivery</li>
    <li>Contact us immediately if package shows delivered but not received</li>
  </ul>
</div>

<p>Thank you for choosing Sports Radar Ltd!</p>`,
    isActive: true,
  },
  {
    templateId: "order_delivered",
    name: "Order Delivered",
    description: "Sent when an order has been delivered",
    category: "order",
    subject: "Your Order Has Been Delivered! #{{orderNumber}} - Sports Radar Ltd",
    senderPurpose: "orders",
    variables: JSON.stringify(["customerName", "orderNumber", "deliveryDate", "items"]),
    bodyHtml: `<h2>Your Order Has Been Delivered!</h2>
<p>Dear {{customerName}},</p>
<p>Your order <strong>#{{orderNumber}}</strong> has been successfully delivered!</p>

<div class="order-details">
  <p><strong>Delivery Date:</strong> {{deliveryDate}}</p>
  
  <h4>Items Delivered:</h4>
  {{items}}
</div>

<div class="highlight-box success">
  <h3>Register Your Product</h3>
  <p>Don't forget to register your product to activate your warranty and receive important updates, firmware releases, and exclusive offers.</p>
  <a href="https://sportsradarltd.com/product-registration" class="button">Register Now</a>
</div>

<div class="highlight-box info">
  <h3>Need Help Getting Started?</h3>
  <p>Visit our support page for user manuals, quick start guides, and video tutorials.</p>
  <a href="https://sportsradarltd.com/support" class="button secondary">View Support Resources</a>
</div>

<p>If you have any questions or concerns about your order, please don't hesitate to contact us.</p>
<p>Thank you for choosing Sports Radar Ltd!</p>`,
    isActive: true,
  },
  {
    templateId: "order_cancelled",
    name: "Order Cancelled",
    description: "Sent when an order is cancelled",
    category: "order",
    subject: "Order Cancelled - #{{orderNumber}} - Sports Radar Ltd",
    senderPurpose: "orders",
    variables: JSON.stringify(["customerName", "orderNumber", "cancellationReason", "refundAmount", "refundMethod"]),
    bodyHtml: `<h2>Order Cancellation Confirmation</h2>
<p>Dear {{customerName}},</p>
<p>Your order <strong>#{{orderNumber}}</strong> has been cancelled as requested.</p>

<div class="order-details">
  <p><strong>Cancellation Reason:</strong> {{cancellationReason}}</p>
  <p><strong>Refund Amount:</strong> {{refundAmount}}</p>
  <p><strong>Refund Method:</strong> {{refundMethod}}</p>
</div>

<div class="highlight-box info">
  <p>Your refund will be processed within 5-7 business days. The exact timing depends on your payment provider.</p>
</div>

<p>If you have any questions about this cancellation or would like to place a new order, please contact us.</p>
<p>We hope to serve you again soon!</p>`,
    isActive: true,
  },

  // ============================================================================
  // INVOICE EMAILS
  // ============================================================================
  {
    templateId: "invoice_sent",
    name: "Invoice Sent",
    description: "Sent when an invoice is generated and sent to customer",
    category: "order",
    subject: "Invoice #{{invoiceNumber}} from Sports Radar Ltd",
    senderPurpose: "orders",
    variables: JSON.stringify(["customerName", "invoiceNumber", "invoiceDate", "dueDate", "items", "subtotal", "tax", "total", "paymentLink"]),
    bodyHtml: `<h2>Invoice #{{invoiceNumber}}</h2>
<p>Dear {{customerName}},</p>
<p>Please find your invoice details below.</p>

<div class="order-details">
  <p><strong>Invoice Number:</strong> {{invoiceNumber}}</p>
  <p><strong>Invoice Date:</strong> {{invoiceDate}}</p>
  <p><strong>Due Date:</strong> {{dueDate}}</p>
  
  <h4>Items:</h4>
  {{items}}
  
  <div class="order-summary">
    <p><strong>Subtotal:</strong> {{subtotal}}</p>
    <p><strong>Tax:</strong> {{tax}}</p>
    <p class="total"><strong>Total Due:</strong> {{total}}</p>
  </div>
</div>

<div style="text-align: center; margin: 30px 0;">
  <a href="{{paymentLink}}" class="button">Pay Now</a>
</div>

<div class="highlight-box warning">
  <p><strong>Payment Terms:</strong> Payment is due by {{dueDate}}. Late payments may incur additional fees.</p>
</div>

<p>If you have any questions about this invoice, please contact us at info@sportsradarltd.com.</p>
<p>Thank you for your business!</p>`,
    isActive: true,
  },
  {
    templateId: "payment_received",
    name: "Payment Received",
    description: "Sent when payment is received for an order or invoice",
    category: "order",
    subject: "Payment Received - Thank You! - Sports Radar Ltd",
    senderPurpose: "orders",
    variables: JSON.stringify(["customerName", "paymentAmount", "paymentDate", "paymentMethod", "orderNumber", "remainingBalance"]),
    bodyHtml: `<h2>Payment Received - Thank You!</h2>
<p>Dear {{customerName}},</p>
<p>We've received your payment. Thank you!</p>

<div class="order-details">
  <p><strong>Payment Amount:</strong> {{paymentAmount}}</p>
  <p><strong>Payment Date:</strong> {{paymentDate}}</p>
  <p><strong>Payment Method:</strong> {{paymentMethod}}</p>
  <p><strong>Order/Invoice:</strong> {{orderNumber}}</p>
  <p><strong>Remaining Balance:</strong> {{remainingBalance}}</p>
</div>

<p>A receipt has been attached to this email for your records.</p>
<p>Thank you for your business!</p>`,
    isActive: true,
  },
  {
    templateId: "payment_failed",
    name: "Payment Failed",
    description: "Sent when a payment attempt fails",
    category: "order",
    subject: "Payment Failed - Action Required - Sports Radar Ltd",
    senderPurpose: "orders",
    variables: JSON.stringify(["customerName", "orderNumber", "paymentAmount", "failureReason", "retryLink"]),
    bodyHtml: `<h2>Payment Failed</h2>
<p>Dear {{customerName}},</p>
<p>Unfortunately, we were unable to process your payment for order <strong>#{{orderNumber}}</strong>.</p>

<div class="order-details">
  <p><strong>Amount:</strong> {{paymentAmount}}</p>
  <p><strong>Reason:</strong> {{failureReason}}</p>
</div>

<div class="highlight-box warning">
  <p><strong>Action Required:</strong> Please update your payment information or try a different payment method.</p>
</div>

<div style="text-align: center; margin: 30px 0;">
  <a href="{{retryLink}}" class="button">Update Payment</a>
</div>

<p>If you continue to experience issues, please contact us at info@sportsradarltd.com or call ${PHONE}.</p>`,
    isActive: true,
  },

  // ============================================================================
  // RENTAL EMAILS - CONTRACT & CONFIRMATION
  // ============================================================================
  {
    templateId: "rental_contract_confirmation",
    name: "Rental Contract Confirmation",
    description: "Sent when a rental contract is signed and activated",
    category: "rental",
    subject: "Rental Contract Confirmed - #{{contractNumber}} - Sports Radar Ltd",
    senderPurpose: "rentals",
    variables: JSON.stringify(["customerName", "contractNumber", "equipment", "startDate", "endDate", "rentalRate", "depositAmount", "totalAmount", "shippingAddress", "returnInstructions"]),
    bodyHtml: `<h2>Rental Contract Confirmed!</h2>
<p>Dear {{customerName}},</p>
<p>Your rental contract has been confirmed and your equipment is being prepared for shipment.</p>

<div class="order-details">
  <h3>Contract #{{contractNumber}}</h3>
  
  <h4>Equipment:</h4>
  {{equipment}}
  
  <p><strong>Rental Period:</strong> {{startDate}} to {{endDate}}</p>
  <p><strong>Rental Rate:</strong> {{rentalRate}}</p>
  <p><strong>Security Deposit:</strong> {{depositAmount}}</p>
  <p><strong>Total Charged:</strong> {{totalAmount}}</p>
  
  <h4>Shipping To:</h4>
  <p>{{shippingAddress}}</p>
</div>

<div class="highlight-box warning">
  <h3>Important: Equipment Inspection Required</h3>
  <p>Upon receiving your equipment, you MUST inspect it and upload photos within <strong>12 hours</strong> of delivery. Failure to report any damage within this window means you accept the equipment in its delivered condition.</p>
</div>

<div class="highlight-box info">
  <h3>Return Instructions</h3>
  {{returnInstructions}}
</div>

<p>Your signed contract is attached to this email. Please keep it for your records.</p>
<p>If you have any questions, please contact us at rentals@sportsradarltd.com or call ${PHONE}.</p>`,
    isActive: true,
  },
  {
    templateId: "rental_equipment_shipped",
    name: "Rental Equipment Shipped",
    description: "Sent when rental equipment is shipped to customer",
    category: "rental",
    subject: "Your Rental Equipment Has Shipped! - Contract #{{contractNumber}}",
    senderPurpose: "rentals",
    variables: JSON.stringify(["customerName", "contractNumber", "equipment", "trackingNumber", "trackingCarrier", "trackingUrl", "estimatedDelivery", "conditionNotes", "conditionPhotos"]),
    bodyHtml: `<h2>Your Rental Equipment Has Shipped!</h2>
<p>Dear {{customerName}},</p>
<p>Your rental equipment for contract <strong>#{{contractNumber}}</strong> has been shipped!</p>

<div class="order-details">
  <h3>Tracking Information</h3>
  <p><strong>Carrier:</strong> {{trackingCarrier}}</p>
  <p><strong>Tracking Number:</strong> {{trackingNumber}}</p>
  <p><strong>Estimated Delivery:</strong> {{estimatedDelivery}}</p>
  
  <div style="text-align: center; margin: 20px 0;">
    <a href="{{trackingUrl}}" class="button">Track Your Package</a>
  </div>
  
  <h4>Equipment Shipped:</h4>
  {{equipment}}
  
  <h4>Pre-Shipment Condition Notes:</h4>
  <p>{{conditionNotes}}</p>
  {{conditionPhotos}}
</div>

<div class="highlight-box warning">
  <h3>CRITICAL: 12-Hour Inspection Window</h3>
  <p>You MUST inspect the equipment and upload photos within <strong>12 hours</strong> of delivery. This protects you from being charged for pre-existing damage.</p>
  <p>Log in to your account to upload inspection photos.</p>
</div>

<p>Thank you for renting from Sports Radar Ltd!</p>`,
    isActive: true,
  },

  // ============================================================================
  // RENTAL EMAILS - REMINDERS & RETURNS
  // ============================================================================
  {
    templateId: "rental_return_reminder_7day",
    name: "Rental Return Reminder (7 Days)",
    description: "Sent 7 days before rental return date",
    category: "rental",
    subject: "Reminder: Rental Return Due in 7 Days - Contract #{{contractNumber}}",
    senderPurpose: "rentals",
    variables: JSON.stringify(["customerName", "contractNumber", "equipment", "returnDate", "returnAddress", "returnInstructions"]),
    bodyHtml: `<h2>Rental Return Reminder</h2>
<p>Dear {{customerName}},</p>
<p>This is a friendly reminder that your rental equipment is due for return in <strong>7 days</strong>.</p>

<div class="order-details">
  <h3>Contract #{{contractNumber}}</h3>
  
  <h4>Equipment to Return:</h4>
  {{equipment}}
  
  <p><strong>Return Due Date:</strong> {{returnDate}}</p>
  
  <h4>Return Address:</h4>
  <p>{{returnAddress}}</p>
</div>

<div class="highlight-box info">
  <h3>Return Instructions</h3>
  {{returnInstructions}}
</div>

<div class="highlight-box warning">
  <p><strong>Late Return Fees:</strong> Equipment returned after the due date will incur daily late fees as outlined in your rental agreement.</p>
</div>

<p>Need to extend your rental? Contact us at rentals@sportsradarltd.com before your return date.</p>`,
    isActive: true,
  },
  {
    templateId: "rental_return_reminder_3day",
    name: "Rental Return Reminder (3 Days)",
    description: "Sent 3 days before rental return date",
    category: "rental",
    subject: "Urgent: Rental Return Due in 3 Days - Contract #{{contractNumber}}",
    senderPurpose: "rentals",
    variables: JSON.stringify(["customerName", "contractNumber", "equipment", "returnDate", "returnAddress", "returnLabel"]),
    bodyHtml: `<h2>Rental Return Due Soon!</h2>
<p>Dear {{customerName}},</p>
<p>Your rental equipment is due for return in <strong>3 days</strong>. Please ensure you ship it back in time to avoid late fees.</p>

<div class="order-details">
  <h3>Contract #{{contractNumber}}</h3>
  
  <h4>Equipment to Return:</h4>
  {{equipment}}
  
  <p><strong>Return Due Date:</strong> {{returnDate}}</p>
  
  <h4>Return Address:</h4>
  <p>{{returnAddress}}</p>
</div>

{{returnLabel}}

<div class="highlight-box warning">
  <p><strong>Important:</strong> Equipment must be received by the return date to avoid late fees. Please ship at least 2-3 days before the due date.</p>
</div>

<p>Questions? Contact us at rentals@sportsradarltd.com or call ${PHONE}.</p>`,
    isActive: true,
  },
  {
    templateId: "rental_return_reminder_1day",
    name: "Rental Return Reminder (1 Day)",
    description: "Sent 1 day before rental return date",
    category: "rental",
    subject: "FINAL REMINDER: Rental Return Due Tomorrow - Contract #{{contractNumber}}",
    senderPurpose: "rentals",
    variables: JSON.stringify(["customerName", "contractNumber", "equipment", "returnDate", "dailyLateFee"]),
    bodyHtml: `<h2>Final Return Reminder</h2>
<p>Dear {{customerName}},</p>
<p>This is your <strong>final reminder</strong> that your rental equipment is due for return <strong>TOMORROW</strong>.</p>

<div class="order-details">
  <h3>Contract #{{contractNumber}}</h3>
  
  <h4>Equipment to Return:</h4>
  {{equipment}}
  
  <p><strong>Return Due Date:</strong> {{returnDate}}</p>
</div>

<div class="highlight-box warning">
  <h3>Late Fee Warning</h3>
  <p>If equipment is not received by the return date, you will be charged a late fee of <strong>{{dailyLateFee}} per day</strong> until the equipment is returned.</p>
</div>

<p>If you've already shipped the equipment, please disregard this notice.</p>
<p>Need to extend? Contact us immediately at rentals@sportsradarltd.com.</p>`,
    isActive: true,
  },

  // ============================================================================
  // RENTAL EMAILS - OVERDUE & LATE FEES
  // ============================================================================
  {
    templateId: "rental_overdue_notice",
    name: "Rental Overdue Notice",
    description: "Sent when rental equipment is overdue",
    category: "rental",
    subject: "OVERDUE: Rental Equipment Past Due - Contract #{{contractNumber}}",
    senderPurpose: "rentals",
    variables: JSON.stringify(["customerName", "contractNumber", "equipment", "originalReturnDate", "daysOverdue", "dailyLateFee", "totalLateFees", "totalOwed"]),
    bodyHtml: `<h2>Rental Equipment Overdue</h2>
<p>Dear {{customerName}},</p>
<p>Your rental equipment is now <strong>{{daysOverdue}} days overdue</strong>. Late fees are being applied to your account.</p>

<div class="order-details">
  <h3>Contract #{{contractNumber}}</h3>
  
  <h4>Overdue Equipment:</h4>
  {{equipment}}
  
  <p><strong>Original Return Date:</strong> {{originalReturnDate}}</p>
  <p><strong>Days Overdue:</strong> {{daysOverdue}}</p>
  <p><strong>Daily Late Fee:</strong> {{dailyLateFee}}</p>
  <p class="total"><strong>Total Late Fees Accrued:</strong> {{totalLateFees}}</p>
  <p class="total"><strong>Total Amount Owed:</strong> {{totalOwed}}</p>
</div>

<div class="highlight-box warning">
  <h3>Immediate Action Required</h3>
  <p>Please return the equipment immediately to stop additional late fees from accruing. Late fees will continue to be charged daily until the equipment is returned.</p>
</div>

<div class="highlight-box danger">
  <p><strong>Notice:</strong> If equipment is not returned within 14 days of the original return date, you will be charged the full replacement cost as outlined in your rental agreement.</p>
</div>

<p>Contact us immediately at rentals@sportsradarltd.com or call ${PHONE}.</p>`,
    isActive: true,
  },
  {
    templateId: "rental_late_fee_charged",
    name: "Late Fee Charged",
    description: "Sent when late fees are charged to customer's card",
    category: "rental",
    subject: "Late Fee Charged - Contract #{{contractNumber}} - Sports Radar Ltd",
    senderPurpose: "rentals",
    variables: JSON.stringify(["customerName", "contractNumber", "chargeAmount", "chargeDate", "daysOverdue", "paymentMethod"]),
    bodyHtml: `<h2>Late Fee Charged</h2>
<p>Dear {{customerName}},</p>
<p>A late fee has been charged to your account for overdue rental equipment.</p>

<div class="order-details">
  <h3>Contract #{{contractNumber}}</h3>
  <p><strong>Charge Amount:</strong> {{chargeAmount}}</p>
  <p><strong>Charge Date:</strong> {{chargeDate}}</p>
  <p><strong>Days Overdue:</strong> {{daysOverdue}}</p>
  <p><strong>Payment Method:</strong> {{paymentMethod}}</p>
</div>

<div class="highlight-box warning">
  <p>Late fees will continue to be charged daily until the equipment is returned. Please return the equipment as soon as possible to avoid additional charges.</p>
</div>

<p>If you have questions about this charge, please contact us at rentals@sportsradarltd.com.</p>`,
    isActive: true,
  },
  {
    templateId: "rental_precharge_warning",
    name: "Pre-Charge Warning",
    description: "Sent before charging for late fees or other rental charges",
    category: "rental",
    subject: "Upcoming Charge Notice - Contract #{{contractNumber}} - Sports Radar Ltd",
    senderPurpose: "rentals",
    variables: JSON.stringify(["customerName", "contractNumber", "chargeAmount", "chargeDate", "chargeReason", "paymentMethod"]),
    bodyHtml: `<h2>Upcoming Charge Notice</h2>
<p>Dear {{customerName}},</p>
<p>This is to notify you that a charge will be processed on your account.</p>

<div class="order-details">
  <h3>Contract #{{contractNumber}}</h3>
  <p><strong>Charge Amount:</strong> {{chargeAmount}}</p>
  <p><strong>Scheduled Date:</strong> {{chargeDate}}</p>
  <p><strong>Reason:</strong> {{chargeReason}}</p>
  <p><strong>Payment Method:</strong> {{paymentMethod}}</p>
</div>

<div class="highlight-box info">
  <p>If you have questions about this charge or need to update your payment method, please contact us before the scheduled charge date.</p>
</div>

<p>Contact us at rentals@sportsradarltd.com or call ${PHONE}.</p>`,
    isActive: true,
  },

  // ============================================================================
  // RENTAL EMAILS - NON-RETURN & REPLACEMENT
  // ============================================================================
  {
    templateId: "rental_nonreturn_warning",
    name: "Non-Return Warning (7 Days Overdue)",
    description: "Sent when equipment is 7 days overdue with replacement charge warning",
    category: "rental",
    subject: "URGENT: Equipment 7 Days Overdue - Replacement Charge Warning - Contract #{{contractNumber}}",
    senderPurpose: "rentals",
    variables: JSON.stringify(["customerName", "contractNumber", "equipment", "daysOverdue", "replacementCost", "chargeDate", "totalLateFees"]),
    bodyHtml: `<h2>URGENT: Non-Return Warning</h2>
<p>Dear {{customerName}},</p>
<p>Your rental equipment is now <strong>{{daysOverdue}} days overdue</strong>. If not returned within 7 days, you will be charged the full replacement cost.</p>

<div class="order-details">
  <h3>Contract #{{contractNumber}}</h3>
  
  <h4>Overdue Equipment:</h4>
  {{equipment}}
  
  <p><strong>Days Overdue:</strong> {{daysOverdue}}</p>
  <p><strong>Late Fees Accrued:</strong> {{totalLateFees}}</p>
  <p class="total"><strong>Replacement Cost (if not returned):</strong> {{replacementCost}}</p>
  <p><strong>Replacement Charge Date:</strong> {{chargeDate}}</p>
</div>

<div class="highlight-box danger">
  <h3>Final Warning</h3>
  <p>If equipment is not received by <strong>{{chargeDate}}</strong>, your card on file will be charged <strong>{{replacementCost}}</strong> for the full replacement cost of the equipment.</p>
</div>

<p>To avoid this charge, please return the equipment immediately or contact us to make arrangements.</p>
<p>Contact: rentals@sportsradarltd.com | Phone: ${PHONE}</p>`,
    isActive: true,
  },
  {
    templateId: "rental_replacement_charged",
    name: "Replacement Cost Charged",
    description: "Sent when customer is charged for non-returned equipment",
    category: "rental",
    subject: "Equipment Replacement Charged - Contract #{{contractNumber}} - Sports Radar Ltd",
    senderPurpose: "rentals",
    variables: JSON.stringify(["customerName", "contractNumber", "equipment", "replacementCost", "chargeDate", "paymentMethod"]),
    bodyHtml: `<h2>Equipment Replacement Charged</h2>
<p>Dear {{customerName}},</p>
<p>Due to non-return of rental equipment, you have been charged the full replacement cost.</p>

<div class="order-details">
  <h3>Contract #{{contractNumber}}</h3>
  
  <h4>Equipment:</h4>
  {{equipment}}
  
  <p><strong>Replacement Cost Charged:</strong> {{replacementCost}}</p>
  <p><strong>Charge Date:</strong> {{chargeDate}}</p>
  <p><strong>Payment Method:</strong> {{paymentMethod}}</p>
</div>

<div class="highlight-box info">
  <p><strong>Note:</strong> Since you have been charged the replacement cost, you now own this equipment. No return is required.</p>
</div>

<p>If you have questions about this charge, please contact us at rentals@sportsradarltd.com.</p>`,
    isActive: true,
  },

  // ============================================================================
  // RENTAL EMAILS - DAMAGE & INSPECTION
  // ============================================================================
  {
    templateId: "rental_damage_report",
    name: "Damage Report Received",
    description: "Sent to customer when they report damage to equipment",
    category: "rental",
    subject: "Damage Report Received - Contract #{{contractNumber}} - Sports Radar Ltd",
    senderPurpose: "rentals",
    variables: JSON.stringify(["customerName", "contractNumber", "equipment", "damageDescription", "reportDate", "photoCount"]),
    bodyHtml: `<h2>Damage Report Received</h2>
<p>Dear {{customerName}},</p>
<p>We've received your damage report for contract <strong>#{{contractNumber}}</strong>.</p>

<div class="order-details">
  <h4>Equipment:</h4>
  {{equipment}}
  
  <p><strong>Report Date:</strong> {{reportDate}}</p>
  <p><strong>Photos Submitted:</strong> {{photoCount}}</p>
  
  <h4>Damage Description:</h4>
  <p>{{damageDescription}}</p>
</div>

<div class="highlight-box info">
  <p>Our team will review your report and compare it with our pre-shipment condition photos. We'll contact you within 1-2 business days with our assessment.</p>
</div>

<p>Thank you for reporting this promptly. If you have additional information to add, please reply to this email.</p>`,
    isActive: true,
  },
  {
    templateId: "rental_damage_assessment",
    name: "Damage Assessment Results",
    description: "Sent when damage assessment is complete",
    category: "rental",
    subject: "Damage Assessment Complete - Contract #{{contractNumber}} - Sports Radar Ltd",
    senderPurpose: "rentals",
    variables: JSON.stringify(["customerName", "contractNumber", "equipment", "assessmentResult", "damageCharge", "chargeReason", "appealDeadline"]),
    bodyHtml: `<h2>Damage Assessment Complete</h2>
<p>Dear {{customerName}},</p>
<p>We've completed our damage assessment for contract <strong>#{{contractNumber}}</strong>.</p>

<div class="order-details">
  <h4>Equipment:</h4>
  {{equipment}}
  
  <h4>Assessment Result:</h4>
  <p>{{assessmentResult}}</p>
  
  <p><strong>Damage Charge:</strong> {{damageCharge}}</p>
  <p><strong>Reason:</strong> {{chargeReason}}</p>
</div>

<div class="highlight-box info">
  <p><strong>Appeal Process:</strong> If you disagree with this assessment, you may submit an appeal with additional documentation by <strong>{{appealDeadline}}</strong>.</p>
</div>

<p>If you have questions, please contact us at rentals@sportsradarltd.com.</p>`,
    isActive: true,
  },
  {
    templateId: "rental_damage_charged",
    name: "Damage Charge Processed",
    description: "Sent when damage charges are processed",
    category: "rental",
    subject: "Damage Charge Processed - Contract #{{contractNumber}} - Sports Radar Ltd",
    senderPurpose: "rentals",
    variables: JSON.stringify(["customerName", "contractNumber", "chargeAmount", "chargeDate", "damageDescription", "paymentMethod"]),
    bodyHtml: `<h2>Damage Charge Processed</h2>
<p>Dear {{customerName}},</p>
<p>A damage charge has been processed for contract <strong>#{{contractNumber}}</strong>.</p>

<div class="order-details">
  <p><strong>Charge Amount:</strong> {{chargeAmount}}</p>
  <p><strong>Charge Date:</strong> {{chargeDate}}</p>
  <p><strong>Payment Method:</strong> {{paymentMethod}}</p>
  
  <h4>Damage Description:</h4>
  <p>{{damageDescription}}</p>
</div>

<p>If you have questions about this charge, please contact us at rentals@sportsradarltd.com.</p>`,
    isActive: true,
  },

  // ============================================================================
  // RENTAL EMAILS - CONTRACT END & DEPOSIT
  // ============================================================================
  {
    templateId: "rental_contract_ended",
    name: "Rental Contract Ended",
    description: "Sent when a rental contract is closed",
    category: "rental",
    subject: "Rental Contract Closed - #{{contractNumber}} - Sports Radar Ltd",
    senderPurpose: "rentals",
    variables: JSON.stringify(["customerName", "contractNumber", "equipment", "startDate", "endDate", "endReason", "totalCharges", "depositStatus"]),
    bodyHtml: `<h2>Rental Contract Closed</h2>
<p>Dear {{customerName}},</p>
<p>Your rental contract <strong>#{{contractNumber}}</strong> has been closed.</p>

<div class="order-details">
  <h4>Equipment:</h4>
  {{equipment}}
  
  <p><strong>Contract Period:</strong> {{startDate}} to {{endDate}}</p>
  <p><strong>End Reason:</strong> {{endReason}}</p>
  
  <h4>Financial Summary:</h4>
  {{totalCharges}}
  
  <p><strong>Deposit Status:</strong> {{depositStatus}}</p>
</div>

<p>Thank you for renting from Sports Radar Ltd! We hope to serve you again.</p>

<div class="highlight-box info">
  <p>Please take a moment to leave us a review and let us know about your rental experience.</p>
</div>`,
    isActive: true,
  },
  {
    templateId: "rental_deposit_refund",
    name: "Deposit Refund Processed",
    description: "Sent when security deposit is refunded",
    category: "rental",
    subject: "Deposit Refund Processed - Contract #{{contractNumber}} - Sports Radar Ltd",
    senderPurpose: "rentals",
    variables: JSON.stringify(["customerName", "contractNumber", "refundAmount", "refundDate", "refundMethod", "originalDeposit", "deductions"]),
    bodyHtml: `<h2>Deposit Refund Processed</h2>
<p>Dear {{customerName}},</p>
<p>Your security deposit refund has been processed for contract <strong>#{{contractNumber}}</strong>.</p>

<div class="order-details">
  <p><strong>Original Deposit:</strong> {{originalDeposit}}</p>
  <p><strong>Deductions:</strong> {{deductions}}</p>
  <p class="total"><strong>Refund Amount:</strong> {{refundAmount}}</p>
  <p><strong>Refund Date:</strong> {{refundDate}}</p>
  <p><strong>Refund Method:</strong> {{refundMethod}}</p>
</div>

<div class="highlight-box info">
  <p>Please allow 5-7 business days for the refund to appear in your account, depending on your financial institution.</p>
</div>

<p>Thank you for renting from Sports Radar Ltd!</p>`,
    isActive: true,
  },
  {
    templateId: "rental_buyout_confirmation",
    name: "Rental Buyout Confirmation",
    description: "Sent when customer purchases rented equipment",
    category: "rental",
    subject: "Equipment Purchase Confirmed - Contract #{{contractNumber}} - Sports Radar Ltd",
    senderPurpose: "rentals",
    variables: JSON.stringify(["customerName", "contractNumber", "equipment", "buyoutPrice", "chargeDate", "paymentMethod"]),
    bodyHtml: `<h2>Equipment Purchase Confirmed!</h2>
<p>Dear {{customerName}},</p>
<p>Congratulations! You've purchased the equipment from your rental contract <strong>#{{contractNumber}}</strong>.</p>

<div class="order-details">
  <h4>Equipment Purchased:</h4>
  {{equipment}}
  
  <p><strong>Purchase Price:</strong> {{buyoutPrice}}</p>
  <p><strong>Charge Date:</strong> {{chargeDate}}</p>
  <p><strong>Payment Method:</strong> {{paymentMethod}}</p>
</div>

<div class="highlight-box success">
  <h3>Register Your Product</h3>
  <p>Don't forget to register your new equipment to activate your warranty!</p>
  <a href="https://sportsradarltd.com/product-registration" class="button">Register Now</a>
</div>

<p>Thank you for your purchase! If you have any questions, please contact us.</p>`,
    isActive: true,
  },

  // ============================================================================
  // RENTAL EMAILS - RETURN LABEL & EXTENSION
  // ============================================================================
  {
    templateId: "rental_return_label",
    name: "Return Shipping Label",
    description: "Sent with prepaid return shipping label",
    category: "rental",
    subject: "Your Return Shipping Label - Contract #{{contractNumber}} - Sports Radar Ltd",
    senderPurpose: "rentals",
    variables: JSON.stringify(["customerName", "contractNumber", "equipment", "returnDate", "trackingNumber", "labelUrl"]),
    bodyHtml: `<h2>Return Shipping Label</h2>
<p>Dear {{customerName}},</p>
<p>Here's your prepaid return shipping label for contract <strong>#{{contractNumber}}</strong>.</p>

<div class="order-details">
  <h4>Equipment to Return:</h4>
  {{equipment}}
  
  <p><strong>Return Due Date:</strong> {{returnDate}}</p>
  <p><strong>Tracking Number:</strong> {{trackingNumber}}</p>
</div>

<div style="text-align: center; margin: 30px 0;">
  <a href="{{labelUrl}}" class="button">Download Return Label</a>
</div>

<div class="highlight-box info">
  <h3>Return Instructions</h3>
  <ol>
    <li>Print the attached shipping label</li>
    <li>Pack equipment securely in original packaging if available</li>
    <li>Attach label to outside of package</li>
    <li>Drop off at any UPS location or schedule a pickup</li>
  </ol>
</div>

<p>Please ship the equipment at least 2-3 days before the return due date to ensure on-time delivery.</p>`,
    isActive: true,
  },
  {
    templateId: "rental_extension_confirmation",
    name: "Rental Extension Confirmed",
    description: "Sent when rental period is extended",
    category: "rental",
    subject: "Rental Extension Confirmed - Contract #{{contractNumber}} - Sports Radar Ltd",
    senderPurpose: "rentals",
    variables: JSON.stringify(["customerName", "contractNumber", "equipment", "originalEndDate", "newEndDate", "extensionFee", "newTotal"]),
    bodyHtml: `<h2>Rental Extension Confirmed</h2>
<p>Dear {{customerName}},</p>
<p>Your rental extension has been confirmed for contract <strong>#{{contractNumber}}</strong>.</p>

<div class="order-details">
  <h4>Equipment:</h4>
  {{equipment}}
  
  <p><strong>Original End Date:</strong> {{originalEndDate}}</p>
  <p><strong>New End Date:</strong> {{newEndDate}}</p>
  <p><strong>Extension Fee:</strong> {{extensionFee}}</p>
  <p class="total"><strong>New Total:</strong> {{newTotal}}</p>
</div>

<p>Your new return date is <strong>{{newEndDate}}</strong>. Please ensure equipment is returned by this date to avoid late fees.</p>
<p>Thank you for continuing to rent from Sports Radar Ltd!</p>`,
    isActive: true,
  },

  // ============================================================================
  // RENTAL INQUIRY EMAILS
  // ============================================================================
  {
    templateId: "rental_inquiry_received",
    name: "Rental Inquiry Received",
    description: "Sent to customer when rental inquiry is submitted",
    category: "rental",
    subject: "Rental Inquiry Received - Sports Radar Ltd",
    senderPurpose: "rentals",
    variables: JSON.stringify(["customerName", "inquiryId", "equipment", "eventDate", "message"]),
    bodyHtml: `<h2>Rental Inquiry Received!</h2>
<p>Dear {{customerName}},</p>
<p>Thank you for your rental inquiry. We've received your request and will respond within 1 business day.</p>

<div class="order-details">
  <p><strong>Inquiry ID:</strong> {{inquiryId}}</p>
  
  <h4>Equipment Requested:</h4>
  {{equipment}}
  
  <p><strong>Event Date:</strong> {{eventDate}}</p>
  
  <h4>Your Message:</h4>
  <p>{{message}}</p>
</div>

<p>One of our rental specialists will contact you shortly to discuss your needs and provide a quote.</p>
<p>If you have urgent questions, please call us at ${PHONE}.</p>`,
    isActive: true,
  },
  {
    templateId: "rental_inquiry_admin",
    name: "New Rental Inquiry (Admin)",
    description: "Sent to admin when new rental inquiry is received",
    category: "admin",
    subject: "New Rental Inquiry from {{customerName}}",
    senderPurpose: "admin",
    variables: JSON.stringify(["customerName", "customerEmail", "customerPhone", "companyName", "equipment", "eventDate", "message", "inquiryId"]),
    bodyHtml: `<h2>New Rental Inquiry</h2>

<div class="order-details">
  <h3>Customer Information</h3>
  <p><strong>Name:</strong> {{customerName}}</p>
  <p><strong>Email:</strong> {{customerEmail}}</p>
  <p><strong>Phone:</strong> {{customerPhone}}</p>
  <p><strong>Company:</strong> {{companyName}}</p>
</div>

<div class="order-details">
  <h3>Inquiry Details</h3>
  <p><strong>Inquiry ID:</strong> {{inquiryId}}</p>
  
  <h4>Equipment Requested:</h4>
  {{equipment}}
  
  <p><strong>Event Date:</strong> {{eventDate}}</p>
  
  <h4>Message:</h4>
  <p>{{message}}</p>
</div>

<div class="highlight-box info">
  <p><strong>Action Required:</strong> Please contact this customer within 1 business day to discuss their rental needs and provide a quote.</p>
</div>`,
    isActive: true,
  },

  // ============================================================================
  // CUSTOMER ACCOUNT EMAILS
  // ============================================================================
  {
    templateId: "welcome_email",
    name: "Welcome Email",
    description: "Sent when a new customer creates an account",
    category: "customer",
    subject: "Welcome to Sports Radar Ltd!",
    senderPurpose: "noreply",
    variables: JSON.stringify(["customerName", "loginUrl"]),
    bodyHtml: `<h2>Welcome to Sports Radar Ltd!</h2>
<p>Dear {{customerName}},</p>
<p>Thank you for creating an account with Sports Radar Ltd. We're excited to have you!</p>

<div class="highlight-box info">
  <h3>What You Can Do With Your Account:</h3>
  <ul>
    <li>Track your orders and shipments</li>
    <li>View your order history</li>
    <li>Manage rental contracts</li>
    <li>Register products for warranty</li>
    <li>Access exclusive offers and updates</li>
  </ul>
</div>

<div style="text-align: center; margin: 30px 0;">
  <a href="{{loginUrl}}" class="button">Log In to Your Account</a>
</div>

<p>If you have any questions, please don't hesitate to contact us at info@sportsradarltd.com or call ${PHONE}.</p>
<p>Thank you for choosing Sports Radar Ltd!</p>`,
    isActive: true,
  },
  {
    templateId: "password_reset",
    name: "Password Reset",
    description: "Sent when a user requests a password reset",
    category: "customer",
    subject: "Reset Your Password - Sports Radar Ltd",
    senderPurpose: "noreply",
    variables: JSON.stringify(["customerName", "resetUrl", "expirationTime"]),
    bodyHtml: `<h2>Password Reset Request</h2>
<p>Dear {{customerName}},</p>
<p>We received a request to reset your password for your Sports Radar Ltd account.</p>

<p>Click the button below to reset your password. This link will expire in {{expirationTime}}.</p>

<div style="text-align: center; margin: 30px 0;">
  <a href="{{resetUrl}}" class="button">Reset Password</a>
</div>

<p class="muted">If you didn't request a password reset, you can safely ignore this email. Your password will not be changed.</p>

<p class="muted">Or copy and paste this link into your browser:<br>
<a href="{{resetUrl}}">{{resetUrl}}</a></p>`,
    isActive: true,
  },
  {
    templateId: "password_changed",
    name: "Password Changed",
    description: "Sent when password is successfully changed",
    category: "customer",
    subject: "Password Changed Successfully - Sports Radar Ltd",
    senderPurpose: "noreply",
    variables: JSON.stringify(["customerName", "changeDate", "ipAddress"]),
    bodyHtml: `<h2>Password Changed Successfully</h2>
<p>Dear {{customerName}},</p>
<p>Your password has been successfully changed.</p>

<div class="order-details">
  <p><strong>Change Date:</strong> {{changeDate}}</p>
  <p><strong>IP Address:</strong> {{ipAddress}}</p>
</div>

<div class="highlight-box warning">
  <p><strong>Didn't make this change?</strong> If you didn't change your password, please contact us immediately at info@sportsradarltd.com or call ${PHONE}.</p>
</div>`,
    isActive: true,
  },
  {
    templateId: "two_factor_code",
    name: "Two-Factor Authentication Code",
    description: "Sent when 2FA is required for login",
    category: "customer",
    subject: "Your Login Verification Code - Sports Radar Ltd",
    senderPurpose: "noreply",
    variables: JSON.stringify(["customerName", "code", "expirationMinutes"]),
    bodyHtml: `<h2>Your Verification Code</h2>
<p>Hello {{customerName}},</p>
<p>You've requested to log in to your Sports Radar Ltd account. To complete your login, please enter the verification code below:</p>

<div class="code-box">
  <p class="code-label">Verification Code</p>
  <p class="code">{{code}}</p>
</div>

<p class="warning">This code will expire in {{expirationMinutes}} minutes.</p>

<p class="muted"><strong>Security tip:</strong> Never share this code with anyone. Sports Radar Ltd will never ask you for this code via phone or email.</p>

<p class="muted">If you didn't attempt to log in, please ignore this email and ensure your account password is secure.</p>`,
    isActive: true,
  },

  // ============================================================================
  // PRODUCT REGISTRATION & WARRANTY EMAILS
  // ============================================================================
  {
    templateId: "product_registration_confirmation",
    name: "Product Registration Confirmation",
    description: "Sent when a product is registered",
    category: "customer",
    subject: "Product Registration Confirmed - Sports Radar Ltd",
    senderPurpose: "noreply",
    variables: JSON.stringify(["customerName", "productName", "serialNumber", "purchaseDate", "warrantyExpiration"]),
    bodyHtml: `<h2>Product Registration Confirmed!</h2>
<p>Dear {{customerName}},</p>
<p>Your product has been successfully registered.</p>

<div class="order-details">
  <p><strong>Product:</strong> {{productName}}</p>
  <p><strong>Serial Number:</strong> {{serialNumber}}</p>
  <p><strong>Purchase Date:</strong> {{purchaseDate}}</p>
  <p><strong>Warranty Expires:</strong> {{warrantyExpiration}}</p>
</div>

<div class="highlight-box success">
  <h3>Benefits of Registration:</h3>
  <ul>
    <li>Warranty coverage activated</li>
    <li>Firmware update notifications</li>
    <li>Product support access</li>
    <li>Exclusive offers and promotions</li>
  </ul>
</div>

<p>Thank you for registering your Sports Radar product!</p>`,
    isActive: true,
  },
  {
    templateId: "warranty_expiring",
    name: "Warranty Expiring Soon",
    description: "Sent when warranty is about to expire",
    category: "customer",
    subject: "Your Warranty is Expiring Soon - Sports Radar Ltd",
    senderPurpose: "noreply",
    variables: JSON.stringify(["customerName", "productName", "serialNumber", "warrantyExpiration", "extendedWarrantyUrl"]),
    bodyHtml: `<h2>Warranty Expiring Soon</h2>
<p>Dear {{customerName}},</p>
<p>Your warranty for the following product is expiring soon:</p>

<div class="order-details">
  <p><strong>Product:</strong> {{productName}}</p>
  <p><strong>Serial Number:</strong> {{serialNumber}}</p>
  <p><strong>Warranty Expires:</strong> {{warrantyExpiration}}</p>
</div>

<div class="highlight-box info">
  <h3>Extend Your Coverage</h3>
  <p>Consider purchasing an extended warranty to continue protecting your investment.</p>
  <a href="{{extendedWarrantyUrl}}" class="button">View Extended Warranty Options</a>
</div>

<p>If you have any questions about your warranty coverage, please contact us.</p>`,
    isActive: true,
  },

  // ============================================================================
  // ADMIN NOTIFICATION EMAILS
  // ============================================================================
  {
    templateId: "admin_new_order",
    name: "New Order Notification (Admin)",
    description: "Sent to admin when a new order is placed",
    category: "admin",
    subject: "New Order #{{orderNumber}} - ${{total}}",
    senderPurpose: "admin",
    variables: JSON.stringify(["orderNumber", "customerName", "customerEmail", "items", "total", "shippingAddress", "orderUrl"]),
    bodyHtml: `<h2>New Order Received</h2>

<div class="order-details">
  <h3>Order #{{orderNumber}}</h3>
  <p><strong>Customer:</strong> {{customerName}}</p>
  <p><strong>Email:</strong> {{customerEmail}}</p>
  <p class="total"><strong>Total:</strong> {{total}}</p>
  
  <h4>Items:</h4>
  {{items}}
  
  <h4>Ship To:</h4>
  <p>{{shippingAddress}}</p>
</div>

<div style="text-align: center; margin: 20px 0;">
  <a href="{{orderUrl}}" class="button">View Order in Admin</a>
</div>`,
    isActive: true,
  },
  {
    templateId: "admin_low_stock",
    name: "Low Stock Alert (Admin)",
    description: "Sent when product inventory is low",
    category: "admin",
    subject: "Low Stock Alert: {{productName}}",
    senderPurpose: "admin",
    variables: JSON.stringify(["productName", "sku", "currentStock", "reorderLevel", "productUrl"]),
    bodyHtml: `<h2>Low Stock Alert</h2>

<div class="order-details">
  <p><strong>Product:</strong> {{productName}}</p>
  <p><strong>SKU:</strong> {{sku}}</p>
  <p><strong>Current Stock:</strong> {{currentStock}}</p>
  <p><strong>Reorder Level:</strong> {{reorderLevel}}</p>
</div>

<div class="highlight-box warning">
  <p><strong>Action Required:</strong> Stock is below the reorder level. Consider placing a restock order.</p>
</div>

<div style="text-align: center; margin: 20px 0;">
  <a href="{{productUrl}}" class="button">View Product</a>
</div>`,
    isActive: true,
  },
  {
    templateId: "admin_ship_by_reminder",
    name: "Ship-By Date Reminder (Admin)",
    description: "Sent to admin when order needs to ship soon",
    category: "admin",
    subject: "Ship-By Reminder: Order #{{orderNumber}} - Ships {{shipByDate}}",
    senderPurpose: "admin",
    variables: JSON.stringify(["orderNumber", "customerName", "shipByDate", "requestedDeliveryDate", "items", "urgencyLevel", "orderUrl"]),
    bodyHtml: `<h2>Ship-By Date Reminder</h2>

<div class="order-details">
  <h3>Order #{{orderNumber}}</h3>
  <p><strong>Customer:</strong> {{customerName}}</p>
  <p><strong>Ship By:</strong> {{shipByDate}}</p>
  <p><strong>Requested Delivery:</strong> {{requestedDeliveryDate}}</p>
  <p><strong>Urgency:</strong> {{urgencyLevel}}</p>
  
  <h4>Items:</h4>
  {{items}}
</div>

<div class="highlight-box warning">
  <p><strong>Action Required:</strong> This order must ship by {{shipByDate}} to meet the customer's requested delivery date.</p>
</div>

<div style="text-align: center; margin: 20px 0;">
  <a href="{{orderUrl}}" class="button">Process Order</a>
</div>`,
    isActive: true,
  },
  {
    templateId: "admin_new_review",
    name: "New Review Notification (Admin)",
    description: "Sent when a new product review is submitted",
    category: "admin",
    subject: "New Review: {{productName}} ({{rating}} stars)",
    senderPurpose: "admin",
    variables: JSON.stringify(["productName", "customerName", "rating", "reviewTitle", "reviewContent", "approvalUrl"]),
    bodyHtml: `<h2>New Product Review</h2>

<div class="order-details">
  <p><strong>Product:</strong> {{productName}}</p>
  <p><strong>Customer:</strong> {{customerName}}</p>
  <p><strong>Rating:</strong> {{rating}} / 5 stars</p>
  
  <h4>{{reviewTitle}}</h4>
  <blockquote>{{reviewContent}}</blockquote>
</div>

<div style="text-align: center; margin: 20px 0;">
  <a href="{{approvalUrl}}" class="button">Review & Approve</a>
</div>`,
    isActive: true,
  },
  {
    templateId: "admin_contact_form",
    name: "Contact Form Submission (Admin)",
    description: "Sent when someone submits the contact form",
    category: "admin",
    subject: "New Contact Form: {{subject}}",
    senderPurpose: "admin",
    variables: JSON.stringify(["senderName", "senderEmail", "senderPhone", "subject", "message", "submittedAt"]),
    bodyHtml: `<h2>New Contact Form Submission</h2>

<div class="order-details">
  <p><strong>From:</strong> {{senderName}}</p>
  <p><strong>Email:</strong> {{senderEmail}}</p>
  <p><strong>Phone:</strong> {{senderPhone}}</p>
  <p><strong>Subject:</strong> {{subject}}</p>
  <p><strong>Submitted:</strong> {{submittedAt}}</p>
  
  <h4>Message:</h4>
  <p>{{message}}</p>
</div>

<div class="highlight-box info">
  <p><strong>Reply to:</strong> <a href="mailto:{{senderEmail}}">{{senderEmail}}</a></p>
</div>`,
    isActive: true,
  },
  {
    templateId: "admin_rental_return_received",
    name: "Rental Return Received (Admin)",
    description: "Sent to admin when rental equipment is returned",
    category: "admin",
    subject: "Rental Return Received - Contract #{{contractNumber}}",
    senderPurpose: "admin",
    variables: JSON.stringify(["contractNumber", "customerName", "equipment", "returnDate", "conditionNotes", "inspectionUrl"]),
    bodyHtml: `<h2>Rental Return Received</h2>

<div class="order-details">
  <h3>Contract #{{contractNumber}}</h3>
  <p><strong>Customer:</strong> {{customerName}}</p>
  <p><strong>Return Date:</strong> {{returnDate}}</p>
  
  <h4>Equipment Returned:</h4>
  {{equipment}}
  
  <h4>Initial Condition Notes:</h4>
  <p>{{conditionNotes}}</p>
</div>

<div class="highlight-box info">
  <p><strong>Action Required:</strong> Please inspect the returned equipment and complete the condition assessment.</p>
</div>

<div style="text-align: center; margin: 20px 0;">
  <a href="{{inspectionUrl}}" class="button">Complete Inspection</a>
</div>`,
    isActive: true,
  },
  {
    templateId: "admin_damage_report_notification",
    name: "Customer Damage Report (Admin)",
    description: "Sent to admin when customer reports damage",
    category: "admin",
    subject: "Damage Report: Contract #{{contractNumber}} - {{autoFlagStatus}}",
    senderPurpose: "admin",
    variables: JSON.stringify(["contractNumber", "customerName", "equipment", "damageDescription", "photoCount", "reportTime", "deliveryTime", "autoFlagStatus", "reviewUrl"]),
    bodyHtml: `<h2>Customer Damage Report</h2>

<div class="order-details">
  <h3>Contract #{{contractNumber}}</h3>
  <p><strong>Customer:</strong> {{customerName}}</p>
  <p><strong>Auto-Flag Status:</strong> {{autoFlagStatus}}</p>
  
  <h4>Equipment:</h4>
  {{equipment}}
  
  <p><strong>Delivery Time:</strong> {{deliveryTime}}</p>
  <p><strong>Report Time:</strong> {{reportTime}}</p>
  <p><strong>Photos Submitted:</strong> {{photoCount}}</p>
  
  <h4>Damage Description:</h4>
  <p>{{damageDescription}}</p>
</div>

<div class="highlight-box warning">
  <p><strong>Action Required:</strong> Review the damage report and compare with pre-shipment condition photos.</p>
</div>

<div style="text-align: center; margin: 20px 0;">
  <a href="{{reviewUrl}}" class="button">Review Damage Report</a>
</div>`,
    isActive: true,
  },
];

export async function seedEmailTemplates() {
  const db = await getDb();
  if (!db) {
    console.error('Database not available');
    return { success: false, error: 'Database not available', inserted: 0, skipped: 0, errors: [] };
  }

  let inserted = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (const template of ALL_EMAIL_TEMPLATES) {
    try {
      // Check if template already exists
      const existing = await db.select()
        .from(emailTemplates)
        .where(eq(emailTemplates.templateId, template.templateId))
        .limit(1);

      if (existing.length > 0) {
        skipped++;
        continue;
      }

      // Insert new template
      await db.insert(emailTemplates).values(template);
      inserted++;
    } catch (error: any) {
      errors.push(`${template.templateId}: ${error.message}`);
    }
  }

  console.log(`Email templates seeded: ${inserted} inserted, ${skipped} skipped`);
  if (errors.length > 0) {
    console.error('Errors:', errors);
  }

  return { success: true, inserted, skipped, errors };
}
