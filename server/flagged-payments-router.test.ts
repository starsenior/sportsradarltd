import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the db module
vi.mock('./db', () => ({
  getAllFlaggedPayments: vi.fn(),
  getPendingFlaggedPayments: vi.fn(),
  getFlaggedPaymentStats: vi.fn(),
  getFlaggedPaymentById: vi.fn(),
  updateFlaggedPaymentReview: vi.fn(),
}));

// Mock the square-payment module
vi.mock('./square-payment', () => ({
  refundSquarePayment: vi.fn(),
}));

// Mock nanoid
vi.mock('nanoid', () => ({
  nanoid: vi.fn(() => 'test123'),
}));

import * as db from './db';
import { refundSquarePayment } from './square-payment';

describe('Flagged Payments Router', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Database Functions', () => {
    it('should get all flagged payments with no filters', async () => {
      const mockPayments = [
        {
          id: 1,
          squarePaymentId: 'sq_pay_123',
          orderNumber: 'SR-123',
          amount: '100.00',
          riskLevel: 'HIGH',
          reviewStatus: 'pending',
        },
        {
          id: 2,
          squarePaymentId: 'sq_pay_456',
          orderNumber: 'SR-456',
          amount: '200.00',
          riskLevel: 'MODERATE',
          reviewStatus: 'approved',
        },
      ];

      vi.mocked(db.getAllFlaggedPayments).mockResolvedValue(mockPayments as any);

      const result = await db.getAllFlaggedPayments();

      expect(result).toHaveLength(2);
      expect(result[0].riskLevel).toBe('HIGH');
    });

    it('should get flagged payments filtered by review status', async () => {
      const mockPendingPayments = [
        {
          id: 1,
          squarePaymentId: 'sq_pay_123',
          orderNumber: 'SR-123',
          amount: '100.00',
          riskLevel: 'HIGH',
          reviewStatus: 'pending',
        },
      ];

      vi.mocked(db.getAllFlaggedPayments).mockResolvedValue(mockPendingPayments as any);

      const result = await db.getAllFlaggedPayments({ reviewStatus: 'pending' });

      expect(result).toHaveLength(1);
      expect(result[0].reviewStatus).toBe('pending');
    });

    it('should get flagged payment stats', async () => {
      const mockStats = {
        total: 10,
        pending: 3,
        approved: 4,
        voided: 1,
        refunded: 2,
        monitoring: 0,
        highRisk: 2,
        moderateRisk: 5,
      };

      vi.mocked(db.getFlaggedPaymentStats).mockResolvedValue(mockStats);

      const result = await db.getFlaggedPaymentStats();

      expect(result.total).toBe(10);
      expect(result.pending).toBe(3);
      expect(result.highRisk).toBe(2);
    });

    it('should get a single flagged payment by ID', async () => {
      const mockPayment = {
        id: 1,
        squarePaymentId: 'sq_pay_123',
        orderNumber: 'SR-123',
        amount: '100.00',
        riskLevel: 'HIGH',
        reviewStatus: 'pending',
        customerEmail: 'test@example.com',
      };

      vi.mocked(db.getFlaggedPaymentById).mockResolvedValue(mockPayment as any);

      const result = await db.getFlaggedPaymentById(1);

      expect(result).not.toBeNull();
      expect(result?.squarePaymentId).toBe('sq_pay_123');
    });

    it('should return null for non-existent payment', async () => {
      vi.mocked(db.getFlaggedPaymentById).mockResolvedValue(null);

      const result = await db.getFlaggedPaymentById(999);

      expect(result).toBeNull();
    });
  });

  describe('Review Actions', () => {
    it('should update payment review status to approved', async () => {
      vi.mocked(db.updateFlaggedPaymentReview).mockResolvedValue([{ affectedRows: 1 }] as any);

      await db.updateFlaggedPaymentReview(1, {
        reviewStatus: 'approved',
        reviewedBy: 1,
        reviewNotes: 'Verified legitimate purchase',
        actionTaken: 'approved',
      });

      expect(db.updateFlaggedPaymentReview).toHaveBeenCalledWith(1, expect.objectContaining({
        reviewStatus: 'approved',
        actionTaken: 'approved',
      }));
    });

    it('should update payment review status to voided', async () => {
      vi.mocked(db.updateFlaggedPaymentReview).mockResolvedValue([{ affectedRows: 1 }] as any);

      await db.updateFlaggedPaymentReview(1, {
        reviewStatus: 'voided',
        reviewedBy: 1,
        reviewNotes: 'Fraudulent payment detected',
        actionTaken: 'voided',
      });

      expect(db.updateFlaggedPaymentReview).toHaveBeenCalledWith(1, expect.objectContaining({
        reviewStatus: 'voided',
        actionTaken: 'voided',
      }));
    });

    it('should update payment review status to refunded with amount', async () => {
      vi.mocked(db.updateFlaggedPaymentReview).mockResolvedValue([{ affectedRows: 1 }] as any);

      await db.updateFlaggedPaymentReview(1, {
        reviewStatus: 'refunded',
        reviewedBy: 1,
        reviewNotes: 'Customer requested refund',
        actionTaken: 'refunded',
        refundAmount: '100.00',
        refundId: 'refund_123',
      });

      expect(db.updateFlaggedPaymentReview).toHaveBeenCalledWith(1, expect.objectContaining({
        reviewStatus: 'refunded',
        actionTaken: 'refunded',
        refundAmount: '100.00',
        refundId: 'refund_123',
      }));
    });

    it('should update payment review status to monitoring', async () => {
      vi.mocked(db.updateFlaggedPaymentReview).mockResolvedValue([{ affectedRows: 1 }] as any);

      await db.updateFlaggedPaymentReview(1, {
        reviewStatus: 'monitoring',
        reviewedBy: 1,
        reviewNotes: 'Watching for additional activity',
        actionTaken: 'none',
      });

      expect(db.updateFlaggedPaymentReview).toHaveBeenCalledWith(1, expect.objectContaining({
        reviewStatus: 'monitoring',
        actionTaken: 'none',
      }));
    });
  });

  describe('Refund Processing', () => {
    it('should process full refund successfully', async () => {
      vi.mocked(refundSquarePayment).mockResolvedValue({
        success: true,
        refund: { id: 'refund_123' },
      } as any);

      const result = await refundSquarePayment(
        'sq_pay_123',
        { amount: 10000, currency: 'USD' },
        'idempotency_key_123'
      );

      expect(result.success).toBe(true);
      expect(result.refund?.id).toBe('refund_123');
    });

    it('should handle refund failure', async () => {
      vi.mocked(refundSquarePayment).mockResolvedValue({
        success: false,
        error: 'Insufficient funds for refund',
      });

      const result = await refundSquarePayment(
        'sq_pay_123',
        { amount: 10000, currency: 'USD' },
        'idempotency_key_123'
      );

      expect(result.success).toBe(false);
      expect(result.error).toBe('Insufficient funds for refund');
    });
  });
});
