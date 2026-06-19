/**
 * RMA Stripe Service
 * Handles payment processing for RMA repair charges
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

/**
 * Create a Stripe Checkout Session for RMA payment
 * Customer will be redirected to Stripe to pay
 */
export async function createRMACheckoutSession(params: {
  rmaId: number;
  rmaNumber: string;
  customerEmail: string;
  customerName: string;
  amount: number; // Total amount in dollars
  repairCharges: number;
  partsCharges: number;
  shippingCharges: number;
  lineItems: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
  }>;
  successUrl: string;
  cancelUrl: string;
}): Promise<{ success: boolean; sessionId?: string; checkoutUrl?: string; error?: string }> {
  try {
    const stripe = getStripe();
    
    // Create line items for Stripe Checkout
    const stripeLineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = params.lineItems.map(item => ({
      price_data: {
        currency: 'usd',
        product_data: {
          name: item.description,
        },
        unit_amount: Math.round(item.unitPrice * 100), // Convert to cents
      },
      quantity: item.quantity,
    }));

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      customer_email: params.customerEmail,
      line_items: stripeLineItems,
      success_url: params.successUrl,
      cancel_url: params.cancelUrl,
      metadata: {
        type: 'rma_repair',
        rmaId: String(params.rmaId),
        rmaNumber: params.rmaNumber,
        repairCharges: String(params.repairCharges),
        partsCharges: String(params.partsCharges),
        shippingCharges: String(params.shippingCharges),
      },
      payment_intent_data: {
        description: `RMA Repair Charges - ${params.rmaNumber}`,
        metadata: {
          type: 'rma_repair',
          rmaId: String(params.rmaId),
          rmaNumber: params.rmaNumber,
        },
      },
    });

    return {
      success: true,
      sessionId: session.id,
      checkoutUrl: session.url || undefined,
    };
  } catch (e: any) {
    console.error('createRMACheckoutSession error:', e);
    return { success: false, error: e.message };
  }
}

/**
 * Create a Payment Link for RMA charges
 * Can be sent to customer via email
 */
export async function createRMAPaymentLink(params: {
  rmaId: number;
  rmaNumber: string;
  amount: number;
  description: string;
}): Promise<{ success: boolean; paymentLinkId?: string; paymentLinkUrl?: string; error?: string }> {
  try {
    const stripe = getStripe();
    
    // Create a price for this specific RMA
    const price = await stripe.prices.create({
      currency: 'usd',
      unit_amount: Math.round(params.amount * 100),
      product_data: {
        name: `RMA Repair - ${params.rmaNumber}`,
        metadata: {
          type: 'rma_repair',
          rmaId: String(params.rmaId),
          rmaNumber: params.rmaNumber,
        },
      },
    });

    const paymentLink = await stripe.paymentLinks.create({
      line_items: [{ price: price.id, quantity: 1 }],
      metadata: {
        type: 'rma_repair',
        rmaId: String(params.rmaId),
        rmaNumber: params.rmaNumber,
      },
      after_completion: {
        type: 'redirect',
        redirect: {
          url: `${process.env.VITE_APP_URL || ''}/support/rma-status?rma=${params.rmaNumber}&paid=true`,
        },
      },
    });

    return {
      success: true,
      paymentLinkId: paymentLink.id,
      paymentLinkUrl: paymentLink.url,
    };
  } catch (e: any) {
    console.error('createRMAPaymentLink error:', e);
    return { success: false, error: e.message };
  }
}

/**
 * Create a Stripe Invoice for RMA charges
 * More formal, includes itemized charges
 */
export async function createRMAInvoice(params: {
  rmaId: number;
  rmaNumber: string;
  customerEmail: string;
  customerName: string;
  lineItems: Array<{
    itemNumber: string;
    description: string;
    quantity: number;
    unitPrice: number;
  }>;
  dueDate?: Date;
  sendEmail?: boolean;
}): Promise<{ 
  success: boolean; 
  invoiceId?: string; 
  invoiceNumber?: string;
  invoiceUrl?: string; 
  error?: string 
}> {
  try {
    const stripe = getStripe();
    
    // Get or create customer
    let customerId: string;
    const existingCustomers = await stripe.customers.list({ email: params.customerEmail, limit: 1 });
    if (existingCustomers.data.length > 0) {
      customerId = existingCustomers.data[0].id;
    } else {
      const customer = await stripe.customers.create({
        email: params.customerEmail,
        name: params.customerName,
        metadata: { source: 'rma' },
      });
      customerId = customer.id;
    }

    // Create invoice
    const invoice = await stripe.invoices.create({
      customer: customerId,
      collection_method: 'send_invoice',
      days_until_due: params.dueDate 
        ? Math.ceil((params.dueDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
        : 30,
      metadata: {
        type: 'rma_repair',
        rmaId: String(params.rmaId),
        rmaNumber: params.rmaNumber,
      },
      description: `Repair charges for RMA ${params.rmaNumber}`,
    });

    // Add line items
    for (const item of params.lineItems) {
      await stripe.invoiceItems.create({
        customer: customerId,
        invoice: invoice.id,
        description: `${item.itemNumber} - ${item.description}`,
        quantity: item.quantity,
        unit_amount: Math.round(item.unitPrice * 100),
        currency: 'usd',
      });
    }

    // Finalize the invoice
    const finalizedInvoice = await stripe.invoices.finalizeInvoice(invoice.id);

    // Optionally send the invoice email
    if (params.sendEmail) {
      await stripe.invoices.sendInvoice(invoice.id);
    }

    return {
      success: true,
      invoiceId: finalizedInvoice.id,
      invoiceNumber: finalizedInvoice.number || undefined,
      invoiceUrl: finalizedInvoice.hosted_invoice_url || undefined,
    };
  } catch (e: any) {
    console.error('createRMAInvoice error:', e);
    return { success: false, error: e.message };
  }
}

/**
 * Check payment status for an RMA
 */
export async function checkRMAPaymentStatus(params: {
  invoiceId?: string;
  checkoutSessionId?: string;
}): Promise<{ 
  success: boolean; 
  status: 'pending' | 'paid' | 'failed' | 'cancelled';
  paidAt?: Date;
  error?: string 
}> {
  try {
    const stripe = getStripe();
    
    if (params.invoiceId) {
      const invoice = await stripe.invoices.retrieve(params.invoiceId);
      if (invoice.status === 'paid') {
        return { 
          success: true, 
          status: 'paid',
          paidAt: invoice.status_transitions.paid_at 
            ? new Date(invoice.status_transitions.paid_at * 1000) 
            : undefined,
        };
      } else if (invoice.status === 'void' || invoice.status === 'uncollectible') {
        return { success: true, status: 'cancelled' };
      }
      return { success: true, status: 'pending' };
    }
    
    if (params.checkoutSessionId) {
      const session = await stripe.checkout.sessions.retrieve(params.checkoutSessionId);
      if (session.payment_status === 'paid') {
        return { success: true, status: 'paid' };
      } else if (session.status === 'expired') {
        return { success: true, status: 'cancelled' };
      }
      return { success: true, status: 'pending' };
    }
    
    return { success: false, status: 'pending', error: 'No invoice or session ID provided' };
  } catch (e: any) {
    console.error('checkRMAPaymentStatus error:', e);
    return { success: false, status: 'pending', error: e.message };
  }
}

/**
 * Get or create a Stripe customer for RMA
 */
export async function getOrCreateRMACustomer(params: { 
  email: string; 
  name: string;
  phone?: string;
  address?: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postal_code: string;
    country: string;
  };
}): Promise<{ success: boolean; customerId?: string; error?: string }> {
  try {
    const stripe = getStripe();
    
    const existingCustomers = await stripe.customers.list({ email: params.email, limit: 1 });
    if (existingCustomers.data.length > 0) {
      return { success: true, customerId: existingCustomers.data[0].id };
    }
    
    const customer = await stripe.customers.create({
      email: params.email,
      name: params.name,
      phone: params.phone,
      address: params.address,
      metadata: { source: 'rma' },
    });
    
    return { success: true, customerId: customer.id };
  } catch (e: any) {
    console.error('getOrCreateRMACustomer error:', e);
    return { success: false, error: e.message };
  }
}
