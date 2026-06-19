/**
 * Square Webhook Router
 * Handles real-time webhooks from Square for fraud alerts and payment updates
 * 
 * Setup in Square Dashboard:
 * 1. Go to Developer Dashboard → Webhooks
 * 2. Add endpoint: https://yourdomain.com/api/square/webhooks
 * 3. Subscribe to events: payment.created, payment.updated, payment.risk_evaluation.updated
 * 4. Copy the webhook signature key and set as SQUARE_WEBHOOK_SIGNATURE_KEY env var
 */

import express from "express";
import crypto from "crypto";
import { sendEmail } from "./smtp-email";
import { COMPANY_INFO } from "../shared/constants";
import * as db from "./db";
import { createSquareWebhookEvent, getSquareWebhookEventByEventId } from "./db";
import { getAlertSettings, shouldSendSmsAlert, sendSmsAlert } from "./alert-settings";

const router = express.Router();

// Square webhook signature verification
function verifySquareSignature(
  body: string,
  signature: string,
  webhookUrl: string,
  signatureKey: string
): boolean {
  if (!signatureKey) {
    console.warn("[Square Webhook] No signature key configured, skipping verification");
    return true; // Allow in development without signature key
  }

  try {
    // Square uses HMAC-SHA256 for webhook signatures
    const stringToSign = webhookUrl + body;
    const expectedSignature = crypto
      .createHmac("sha256", signatureKey)
      .update(stringToSign)
      .digest("base64");

    return signature === expectedSignature;
  } catch (error) {
    console.error("[Square Webhook] Signature verification error:", error);
    return false;
  }
}

// Process payment risk evaluation webhook
async function processRiskEvaluation(payment: any, eventType: string) {
  const riskEvaluation = payment.risk_evaluation;
  
  if (!riskEvaluation) {
    console.log("[Square Webhook] No risk evaluation in payment");
    return;
  }

  const riskLevel = riskEvaluation.risk_level;
  
  // Only process MODERATE or HIGH risk
  if (riskLevel !== "MODERATE" && riskLevel !== "HIGH") {
    console.log(`[Square Webhook] Risk level ${riskLevel} - no action needed`);
    return;
  }

  console.log(`[Square Webhook] Processing ${riskLevel} risk payment: ${payment.id}`);

  // Check if already flagged
  const existing = await db.getFlaggedPaymentBySquareId(payment.id);
  if (existing) {
    console.log(`[Square Webhook] Payment ${payment.id} already flagged`);
    return;
  }

  // Get alert settings
  const alertSettings = await getAlertSettings();
  const recipients = alertSettings.emailRecipients || [COMPANY_INFO.emails.admin];

  const timestamp = new Date().toLocaleString("en-US", { timeZone: "America/New_York" });
  const amountInDollars = payment.amount_money?.amount
    ? (Number(payment.amount_money.amount) / 100).toFixed(2)
    : "Unknown";

  const riskEmoji = riskLevel === "HIGH" ? "🚨" : "⚠️";
  const riskColor = riskLevel === "HIGH" ? "#dc2626" : "#f59e0b";
  const source = payment.source_type || "Unknown";

  // Save to database
  const flaggedPaymentId = await db.createFlaggedPayment({
    squarePaymentId: payment.id,
    orderNumber: payment.order_id || null,
    orderType: "purchase",
    customerEmail: payment.buyer_email_address || null,
    customerName: null,
    amount: amountInDollars,
    currency: payment.amount_money?.currency || "USD",
    riskLevel: riskLevel as "MODERATE" | "HIGH",
    riskEvaluatedAt: riskEvaluation.created_at ? new Date(riskEvaluation.created_at) : new Date(),
    isHeld: !!payment.delayed_until,
    delayedUntil: payment.delayed_until ? new Date(payment.delayed_until) : null,
    delayAction: payment.delay_action || null,
    paymentStatus: payment.status || "UNKNOWN",
    reviewStatus: "pending",
    adminNotifiedAt: new Date(),
    notificationSent: true,
  });

  // Send email notification to all recipients
  for (const recipient of recipients) {
    await sendEmail({
      to: recipient,
      subject: `${riskEmoji} Square Webhook Alert: ${riskLevel} Risk Payment - ${payment.id}`,
      emailType: "admin",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: ${riskColor};">${riskEmoji} External Payment Flagged for Review</h2>
          
          <div style="background: ${riskLevel === "HIGH" ? "#fee2e2" : "#fef3c7"}; border-left: 4px solid ${riskColor}; padding: 15px; margin: 15px 0;">
            <p style="margin: 0;"><strong>Risk Level:</strong> ${riskLevel}</p>
            <p style="margin: 5px 0 0 0;"><strong>Source:</strong> ${source} (External to Website)</p>
            <p style="margin: 5px 0 0 0;">This payment was processed outside your website and flagged by Square for potential fraud.</p>
          </div>
          
          <h3>Payment Details</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Payment ID:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${payment.id}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Amount:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">$${amountInDollars} ${payment.amount_money?.currency || "USD"}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Source Type:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${source}</td></tr>
            ${payment.buyer_email_address ? `<tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Customer Email:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${payment.buyer_email_address}</td></tr>` : ""}
            <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Status:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${payment.status}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Risk Evaluated At:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${riskEvaluation.created_at || "N/A"}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Notification Time:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${timestamp} EST</td></tr>
          </table>
          
          <div style="margin-top: 20px; padding: 15px; background: #f3f4f6; border-radius: 8px;">
            <h4 style="margin-top: 0;">Recommended Actions:</h4>
            <ul style="margin-bottom: 0;">
              <li>Review the payment in your admin panel</li>
              <li>Check Square Dashboard for detailed risk information</li>
              <li>Verify customer identity if possible</li>
              ${riskLevel === "HIGH" ? "<li><strong>Consider canceling/refunding if suspicious</strong></li>" : ""}
            </ul>
          </div>
          
          <div style="margin-top: 20px;">
            <a href="${COMPANY_INFO.website}/admin" style="display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px;">Review in Admin Panel</a>
          </div>
          
          <p style="margin-top: 20px; color: #6b7280; font-size: 12px;">
            This notification was automatically generated by Square Webhooks.
            <br>Log in to the <a href="https://squareup.com/dashboard">Square Dashboard</a> for more details.
          </p>
        </div>
      `,
    });
  }

  // Send SMS for HIGH risk if enabled
  if (riskLevel === "HIGH" && shouldSendSmsAlert(alertSettings)) {
    await sendSmsAlert(
      alertSettings,
      `🚨 HIGH RISK PAYMENT: $${amountInDollars} - Payment ${payment.id} flagged for fraud. Review immediately in admin panel.`
    );
  }

  console.log(`[Square Webhook] Flagged payment ${payment.id} saved and notifications sent`);
}

// Process payment hold webhook
async function processPaymentHold(payment: any) {
  if (!payment.delayed_until) {
    return;
  }

  console.log(`[Square Webhook] Processing payment hold: ${payment.id}`);

  // Check if already flagged
  const existing = await db.getFlaggedPaymentBySquareId(payment.id);
  if (existing) {
    // Update hold status
    await db.updateFlaggedPaymentHold(payment.id, {
      isHeld: true,
      delayedUntil: new Date(payment.delayed_until),
      delayAction: payment.delay_action || null,
    });
    return;
  }

  // Get alert settings
  const alertSettings = await getAlertSettings();
  const recipients = alertSettings.emailRecipients || [COMPANY_INFO.emails.admin];

  const timestamp = new Date().toLocaleString("en-US", { timeZone: "America/New_York" });
  const amountInDollars = payment.amount_money?.amount
    ? (Number(payment.amount_money.amount) / 100).toFixed(2)
    : "Unknown";

  // Save to database
  await db.createFlaggedPayment({
    squarePaymentId: payment.id,
    orderNumber: payment.order_id || null,
    orderType: "purchase",
    customerEmail: payment.buyer_email_address || null,
    customerName: null,
    amount: amountInDollars,
    currency: payment.amount_money?.currency || "USD",
    riskLevel: payment.risk_evaluation?.risk_level || null,
    riskEvaluatedAt: payment.risk_evaluation?.created_at ? new Date(payment.risk_evaluation.created_at) : null,
    isHeld: true,
    delayedUntil: new Date(payment.delayed_until),
    delayAction: payment.delay_action || null,
    paymentStatus: payment.status || "UNKNOWN",
    reviewStatus: "pending",
    adminNotifiedAt: new Date(),
    notificationSent: true,
  });

  // Send email notification
  for (const recipient of recipients) {
    await sendEmail({
      to: recipient,
      subject: `⏳ Square Webhook Alert: Payment Hold - ${payment.id}`,
      emailType: "admin",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #f59e0b;">⏳ Payment Funds Being Held</h2>
          
          <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 15px 0;">
            <p style="margin: 0;">Square is holding funds for this payment pending review.</p>
            <p style="margin: 5px 0 0 0;"><strong>Delay Action:</strong> ${payment.delay_action || "PENDING"}</p>
          </div>
          
          <h3>Payment Details</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Payment ID:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${payment.id}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Amount:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">$${amountInDollars} ${payment.amount_money?.currency || "USD"}</td></tr>
            ${payment.buyer_email_address ? `<tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Customer Email:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${payment.buyer_email_address}</td></tr>` : ""}
            <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Status:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${payment.status}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Delayed Until:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${payment.delayed_until}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Notification Time:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${timestamp} EST</td></tr>
          </table>
          
          <div style="margin-top: 20px; padding: 15px; background: #f3f4f6; border-radius: 8px;">
            <h4 style="margin-top: 0;">What This Means:</h4>
            <ul style="margin-bottom: 0;">
              <li>Funds are temporarily held by Square for review</li>
              <li>The hold will be released or action taken by: ${payment.delayed_until}</li>
              <li>Check Square Dashboard for hold reason and status updates</li>
              <li>Do not ship until payment is fully cleared</li>
            </ul>
          </div>
          
          <p style="margin-top: 20px; color: #6b7280; font-size: 12px;">
            This notification was automatically generated by Square Webhooks.
            <br>Log in to the <a href="https://squareup.com/dashboard">Square Dashboard</a> for more details.
          </p>
        </div>
      `,
    });
  }

  console.log(`[Square Webhook] Payment hold ${payment.id} saved and notifications sent`);
}

// Helper to extract event category from event type
function getEventCategory(eventType: string): string {
  const prefix = eventType.split(".")[0];
  const categoryMap: Record<string, string> = {
    payment: "payment",
    dispute: "dispute",
    terminal: "terminal",
    subscription: "subscription",
    payout: "payout",
    refund: "refund",
  };
  return categoryMap[prefix] || "other";
}

// Helper to extract object data from event
function extractEventData(event: any): {
  objectId: string | null;
  amount: string | null;
  currency: string | null;
  status: string | null;
} {
  const data = event.data?.object;
  if (!data) return { objectId: null, amount: null, currency: null, status: null };
  
  // Different event types have different object structures
  const payment = data.payment;
  const dispute = data.dispute;
  const terminal = data.action || data.checkout || data.refund;
  const subscription = data.subscription;
  const payout = data.payout;
  const refund = data.refund;
  
  const obj = payment || dispute || terminal || subscription || payout || refund || data;
  
  return {
    objectId: obj?.id || null,
    amount: obj?.amount_money?.amount ? (Number(obj.amount_money.amount) / 100).toFixed(2) : null,
    currency: obj?.amount_money?.currency || null,
    status: obj?.status || obj?.state || null,
  };
}

// Main webhook handler
router.post("/webhooks", express.raw({ type: "application/json" }), async (req, res) => {
  const signature = req.headers["x-square-hmacsha256-signature"] as string;
  const webhookUrl = `${req.protocol}://${req.get("host")}${req.originalUrl}`;
  const signatureKey = process.env.SQUARE_WEBHOOK_SIGNATURE_KEY || "";

  // Get body as string for signature verification
  const bodyString = typeof req.body === "string" ? req.body : req.body.toString();

  // Verify signature
  if (!verifySquareSignature(bodyString, signature, webhookUrl, signatureKey)) {
    console.error("[Square Webhook] Invalid signature");
    return res.status(401).json({ error: "Invalid signature" });
  }

  try {
    const event = typeof req.body === "string" ? JSON.parse(req.body) : JSON.parse(req.body.toString());
    const eventType = event.type;
    const eventId = event.event_id;
    const merchantId = event.merchant_id;
    const locationId = event.location_id;
    const eventCreatedAt = event.created_at ? new Date(event.created_at) : null;
    
    console.log(`[Square Webhook] Received event: ${eventType} (${eventId})`);

    // Check for duplicate event
    const existingEvent = await getSquareWebhookEventByEventId(eventId);
    if (existingEvent) {
      console.log(`[Square Webhook] Duplicate event ${eventId}, skipping`);
      return res.status(200).json({ received: true, duplicate: true });
    }

    // Extract event data
    const eventCategory = getEventCategory(eventType);
    const { objectId, amount, currency, status } = extractEventData(event);

    // Log the event to database
    let processingError: string | null = null;
    try {
      await createSquareWebhookEvent({
        eventId,
        eventType,
        eventCategory,
        merchantId,
        locationId,
        objectId,
        amount,
        currency,
        status,
        payload: JSON.stringify(event, null, 2),
        processed: true,
        eventCreatedAt,
      });
      console.log(`[Square Webhook] Event ${eventId} logged to database`);
    } catch (logError: any) {
      console.error(`[Square Webhook] Failed to log event ${eventId}:`, logError);
      processingError = logError.message;
    }

    // Process payment-specific events
    const payment = event.data?.object?.payment;
    if (payment) {
      switch (eventType) {
        case "payment.created":
        case "payment.updated":
          // Check for risk evaluation
          if (payment.risk_evaluation) {
            await processRiskEvaluation(payment, eventType);
          }
          // Check for payment holds
          if (payment.delayed_until) {
            await processPaymentHold(payment);
          }
          break;

        case "payment.risk_evaluation.updated":
          await processRiskEvaluation(payment, eventType);
          break;
      }
    }

    // Log other event types for visibility
    if (!payment) {
      console.log(`[Square Webhook] Non-payment event logged: ${eventType}`);
    }

    return res.status(200).json({ received: true });
  } catch (error: any) {
    console.error("[Square Webhook] Processing error:", error);
    return res.status(500).json({ error: "Webhook processing failed" });
  }
});

// Health check endpoint
router.get("/webhooks/health", (req, res) => {
  res.json({
    status: "ok",
    signatureKeyConfigured: !!process.env.SQUARE_WEBHOOK_SIGNATURE_KEY,
    timestamp: new Date().toISOString(),
  });
});

export default router;
