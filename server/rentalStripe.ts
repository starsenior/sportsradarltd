/**
 * Rental Stripe Service
 * Handles payment processing for rentals
 */

import Stripe from 'stripe';

let stripeInstance: Stripe | null = null;

function getStripe(): Stripe {
  if (!stripeInstance) {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      throw new Error('STRIPE_SECRET_KEY not configured');
    }
    stripeInstance = new Stripe(secretKey, { apiVersion: '2024-06-20' });
  }
  return stripeInstance;
}

export async function isPrepaidCard(paymentMethodId: string): Promise<boolean> {
  try {
    const stripe = getStripe();
    const pm = await stripe.paymentMethods.retrieve(paymentMethodId);
    return pm.card?.funding === 'prepaid';
  } catch {
    return false;
  }
}

export async function createRentalPayment(params: {
  customerId: string;
  paymentMethodId: string;
  rentalAmount: number;
  depositAmount: number;
  shippingAmount: number;
  returnShippingAmount: number;
  description: string;
  metadata: Record<string, string>;
}): Promise<{ success: boolean; paymentIntentId?: string; error?: string }> {
  try {
    const stripe = getStripe();
    
    if (await isPrepaidCard(params.paymentMethodId)) {
      return { success: false, error: 'Prepaid cards not accepted for rentals.' };
    }

    const total = Math.round((params.rentalAmount + params.shippingAmount + params.returnShippingAmount + params.depositAmount) * 100);

    const pi = await stripe.paymentIntents.create({
      amount: total,
      currency: 'usd',
      customer: params.customerId,
      payment_method: params.paymentMethodId,
      confirm: true,
      description: params.description,
      metadata: { ...params.metadata, type: 'rental' },
      automatic_payment_methods: { enabled: true, allow_redirects: 'never' },
    });

    return pi.status === 'succeeded' 
      ? { success: true, paymentIntentId: pi.id }
      : { success: false, error: `Payment status: ${pi.status}` };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function chargeOverdueFees(params: {
  customerId: string;
  paymentMethodId: string;
  amount: number;
  daysOverdue: number;
  orderNumber: string;
  rentalOrderId: number;
}): Promise<{ success: boolean; paymentIntentId?: string; processingFee?: number; error?: string }> {
  try {
    const stripe = getStripe();
    const pi = await stripe.paymentIntents.create({
      amount: Math.round(params.amount * 100),
      currency: 'usd',
      customer: params.customerId,
      payment_method: params.paymentMethodId,
      confirm: true,
      description: `Overdue charges - ${params.daysOverdue} days - Order ${params.orderNumber}`,
      metadata: { type: 'overdue', rentalOrderId: String(params.rentalOrderId) },
      automatic_payment_methods: { enabled: true, allow_redirects: 'never' },
    });

    if (pi.status === 'succeeded') {
      return { success: true, paymentIntentId: pi.id, processingFee: params.amount * 0.038 + 0.30 };
    }
    return { success: false, error: `Status: ${pi.status}` };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function refundDeposit(params: {
  paymentIntentId: string;
  refundAmount: number;
  reason: string;
}): Promise<{ success: boolean; refundId?: string; error?: string }> {
  try {
    const stripe = getStripe();
    const refund = await stripe.refunds.create({
      payment_intent: params.paymentIntentId,
      amount: Math.round(params.refundAmount * 100),
      reason: 'requested_by_customer',
      metadata: { reason: params.reason },
    });
    return { success: true, refundId: refund.id };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function getOrCreateCustomer(params: { email: string; name: string; userId?: string }): Promise<string> {
  const stripe = getStripe();
  const existing = await stripe.customers.list({ email: params.email, limit: 1 });
  if (existing.data.length > 0) return existing.data[0].id;
  const customer = await stripe.customers.create({ email: params.email, name: params.name, metadata: { userId: params.userId || '' } });
  return customer.id;
}

export async function getCardLast4(paymentMethodId: string): Promise<string> {
  try {
    const stripe = getStripe();
    const pm = await stripe.paymentMethods.retrieve(paymentMethodId);
    return pm.card?.last4 || '****';
  } catch {
    return '****';
  }
}

export async function createSetupIntent(customerId: string): Promise<{ clientSecret: string }> {
  const stripe = getStripe();
  const setupIntent = await stripe.setupIntents.create({
    customer: customerId,
    payment_method_types: ['card'],
    usage: 'off_session', // Allow charging later without customer present
  });
  return { clientSecret: setupIntent.client_secret || '' };
}

export async function getCardDetails(paymentMethodId: string): Promise<{ last4: string; brand: string; funding: string }> {
  try {
    const stripe = getStripe();
    const pm = await stripe.paymentMethods.retrieve(paymentMethodId);
    return {
      last4: pm.card?.last4 || '****',
      brand: pm.card?.brand || 'unknown',
      funding: pm.card?.funding || 'unknown',
    };
  } catch {
    return { last4: '****', brand: 'unknown', funding: 'unknown' };
  }
}

export async function getActualStripeFee(paymentIntentId: string): Promise<number> {
  try {
    const stripe = getStripe();
    const pi = await stripe.paymentIntents.retrieve(paymentIntentId, { expand: ['latest_charge.balance_transaction'] });
    const charge = pi.latest_charge as Stripe.Charge;
    const bt = charge?.balance_transaction as Stripe.BalanceTransaction;
    return bt?.fee ? bt.fee / 100 : (pi.amount / 100) * 0.038 + 0.30;
  } catch {
    return 0;
  }
}


/**
 * Charge a specific amount to a customer's saved card
 * Used for buy-out purchases and other manual charges
 */
export async function chargeCard(params: {
  customerId: string;
  paymentMethodId: string;
  amount: number;
  description: string;
  metadata?: Record<string, string>;
}): Promise<{ success: boolean; paymentIntentId?: string; chargeId?: string; error?: string }> {
  try {
    const stripe = getStripe();
    
    const pi = await stripe.paymentIntents.create({
      amount: Math.round(params.amount * 100), // Convert to cents
      currency: 'usd',
      customer: params.customerId,
      payment_method: params.paymentMethodId,
      confirm: true,
      description: params.description,
      metadata: { ...params.metadata, type: 'buy_out' },
      automatic_payment_methods: { enabled: true, allow_redirects: 'never' },
    });

    if (pi.status === 'succeeded') {
      const chargeId = typeof pi.latest_charge === 'string' 
        ? pi.latest_charge 
        : pi.latest_charge?.id;
      return { 
        success: true, 
        paymentIntentId: pi.id,
        chargeId: chargeId || undefined,
      };
    }
    return { success: false, error: `Payment status: ${pi.status}` };
  } catch (e: any) {
    console.error('chargeCard error:', e);
    return { success: false, error: e.message };
  }
}
