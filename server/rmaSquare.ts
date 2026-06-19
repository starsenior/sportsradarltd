/**
 * RMA Square Service
 * Handles payment processing for RMA repair charges using Square SDK
 */

import { SquareClient, SquareEnvironment, Square } from 'square';
import { checkPaymentAndNotify } from './square-payment';
import { nanoid } from 'nanoid';

let squareClient: SquareClient | null = null;

function getSquare(): SquareClient {
  if (!squareClient) {
    const accessToken = process.env.SQUARE_ACCESS_TOKEN;
    if (!accessToken) {
      throw new Error('SQUARE_ACCESS_TOKEN not configured');
    }
    
    // Use sandbox environment for testing, production for live
    const environment = accessToken.startsWith('sandbox-') 
      ? SquareEnvironment.Sandbox 
      : SquareEnvironment.Production;
    
    squareClient = new SquareClient({
      token: accessToken,
      environment,
    });
  }
  return squareClient;
}

/**
 * Get or create a Square customer for RMA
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
    const client = getSquare();
    
    // Search for existing customer by email
    const searchResult = await client.customers.search({
      query: {
        filter: {
          emailAddress: {
            exact: params.email,
          },
        },
      },
    });
    
    if (searchResult.customers && searchResult.customers.length > 0) {
      return { success: true, customerId: searchResult.customers[0].id };
    }
    
    // Create new customer
    const nameParts = params.name.split(' ');
    const givenName = nameParts[0] || params.name;
    const familyName = nameParts.slice(1).join(' ') || '';
    
    const createResult = await client.customers.create({
      emailAddress: params.email,
      givenName,
      familyName: familyName || undefined,
      phoneNumber: params.phone,
      address: params.address ? {
        addressLine1: params.address.line1,
        addressLine2: params.address.line2,
        locality: params.address.city,
        administrativeDistrictLevel1: params.address.state,
        postalCode: params.address.postal_code,
        country: params.address.country as Square.Country,
      } : undefined,
      idempotencyKey: `rma-customer-${params.email}-${Date.now()}`,
    });
    
    if (!createResult.customer?.id) {
      return { success: false, error: 'Failed to create Square customer' };
    }
    
    return { success: true, customerId: createResult.customer.id };
  } catch (e: any) {
    console.error('getOrCreateRMACustomer error:', e);
    return { success: false, error: e.message || 'Failed to get or create customer' };
  }
}

/**
 * Create a Square Invoice for RMA charges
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
    const client = getSquare();
    
    // Get or create customer
    const customerResult = await getOrCreateRMACustomer({
      email: params.customerEmail,
      name: params.customerName,
    });
    
    if (!customerResult.success || !customerResult.customerId) {
      return { success: false, error: customerResult.error || 'Failed to get customer' };
    }
    
    // Get primary location
    const locationsResult = await client.locations.list();
    const primaryLocation = locationsResult.locations?.find(l => l.status === 'ACTIVE');
    if (!primaryLocation?.id) {
      return { success: false, error: 'No active Square location found' };
    }
    
    // Calculate due date (default 30 days)
    const dueDate = params.dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const dueDateStr = dueDate.toISOString().split('T')[0]; // YYYY-MM-DD format
    
    // Create order with line items first
    const orderResult = await client.orders.create({
      order: {
        locationId: primaryLocation.id,
        customerId: customerResult.customerId,
        referenceId: params.rmaNumber,
        lineItems: params.lineItems.map(item => ({
          name: `${item.itemNumber} - ${item.description}`,
          quantity: String(item.quantity),
          basePriceMoney: {
            amount: BigInt(Math.round(item.unitPrice * 100)),
            currency: 'USD' as Square.Currency,
          },
        })),
      },
      idempotencyKey: `rma-order-${params.rmaId}-${Date.now()}`,
    });
    
    if (!orderResult.order?.id) {
      return { success: false, error: 'Failed to create order for invoice' };
    }
    
    // Create invoice
    const invoiceResult = await client.invoices.create({
      invoice: {
        orderId: orderResult.order.id,
        locationId: primaryLocation.id,
        primaryRecipient: {
          customerId: customerResult.customerId,
        },
        paymentRequests: [{
          requestType: 'BALANCE',
          dueDate: dueDateStr,
          automaticPaymentSource: 'NONE',
          reminders: [
            { relativeScheduledDays: -7, message: `Reminder: Payment for RMA ${params.rmaNumber} is due in 7 days.` },
            { relativeScheduledDays: -1, message: `Reminder: Payment for RMA ${params.rmaNumber} is due tomorrow.` },
            { relativeScheduledDays: 1, message: `Payment for RMA ${params.rmaNumber} is now overdue.` },
          ],
        }],
        deliveryMethod: params.sendEmail ? 'EMAIL' : 'SHARE_MANUALLY',
        title: `RMA Repair Charges - ${params.rmaNumber}`,
        description: `Repair charges for RMA ${params.rmaNumber}`,
        acceptedPaymentMethods: {
          card: true,
          squareGiftCard: false,
          bankAccount: false,
          buyNowPayLater: false,
          cashAppPay: false,
        },
      },
      idempotencyKey: `rma-invoice-${params.rmaId}-${Date.now()}`,
    });
    
    if (!invoiceResult.invoice?.id) {
      return { success: false, error: 'Failed to create invoice' };
    }
    
    // Publish the invoice to make it payable
    const publishResult = await client.invoices.publish({
      invoiceId: invoiceResult.invoice.id,
      version: invoiceResult.invoice.version || 0,
      idempotencyKey: `rma-invoice-publish-${params.rmaId}-${Date.now()}`,
    });
    
    if (!publishResult.invoice) {
      return { success: false, error: 'Failed to publish invoice' };
    }
    
    return {
      success: true,
      invoiceId: publishResult.invoice.id,
      invoiceNumber: publishResult.invoice.invoiceNumber,
      invoiceUrl: publishResult.invoice.publicUrl,
    };
  } catch (e: any) {
    console.error('createRMAInvoice error:', e);
    return { success: false, error: e.message || 'Failed to create invoice' };
  }
}

/**
 * Create a Square Payment Link for RMA charges
 * Simple link that can be sent to customer via email
 */
export async function createRMAPaymentLink(params: {
  rmaId: number;
  rmaNumber: string;
  amount: number;
  description: string;
  customerEmail?: string;
  redirectUrl?: string;
}): Promise<{ success: boolean; paymentLinkId?: string; paymentLinkUrl?: string; orderId?: string; error?: string }> {
  try {
    const client = getSquare();
    
    // Get primary location
    const locationsResult = await client.locations.list();
    const primaryLocation = locationsResult.locations?.find(l => l.status === 'ACTIVE');
    if (!primaryLocation?.id) {
      return { success: false, error: 'No active Square location found' };
    }
    
    // Create a quick pay order with payment link
    const result = await client.checkout.createPaymentLink({
      idempotencyKey: `rma-paylink-${params.rmaId}-${nanoid(8)}`,
      quickPay: {
        name: `RMA Repair - ${params.rmaNumber}`,
        priceMoney: {
          amount: BigInt(Math.round(params.amount * 100)),
          currency: 'USD' as Square.Currency,
        },
        locationId: primaryLocation.id,
      },
      checkoutOptions: {
        redirectUrl: params.redirectUrl || `${process.env.VITE_APP_URL || ''}/support/rma-status?rma=${params.rmaNumber}&paid=true`,
        askForShippingAddress: false,
        acceptedPaymentMethods: {
          applePay: true,
          googlePay: true,
          cashAppPay: false,
          afterpayClearpay: false,
        },
      },
      prePopulatedData: params.customerEmail ? {
        buyerEmail: params.customerEmail,
      } : undefined,
    });
    
    if (!result.paymentLink) {
      return { success: false, error: 'Failed to create payment link' };
    }
    
    return {
      success: true,
      paymentLinkId: result.paymentLink.id,
      paymentLinkUrl: result.paymentLink.url,
      orderId: result.paymentLink.orderId,
    };
  } catch (e: any) {
    console.error('createRMAPaymentLink error:', e);
    return { success: false, error: e.message || 'Failed to create payment link' };
  }
}

/**
 * Check payment status for an RMA invoice
 */
export async function checkRMAPaymentStatus(params: {
  invoiceId?: string;
  paymentLinkOrderId?: string;
}): Promise<{ 
  success: boolean; 
  status: 'pending' | 'paid' | 'failed' | 'cancelled';
  paidAt?: Date;
  error?: string 
}> {
  try {
    const client = getSquare();
    
    if (params.invoiceId) {
      const invoiceResult = await client.invoices.get({ invoiceId: params.invoiceId });
      const invoice = invoiceResult.invoice;
      
      if (!invoice) {
        return { success: false, status: 'pending', error: 'Invoice not found' };
      }
      
      switch (invoice.status) {
        case 'PAID':
          // Get payment date from payment requests
          const paymentRequest = invoice.paymentRequests?.[0];
          const paidAt = paymentRequest?.computedAmountMoney?.amount 
            ? new Date() // Square doesn't provide exact paid date in invoice
            : undefined;
          return { success: true, status: 'paid', paidAt };
        case 'CANCELED':
        case 'REFUNDED':
          return { success: true, status: 'cancelled' };
        case 'PAYMENT_PENDING':
        case 'PARTIALLY_PAID':
        case 'SCHEDULED':
        case 'UNPAID':
        default:
          return { success: true, status: 'pending' };
      }
    }
    
    if (params.paymentLinkOrderId) {
      // Check order payment status
      const orderResult = await client.orders.get({ orderId: params.paymentLinkOrderId });
      const order = orderResult.order;
      
      if (!order) {
        return { success: false, status: 'pending', error: 'Order not found' };
      }
      
      // Check if order has been paid
      const totalMoney = order.totalMoney?.amount || 0n;
      const totalCollected = order.tenders?.reduce((sum, tender) => {
        return sum + (tender.amountMoney?.amount || 0n);
      }, 0n) || 0n;
      
      if (totalCollected >= totalMoney && totalMoney > 0n) {
        return { success: true, status: 'paid', paidAt: new Date() };
      }
      
      if (order.state === 'CANCELED') {
        return { success: true, status: 'cancelled' };
      }
      
      return { success: true, status: 'pending' };
    }
    
    return { success: false, status: 'pending', error: 'No invoice or order ID provided' };
  } catch (e: any) {
    console.error('checkRMAPaymentStatus error:', e);
    return { success: false, status: 'pending', error: e.message };
  }
}

/**
 * Process a direct payment for RMA charges using a card token
 */
export async function processRMAPayment(params: {
  rmaId: number;
  rmaNumber: string;
  sourceId: string; // Card token from Square Web Payments SDK
  amount: number;
  customerEmail: string;
  customerName: string;
  description?: string;
}): Promise<{
  success: boolean;
  paymentId?: string;
  receiptUrl?: string;
  error?: string;
}> {
  try {
    const client = getSquare();
    
    // Get or create customer
    const customerResult = await getOrCreateRMACustomer({
      email: params.customerEmail,
      name: params.customerName,
    });
    
    const result = await client.payments.create({
      sourceId: params.sourceId,
      idempotencyKey: `rma-payment-${params.rmaId}-${nanoid(8)}`,
      amountMoney: {
        amount: BigInt(Math.round(params.amount * 100)),
        currency: 'USD' as Square.Currency,
      },
      customerId: customerResult.customerId,
      note: params.description || `RMA Repair Charges - ${params.rmaNumber}`,
      referenceId: params.rmaNumber,
      autocomplete: true,
    });
    
    if (result.payment?.status === 'COMPLETED') {
      // Check for fraud risk
      await checkPaymentAndNotify(
        result.payment,
        params.rmaNumber,
        params.customerEmail,
        params.customerName,
        'purchase'
      );
      
      return {
        success: true,
        paymentId: result.payment.id,
        receiptUrl: result.payment.receiptUrl,
      };
    }
    
    const errors = result.errors?.map(e => e.detail).join(', ') || 'Payment not completed';
    return { success: false, error: errors };
  } catch (e: any) {
    console.error('processRMAPayment error:', e);
    return { success: false, error: e.message || 'Payment processing failed' };
  }
}

/**
 * Refund an RMA payment
 */
export async function refundRMAPayment(params: {
  paymentId: string;
  amount: number;
  reason: string;
}): Promise<{
  success: boolean;
  refundId?: string;
  error?: string;
}> {
  try {
    const client = getSquare();
    
    const result = await client.refunds.refundPayment({
      idempotencyKey: `rma-refund-${params.paymentId}-${nanoid(8)}`,
      paymentId: params.paymentId,
      amountMoney: {
        amount: BigInt(Math.round(params.amount * 100)),
        currency: 'USD' as Square.Currency,
      },
      reason: params.reason,
    });
    
    if (result.refund?.status === 'COMPLETED' || result.refund?.status === 'PENDING') {
      return {
        success: true,
        refundId: result.refund.id,
      };
    }
    
    const errors = result.errors?.map(e => e.detail).join(', ') || 'Refund failed';
    return { success: false, error: errors };
  } catch (e: any) {
    console.error('refundRMAPayment error:', e);
    return { success: false, error: e.message || 'Refund processing failed' };
  }
}

/**
 * Cancel an unpaid invoice
 */
export async function cancelRMAInvoice(invoiceId: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const client = getSquare();
    
    // Get current invoice version
    const invoiceResult = await client.invoices.get({ invoiceId });
    if (!invoiceResult.invoice) {
      return { success: false, error: 'Invoice not found' };
    }
    
    // Can only cancel unpaid invoices
    if (invoiceResult.invoice.status === 'PAID') {
      return { success: false, error: 'Cannot cancel a paid invoice' };
    }
    
    const cancelResult = await client.invoices.cancel({
      invoiceId,
      version: invoiceResult.invoice.version || 0,
    });
    
    if (cancelResult.invoice?.status === 'CANCELED') {
      return { success: true };
    }
    
    return { success: false, error: 'Failed to cancel invoice' };
  } catch (e: any) {
    console.error('cancelRMAInvoice error:', e);
    return { success: false, error: e.message || 'Failed to cancel invoice' };
  }
}

/**
 * Delete a payment link
 */
export async function deleteRMAPaymentLink(paymentLinkId: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const client = getSquare();
    
    await client.checkout.deletePaymentLink({ id: paymentLinkId });
    return { success: true };
  } catch (e: any) {
    console.error('deleteRMAPaymentLink error:', e);
    return { success: false, error: e.message || 'Failed to delete payment link' };
  }
}
