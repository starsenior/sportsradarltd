/**
 * Rental Payment Router - Square payment processing for rentals
 */

import { z } from 'zod';
import { router, publicProcedure, protectedProcedure } from './_core/trpc';
import * as rentalSquare from './rentalSquare';

export const rentalPaymentRouter = router({
  /**
   * Create or get a Square customer for the rental
   * Returns customerId for use with card tokenization
   */
  createCustomer: publicProcedure.input(z.object({
    customerEmail: z.string().email(),
    customerName: z.string().min(1),
    phone: z.string().optional(),
  })).mutation(async ({ input }) => {
    const customerId = await rentalSquare.getOrCreateCustomer({
      email: input.customerEmail,
      name: input.customerName,
      phone: input.phone,
    });
    
    return { customerId };
  }),

  /**
   * Save a card on file using the nonce from Square Web Payments SDK
   * This replaces Stripe's SetupIntent flow
   */
  saveCard: publicProcedure.input(z.object({
    customerId: z.string(),
    cardNonce: z.string(), // From Square Web Payments SDK tokenization
    verificationToken: z.string().optional(), // From SCA verification if required
  })).mutation(async ({ input }) => {
    const cardDetails = await rentalSquare.saveCardOnFile({
      customerId: input.customerId,
      cardNonce: input.cardNonce,
      verificationToken: input.verificationToken,
    });
    
    // Check if it's a prepaid card
    const isPrepaid = await rentalSquare.isPrepaidCard(cardDetails.cardId);
    
    if (isPrepaid) {
      // Disable the card since we don't accept prepaid
      await rentalSquare.disableCard(cardDetails.cardId);
      return {
        success: false,
        error: 'Prepaid cards are not accepted for equipment rentals. Please use a credit or debit card.',
      };
    }
    
    return {
      success: true,
      cardId: cardDetails.cardId,
      cardLast4: cardDetails.last4,
      cardBrand: cardDetails.brand,
      expMonth: cardDetails.expMonth,
      expYear: cardDetails.expYear,
    };
  }),

  /**
   * Validate a saved card (check if prepaid, get details)
   */
  validateCard: publicProcedure.input(z.object({
    cardId: z.string(),
  })).mutation(async ({ input }) => {
    const isPrepaid = await rentalSquare.isPrepaidCard(input.cardId);
    const cardDetails = await rentalSquare.getCardDetails(input.cardId);
    
    return {
      isValid: !isPrepaid,
      isPrepaid,
      cardLast4: cardDetails.last4,
      cardBrand: cardDetails.brand,
      error: isPrepaid ? 'Prepaid cards are not accepted for equipment rentals. Please use a credit or debit card.' : null,
    };
  }),

  /**
   * Process rental payment (deposit + first rental payment + shipping)
   */
  processRentalPayment: publicProcedure.input(z.object({
    customerId: z.string(),
    cardId: z.string(),
    rentalAmount: z.number(),
    depositAmount: z.number(),
    shippingAmount: z.number().default(0),
    returnShippingAmount: z.number().default(0),
    orderNumber: z.string(),
    productName: z.string(),
    customerEmail: z.string().email(),
  })).mutation(async ({ input }) => {
    // First verify the card is not prepaid
    const isPrepaid = await rentalSquare.isPrepaidCard(input.cardId);
    if (isPrepaid) {
      return {
        success: false,
        error: 'Prepaid cards are not accepted for equipment rentals. Please use a credit or debit card.',
      };
    }

    // Process the payment
    const result = await rentalSquare.createRentalPayment({
      customerId: input.customerId,
      cardId: input.cardId,
      rentalAmount: input.rentalAmount,
      depositAmount: input.depositAmount,
      shippingAmount: input.shippingAmount,
      returnShippingAmount: input.returnShippingAmount,
      description: `Rental: ${input.productName} - Order ${input.orderNumber}`,
      orderNumber: input.orderNumber,
      metadata: {
        orderNumber: input.orderNumber,
        customerEmail: input.customerEmail,
        rentalAmount: input.rentalAmount.toString(),
        depositAmount: input.depositAmount.toString(),
      },
    });

    if (result.success) {
      const cardDetails = await rentalSquare.getCardDetails(input.cardId);
      return {
        success: true,
        paymentId: result.paymentId,
        receiptUrl: result.receiptUrl,
        cardLast4: cardDetails.last4,
        cardBrand: cardDetails.brand,
      };
    }

    return {
      success: false,
      error: result.error,
    };
  }),

  /**
   * Charge overdue fees to a saved card
   */
  chargeOverdueFees: protectedProcedure.input(z.object({
    customerId: z.string(),
    cardId: z.string(),
    amount: z.number(),
    daysOverdue: z.number(),
    orderNumber: z.string(),
    rentalOrderId: z.number(),
  })).mutation(async ({ input }) => {
    return rentalSquare.chargeOverdueFees({
      customerId: input.customerId,
      cardId: input.cardId,
      amount: input.amount,
      daysOverdue: input.daysOverdue,
      orderNumber: input.orderNumber,
      rentalOrderId: input.rentalOrderId,
    });
  }),

  /**
   * Refund deposit
   */
  refundDeposit: protectedProcedure.input(z.object({
    paymentId: z.string(),
    refundAmount: z.number(),
    reason: z.string(),
  })).mutation(async ({ input }) => {
    return rentalSquare.refundPayment({
      paymentId: input.paymentId,
      refundAmount: input.refundAmount,
      reason: input.reason,
    });
  }),

  /**
   * Charge card for buy-out or other manual charges
   */
  chargeCard: protectedProcedure.input(z.object({
    customerId: z.string(),
    cardId: z.string(),
    amount: z.number(),
    description: z.string(),
    orderNumber: z.string().optional(),
    metadata: z.record(z.string()).optional(),
  })).mutation(async ({ input }) => {
    return rentalSquare.chargeCard({
      customerId: input.customerId,
      cardId: input.cardId,
      amount: input.amount,
      description: input.description,
      orderNumber: input.orderNumber,
      metadata: input.metadata,
    });
  }),

  /**
   * Get payment details including processing fee
   */
  getPaymentDetails: protectedProcedure.input(z.object({
    paymentId: z.string(),
  })).query(async ({ input }) => {
    return rentalSquare.getPaymentDetails(input.paymentId);
  }),

  /**
   * List customer's saved cards
   */
  listCustomerCards: protectedProcedure.input(z.object({
    customerId: z.string(),
  })).query(async ({ input }) => {
    return rentalSquare.listCustomerCards(input.customerId);
  }),

  /**
   * Disable a saved card
   */
  disableCard: protectedProcedure.input(z.object({
    cardId: z.string(),
  })).mutation(async ({ input }) => {
    return rentalSquare.disableCard(input.cardId);
  }),
});
