import { SquareClient, Square } from "square";
import { sendEmail } from './smtp-email';
import { COMPANY_INFO } from '../shared/constants';
import * as db from './db';

// Get Square credentials from environment
const squareAccessToken = process.env.SQUARE_ACCESS_TOKEN || "";

const client = new SquareClient({
  token: squareAccessToken,
});

export interface ProcessPaymentParams {
  sourceId: string; // Payment token from Square Web SDK
  amountMoney: {
    amount: number; // Amount in cents (bigint for Square SDK)
    currency: Square.Currency;
  };
  idempotencyKey: string; // Unique key to prevent duplicate charges
  customerId?: string;
  locationId?: string;
}

export async function processSquarePayment(params: ProcessPaymentParams) {
  try {
    const response = await client.payments.create({
      sourceId: params.sourceId,
      idempotencyKey: params.idempotencyKey,
      amountMoney: {
        amount: BigInt(params.amountMoney.amount),
        currency: params.amountMoney.currency,
      },
      ...(params.customerId && { customerId: params.customerId }),
      ...(params.locationId && { locationId: params.locationId }),
    });

    return {
      success: true,
      payment: response.payment,
    };
  } catch (error: any) {
    console.error("Square payment error:", error);
    return {
      success: false,
      error: error.message || "Payment processing failed",
    };
  }
}

/**
 * Check payment for fraud risk and notify owner if flagged
 */
export async function checkPaymentRiskAndNotify(
  payment: Square.Payment,
  orderNumber?: string,
  customerEmail?: string
): Promise<{ hasRisk: boolean; riskLevel?: string }> {
  // Check if risk_evaluation exists (only for sellers opted into risk evaluations)
  const riskEvaluation = payment.riskEvaluation;
  
  if (!riskEvaluation) {
    return { hasRisk: false };
  }

  const riskLevel = riskEvaluation.riskLevel;
  
  // Only notify for MODERATE or HIGH risk levels
  if (riskLevel === 'MODERATE' || riskLevel === 'HIGH') {
    const timestamp = new Date().toLocaleString('en-US', { timeZone: 'America/New_York' });
    const amountInDollars = payment.amountMoney?.amount 
      ? (Number(payment.amountMoney.amount) / 100).toFixed(2) 
      : 'Unknown';
    
    const riskEmoji = riskLevel === 'HIGH' ? '🚨' : '⚠️';
    const riskColor = riskLevel === 'HIGH' ? '#dc2626' : '#f59e0b';
    
    await sendEmail({
      to: COMPANY_INFO.emails.admin,
      subject: `${riskEmoji} Square Payment Flagged: ${riskLevel} Risk - ${orderNumber || payment.id}`,
      emailType: 'admin',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: ${riskColor};">${riskEmoji} Payment Flagged for Review</h2>
          
          <div style="background: ${riskLevel === 'HIGH' ? '#fee2e2' : '#fef3c7'}; border-left: 4px solid ${riskColor}; padding: 15px; margin: 15px 0;">
            <p style="margin: 0;"><strong>Risk Level:</strong> ${riskLevel}</p>
            <p style="margin: 5px 0 0 0;">Square has flagged this payment for potential fraud.</p>
          </div>
          
          <h3>Payment Details</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Payment ID:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${payment.id}</td></tr>
            ${orderNumber ? `<tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Order Number:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${orderNumber}</td></tr>` : ''}
            <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Amount:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">$${amountInDollars} ${payment.amountMoney?.currency || 'USD'}</td></tr>
            ${customerEmail ? `<tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Customer Email:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${customerEmail}</td></tr>` : ''}
            <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Status:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${payment.status}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Risk Evaluated At:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${riskEvaluation.createdAt || 'N/A'}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Notification Time:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${timestamp} EST</td></tr>
          </table>
          
          <div style="margin-top: 20px; padding: 15px; background: #f3f4f6; border-radius: 8px;">
            <h4 style="margin-top: 0;">Recommended Actions:</h4>
            <ul style="margin-bottom: 0;">
              <li>Review the order details and customer information</li>
              <li>Verify the shipping address matches billing address</li>
              <li>Consider contacting the customer to verify the order</li>
              <li>Check Square Dashboard for more risk details</li>
              ${riskLevel === 'HIGH' ? '<li><strong>Consider canceling/refunding if suspicious</strong></li>' : ''}
            </ul>
          </div>
          
          <p style="margin-top: 20px; color: #6b7280; font-size: 12px;">
            This notification was automatically generated by the Sports Radar Ltd payment system.
            <br>Log in to the <a href="https://squareup.com/dashboard">Square Dashboard</a> for more details.
          </p>
        </div>
      `,
    });
    
    console.log(`[FRAUD ALERT] Payment ${payment.id} flagged with ${riskLevel} risk level`);
    return { hasRisk: true, riskLevel };
  }
  
  return { hasRisk: false, riskLevel };
}

/**
 * Check if payment has funds held and notify owner
 */
export async function checkPaymentHoldAndNotify(
  payment: Square.Payment,
  orderNumber?: string,
  customerEmail?: string
): Promise<{ isHeld: boolean; delayedUntil?: string }> {
  // Check if payment has a delayed_until field (funds are held)
  const delayedUntil = payment.delayedUntil;
  const delayAction = payment.delayAction;
  
  // If there's a delay and the payment isn't completed yet, funds may be held
  if (delayedUntil && payment.status !== 'COMPLETED') {
    const timestamp = new Date().toLocaleString('en-US', { timeZone: 'America/New_York' });
    const amountInDollars = payment.amountMoney?.amount 
      ? (Number(payment.amountMoney.amount) / 100).toFixed(2) 
      : 'Unknown';
    
    await sendEmail({
      to: COMPANY_INFO.emails.admin,
      subject: `⏳ Square Payment Hold: Funds Delayed - ${orderNumber || payment.id}`,
      emailType: 'admin',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #f59e0b;">⏳ Payment Funds Being Held</h2>
          
          <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 15px 0;">
            <p style="margin: 0;">Square is holding funds for this payment pending review.</p>
            <p style="margin: 5px 0 0 0;"><strong>Delay Action:</strong> ${delayAction || 'PENDING'}</p>
          </div>
          
          <h3>Payment Details</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Payment ID:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${payment.id}</td></tr>
            ${orderNumber ? `<tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Order Number:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${orderNumber}</td></tr>` : ''}
            <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Amount:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">$${amountInDollars} ${payment.amountMoney?.currency || 'USD'}</td></tr>
            ${customerEmail ? `<tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Customer Email:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${customerEmail}</td></tr>` : ''}
            <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Status:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${payment.status}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Delayed Until:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${delayedUntil}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Notification Time:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${timestamp} EST</td></tr>
          </table>
          
          <div style="margin-top: 20px; padding: 15px; background: #f3f4f6; border-radius: 8px;">
            <h4 style="margin-top: 0;">What This Means:</h4>
            <ul style="margin-bottom: 0;">
              <li>Funds are temporarily held by Square for review</li>
              <li>The hold will be released or action taken by: ${delayedUntil}</li>
              <li>Check Square Dashboard for hold reason and status updates</li>
              <li>Do not ship until payment is fully cleared</li>
            </ul>
          </div>
          
          <p style="margin-top: 20px; color: #6b7280; font-size: 12px;">
            This notification was automatically generated by the Sports Radar Ltd payment system.
            <br>Log in to the <a href="https://squareup.com/dashboard">Square Dashboard</a> for more details.
          </p>
        </div>
      `,
    });
    
    console.log(`[PAYMENT HOLD] Payment ${payment.id} has funds held until ${delayedUntil}`);
    return { isHeld: true, delayedUntil };
  }
  
  return { isHeld: false };
}

/**
 * Combined check for both fraud risk and payment holds
 * Saves flagged payments to database for admin review
 */
export async function checkPaymentAndNotify(
  payment: Square.Payment,
  orderNumber?: string,
  customerEmail?: string,
  customerName?: string,
  orderType: 'purchase' | 'rental' = 'purchase'
): Promise<{
  hasRisk: boolean;
  riskLevel?: string;
  isHeld: boolean;
  delayedUntil?: string;
  flaggedPaymentId?: number;
}> {
  const [riskResult, holdResult] = await Promise.all([
    checkPaymentRiskAndNotify(payment, orderNumber, customerEmail),
    checkPaymentHoldAndNotify(payment, orderNumber, customerEmail),
  ]);
  
  // If payment has risk or is held, save to database for admin review
  let flaggedPaymentId: number | undefined;
  
  if (riskResult.hasRisk || holdResult.isHeld) {
    try {
      // Check if already exists
      const existing = await db.getFlaggedPaymentBySquareId(payment.id || '');
      
      if (!existing && payment.id) {
        const amountInDollars = payment.amountMoney?.amount 
          ? (Number(payment.amountMoney.amount) / 100).toFixed(2) 
          : '0.00';
        
        const result = await db.createFlaggedPayment({
          squarePaymentId: payment.id,
          orderNumber: orderNumber || null,
          orderType,
          customerEmail: customerEmail || null,
          customerName: customerName || null,
          amount: amountInDollars,
          currency: (payment.amountMoney?.currency as string) || 'USD',
          riskLevel: (riskResult.riskLevel as 'PENDING' | 'NORMAL' | 'MODERATE' | 'HIGH') || null,
          riskEvaluatedAt: payment.riskEvaluation?.createdAt ? new Date(payment.riskEvaluation.createdAt) : null,
          isHeld: holdResult.isHeld,
          delayedUntil: holdResult.delayedUntil ? new Date(holdResult.delayedUntil) : null,
          delayAction: payment.delayAction || null,
          paymentStatus: payment.status || 'UNKNOWN',
          reviewStatus: 'pending',
          adminNotifiedAt: new Date(),
          notificationSent: true,
        });
        
        flaggedPaymentId = result[0]?.insertId;
        console.log(`[FLAGGED PAYMENT] Saved to database with ID: ${flaggedPaymentId}`);
      } else if (existing) {
        flaggedPaymentId = existing.id;
      }
    } catch (error) {
      console.error('[FLAGGED PAYMENT] Failed to save to database:', error);
    }
  }
  
  return {
    ...riskResult,
    ...holdResult,
    flaggedPaymentId,
  };
}

export async function refundSquarePayment(
  paymentId: string,
  amountMoney: { amount: number; currency: Square.Currency },
  idempotencyKey: string
) {
  try {
    const response = await client.refunds.refundPayment({
      paymentId,
      idempotencyKey,
      amountMoney: {
        amount: BigInt(amountMoney.amount),
        currency: amountMoney.currency,
      },
    });

    return {
      success: true,
      refund: response.refund,
    };
  } catch (error: any) {
    console.error("Square refund error:", error);
    return {
      success: false,
      error: error.message || "Refund processing failed",
    };
  }
}
