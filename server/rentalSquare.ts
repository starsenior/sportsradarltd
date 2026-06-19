/**
 * Rental Square Service
 * Handles payment processing for rentals using Square SDK v43
 */

import { SquareClient, SquareEnvironment } from 'square';
import { checkPaymentAndNotify } from './square-payment';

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
 * Get or create a Square customer by email
 */
export async function getOrCreateCustomer(params: { 
  email: string; 
  name: string; 
  phone?: string;
}): Promise<string> {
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
    return searchResult.customers[0].id!;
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
    idempotencyKey: `customer-${params.email}-${Date.now()}`,
  });
  
  if (!createResult.customer?.id) {
    throw new Error('Failed to create Square customer');
  }
  
  return createResult.customer.id;
}

/**
 * Save a card on file for a customer using a card nonce from Web Payments SDK
 */
export async function saveCardOnFile(params: {
  customerId: string;
  cardNonce: string;
  verificationToken?: string;
}): Promise<{ 
  cardId: string; 
  last4: string; 
  brand: string;
  expMonth: number;
  expYear: number;
}> {
  const client = getSquare();
  
  const result = await client.cards.create({
    idempotencyKey: `card-${params.customerId}-${Date.now()}`,
    sourceId: params.cardNonce,
    verificationToken: params.verificationToken,
    card: {
      customerId: params.customerId,
    },
  });
  
  if (!result.card) {
    const errors = result.errors?.map(e => e.detail).join(', ') || 'Unknown error';
    throw new Error(`Failed to save card: ${errors}`);
  }
  
  const card = result.card;
  return {
    cardId: card.id!,
    last4: card.last4 || '****',
    brand: card.cardBrand || 'UNKNOWN',
    expMonth: card.expMonth || 0,
    expYear: card.expYear || 0,
  };
}

/**
 * Get card details from a saved card ID
 */
export async function getCardDetails(cardId: string): Promise<{
  last4: string;
  brand: string;
  expMonth: number;
  expYear: number;
}> {
  try {
    const client = getSquare();
    const result = await client.cards.get(cardId);
    
    if (!result.card) {
      return { last4: '****', brand: 'UNKNOWN', expMonth: 0, expYear: 0 };
    }
    
    const card = result.card;
    return {
      last4: card.last4 || '****',
      brand: card.cardBrand || 'UNKNOWN',
      expMonth: card.expMonth || 0,
      expYear: card.expYear || 0,
    };
  } catch {
    return { last4: '****', brand: 'UNKNOWN', expMonth: 0, expYear: 0 };
  }
}

/**
 * Check if a card is prepaid (Square's card object has prepaidType field)
 */
export async function isPrepaidCard(cardId: string): Promise<boolean> {
  try {
    const client = getSquare();
    const result = await client.cards.get(cardId);
    
    if (!result.card) {
      return false;
    }
    
    // Square returns prepaidType field for prepaid cards
    const card = result.card;
    return card.prepaidType === 'PREPAID';
  } catch {
    return false;
  }
}

/**
 * Create a payment using a saved card on file
 */
export async function chargeCard(params: {
  customerId: string;
  cardId: string;
  amount: number; // in dollars
  description: string;
  orderNumber?: string;
  metadata?: Record<string, string>;
}): Promise<{ 
  success: boolean; 
  paymentId?: string; 
  receiptUrl?: string;
  error?: string;
}> {
  try {
    const client = getSquare();
    
    // Convert dollars to cents (Square uses smallest currency unit)
    const amountMoney = {
      amount: BigInt(Math.round(params.amount * 100)),
      currency: 'USD' as const,
    };
    
    const result = await client.payments.create({
      idempotencyKey: `payment-${params.orderNumber || 'rental'}-${Date.now()}`,
      sourceId: params.cardId,
      amountMoney,
      customerId: params.customerId,
      note: params.description,
      referenceId: params.orderNumber,
      autocomplete: true, // Automatically complete the payment
    });
    
    if (result.payment?.status === 'COMPLETED') {
      // Check for fraud risk and payment holds - notify admin if flagged
      const riskCheck = await checkPaymentAndNotify(
        result.payment,
        params.orderNumber,
        undefined // Customer email not available here
      );
      
      if (riskCheck.hasRisk || riskCheck.isHeld) {
        console.log(`[RENTAL PAYMENT ALERT] Order ${params.orderNumber}: Risk=${riskCheck.riskLevel || 'none'}, Held=${riskCheck.isHeld}`);
      }
      
      return {
        success: true,
        paymentId: result.payment.id,
        receiptUrl: result.payment.receiptUrl,
      };
    }
    
    const errors = result.errors?.map(e => e.detail).join(', ') || 'Payment not completed';
    return { success: false, error: errors };
  } catch (e: any) {
    console.error('Square chargeCard error:', e);
    return { success: false, error: e.message || 'Payment failed' };
  }
}

/**
 * Process rental payment (deposit + first rental payment + shipping)
 */
export async function createRentalPayment(params: {
  customerId: string;
  cardId: string;
  rentalAmount: number;
  depositAmount: number;
  shippingAmount: number;
  returnShippingAmount: number;
  description: string;
  orderNumber: string;
  metadata?: Record<string, string>;
}): Promise<{ 
  success: boolean; 
  paymentId?: string; 
  receiptUrl?: string;
  error?: string;
}> {
  const total = params.rentalAmount + params.depositAmount + params.shippingAmount + params.returnShippingAmount;
  
  return chargeCard({
    customerId: params.customerId,
    cardId: params.cardId,
    amount: total,
    description: params.description,
    orderNumber: params.orderNumber,
    metadata: {
      ...params.metadata,
      type: 'rental',
      rentalAmount: params.rentalAmount.toString(),
      depositAmount: params.depositAmount.toString(),
      shippingAmount: params.shippingAmount.toString(),
    },
  });
}

/**
 * Charge overdue fees to a saved card
 */
export async function chargeOverdueFees(params: {
  customerId: string;
  cardId: string;
  amount: number;
  daysOverdue: number;
  orderNumber: string;
  rentalOrderId: number;
}): Promise<{ 
  success: boolean; 
  paymentId?: string; 
  processingFee?: number;
  error?: string;
}> {
  const result = await chargeCard({
    customerId: params.customerId,
    cardId: params.cardId,
    amount: params.amount,
    description: `Overdue charges - ${params.daysOverdue} days - Order ${params.orderNumber}`,
    orderNumber: `${params.orderNumber}-OVERDUE-${Date.now()}`,
    metadata: {
      type: 'overdue',
      rentalOrderId: String(params.rentalOrderId),
      daysOverdue: String(params.daysOverdue),
    },
  });
  
  if (result.success) {
    // Square processing fee is approximately 2.9% + $0.30
    const processingFee = params.amount * 0.029 + 0.30;
    return { ...result, processingFee };
  }
  
  return result;
}

/**
 * Refund a payment (for deposit refunds)
 */
export async function refundPayment(params: {
  paymentId: string;
  refundAmount: number;
  reason: string;
}): Promise<{ 
  success: boolean; 
  refundId?: string; 
  error?: string;
}> {
  try {
    const client = getSquare();
    
    const result = await client.refunds.refundPayment({
      idempotencyKey: `refund-${params.paymentId}-${Date.now()}`,
      paymentId: params.paymentId,
      amountMoney: {
        amount: BigInt(Math.round(params.refundAmount * 100)),
        currency: 'USD' as const,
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
    console.error('Square refundPayment error:', e);
    return { success: false, error: e.message || 'Refund failed' };
  }
}

/**
 * Get payment details including processing fee
 */
export async function getPaymentDetails(paymentId: string): Promise<{
  amount: number;
  processingFee: number;
  netAmount: number;
  status: string;
  receiptUrl?: string;
}> {
  try {
    const client = getSquare();
    const result = await client.payments.get(paymentId);
    
    if (!result.payment) {
      return { amount: 0, processingFee: 0, netAmount: 0, status: 'UNKNOWN' };
    }
    
    const payment = result.payment;
    const amount = Number(payment.amountMoney?.amount || 0n) / 100;
    
    // Get processing fees from the payment
    const processingFee = payment.processingFee?.reduce((sum, fee) => {
      return sum + Number(fee.amountMoney?.amount || 0n);
    }, 0) || 0;
    const processingFeeInDollars = processingFee / 100;
    
    return {
      amount,
      processingFee: processingFeeInDollars,
      netAmount: amount - processingFeeInDollars,
      status: payment.status || 'UNKNOWN',
      receiptUrl: payment.receiptUrl,
    };
  } catch {
    return { amount: 0, processingFee: 0, netAmount: 0, status: 'UNKNOWN' };
  }
}

/**
 * Disable a saved card (when customer requests removal or contract ends)
 */
export async function disableCard(cardId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const client = getSquare();
    await client.cards.disable(cardId);
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message || 'Failed to disable card' };
  }
}

/**
 * List all saved cards for a customer
 */
export async function listCustomerCards(customerId: string): Promise<Array<{
  cardId: string;
  last4: string;
  brand: string;
  expMonth: number;
  expYear: number;
}>> {
  try {
    const client = getSquare();
    const result = await client.cards.list({ customerId });
    
    if (!result.cards) {
      return [];
    }
    
    return result.cards
      .filter(card => card.enabled)
      .map(card => ({
        cardId: card.id!,
        last4: card.last4 || '****',
        brand: card.cardBrand || 'UNKNOWN',
        expMonth: card.expMonth || 0,
        expYear: card.expYear || 0,
      }));
  } catch {
    return [];
  }
}
