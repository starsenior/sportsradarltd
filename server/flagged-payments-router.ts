/**
 * Flagged Payments Router
 * Admin endpoints for reviewing and taking action on flagged payments
 */

import { z } from "zod";
import { router, protectedProcedure } from "./_core/trpc";
import * as db from "./db";
import { refundSquarePayment } from "./square-payment";
import { SquareClient } from "square";

// Initialize Square client for payment actions
const squareClient = new SquareClient({
  token: process.env.SQUARE_ACCESS_TOKEN || "",
});

export const flaggedPaymentsRouter = router({
  /**
   * Get all flagged payments with optional filters
   */
  getAll: protectedProcedure
    .input(z.object({
      reviewStatus: z.enum(['pending', 'approved', 'voided', 'refunded', 'monitoring']).optional(),
      riskLevel: z.enum(['PENDING', 'NORMAL', 'MODERATE', 'HIGH']).optional(),
      orderType: z.enum(['purchase', 'rental']).optional(),
    }).optional())
    .query(async ({ input }) => {
      return await db.getAllFlaggedPayments(input);
    }),

  /**
   * Get pending flagged payments (for dashboard badge count)
   */
  getPending: protectedProcedure
    .query(async () => {
      return await db.getPendingFlaggedPayments();
    }),

  /**
   * Get flagged payment statistics
   */
  getStats: protectedProcedure
    .query(async () => {
      return await db.getFlaggedPaymentStats();
    }),

  /**
   * Get a single flagged payment by ID
   */
  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      return await db.getFlaggedPaymentById(input.id);
    }),

  /**
   * Approve a flagged payment (mark as reviewed and safe)
   */
  approve: protectedProcedure
    .input(z.object({
      id: z.number(),
      notes: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const payment = await db.getFlaggedPaymentById(input.id);
      if (!payment) {
        throw new Error("Flagged payment not found");
      }

      await db.updateFlaggedPaymentReview(input.id, {
        reviewStatus: 'approved',
        reviewedBy: ctx.user?.id,
        reviewNotes: input.notes || 'Payment approved after review',
        actionTaken: 'approved',
      });

      return { success: true, message: "Payment approved successfully" };
    }),

  /**
   * Mark payment for continued monitoring
   */
  monitor: protectedProcedure
    .input(z.object({
      id: z.number(),
      notes: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const payment = await db.getFlaggedPaymentById(input.id);
      if (!payment) {
        throw new Error("Flagged payment not found");
      }

      await db.updateFlaggedPaymentReview(input.id, {
        reviewStatus: 'monitoring',
        reviewedBy: ctx.user?.id,
        reviewNotes: input.notes || 'Payment marked for continued monitoring',
        actionTaken: 'none',
      });

      return { success: true, message: "Payment marked for monitoring" };
    }),

  /**
   * Void/Cancel a payment (before it's completed)
   */
  void: protectedProcedure
    .input(z.object({
      id: z.number(),
      notes: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const payment = await db.getFlaggedPaymentById(input.id);
      if (!payment) {
        throw new Error("Flagged payment not found");
      }

      // Try to cancel the payment in Square
      try {
        await squareClient.payments.cancel({
          paymentId: payment.squarePaymentId,
        });
      } catch (error: any) {
        // Payment might already be completed, can't void
        if (error.message?.includes('COMPLETED')) {
          throw new Error("Cannot void a completed payment. Use refund instead.");
        }
        throw new Error(`Failed to void payment: ${error.message}`);
      }

      await db.updateFlaggedPaymentReview(input.id, {
        reviewStatus: 'voided',
        reviewedBy: ctx.user?.id,
        reviewNotes: input.notes || 'Payment voided due to fraud risk',
        actionTaken: 'voided',
      });

      return { success: true, message: "Payment voided successfully" };
    }),

  /**
   * Refund a payment (full or partial)
   */
  refund: protectedProcedure
    .input(z.object({
      id: z.number(),
      amount: z.number().optional(), // If not provided, full refund
      notes: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const payment = await db.getFlaggedPaymentById(input.id);
      if (!payment) {
        throw new Error("Flagged payment not found");
      }

      const refundAmount = input.amount || Number(payment.amount);
      const refundAmountCents = Math.round(refundAmount * 100);

      // Process refund through Square
      const { nanoid } = await import("nanoid");
      const refundResult = await refundSquarePayment(
        payment.squarePaymentId,
        { amount: refundAmountCents, currency: "USD" },
        `refund-${payment.squarePaymentId}-${nanoid(6)}`
      );

      if (!refundResult.success) {
        throw new Error(refundResult.error || "Refund failed");
      }

      const isPartialRefund = refundAmount < Number(payment.amount);

      await db.updateFlaggedPaymentReview(input.id, {
        reviewStatus: 'refunded',
        reviewedBy: ctx.user?.id,
        reviewNotes: input.notes || `${isPartialRefund ? 'Partial' : 'Full'} refund processed`,
        actionTaken: isPartialRefund ? 'partial_refund' : 'refunded',
        refundAmount: refundAmount.toFixed(2),
        refundId: refundResult.refund?.id,
      });

      return { 
        success: true, 
        message: `Refund of $${refundAmount.toFixed(2)} processed successfully`,
        refundId: refundResult.refund?.id,
      };
    }),

  /**
   * Get payment details from Square (for additional info)
   */
  getSquareDetails: protectedProcedure
    .input(z.object({ squarePaymentId: z.string() }))
    .query(async ({ input }) => {
      try {
        const response = await squareClient.payments.get({
          paymentId: input.squarePaymentId,
        });
        return response.payment;
      } catch (error: any) {
        throw new Error(`Failed to fetch payment details: ${error.message}`);
      }
    }),
});
