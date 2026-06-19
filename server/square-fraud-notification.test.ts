import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Square } from 'square';

// Mock the smtp-email module
vi.mock('./smtp-email', () => ({
  sendEmail: vi.fn().mockResolvedValue(true),
}));

// Mock the shared constants
vi.mock('../shared/constants', () => ({
  COMPANY_INFO: {
    name: 'Sports Radar Ltd',
    emails: {
      admin: 'admin@sportsradarltd.com',
    },
  },
}));

import { 
  checkPaymentRiskAndNotify, 
  checkPaymentHoldAndNotify,
  checkPaymentAndNotify 
} from './square-payment';
import { sendEmail } from './smtp-email';

describe('Square Fraud Notification', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('checkPaymentRiskAndNotify', () => {
    it('should not notify for NORMAL risk level', async () => {
      const payment: Partial<Square.Payment> = {
        id: 'test_payment_123',
        status: 'COMPLETED',
        amountMoney: { amount: BigInt(10000), currency: 'USD' },
        riskEvaluation: {
          riskLevel: 'NORMAL',
          createdAt: '2026-01-03T12:00:00Z',
        },
      };

      const result = await checkPaymentRiskAndNotify(payment as Square.Payment, 'SR-123', 'test@example.com');

      expect(result.hasRisk).toBe(false);
      expect(result.riskLevel).toBe('NORMAL');
      expect(sendEmail).not.toHaveBeenCalled();
    });

    it('should notify for MODERATE risk level', async () => {
      const payment: Partial<Square.Payment> = {
        id: 'test_payment_456',
        status: 'COMPLETED',
        amountMoney: { amount: BigInt(50000), currency: 'USD' },
        riskEvaluation: {
          riskLevel: 'MODERATE',
          createdAt: '2026-01-03T12:00:00Z',
        },
      };

      const result = await checkPaymentRiskAndNotify(payment as Square.Payment, 'SR-456', 'customer@example.com');

      expect(result.hasRisk).toBe(true);
      expect(result.riskLevel).toBe('MODERATE');
      expect(sendEmail).toHaveBeenCalledTimes(1);
      expect(sendEmail).toHaveBeenCalledWith(expect.objectContaining({
        to: 'admin@sportsradarltd.com',
        subject: expect.stringContaining('MODERATE Risk'),
        emailType: 'admin',
      }));
    });

    it('should notify for HIGH risk level with urgent messaging', async () => {
      const payment: Partial<Square.Payment> = {
        id: 'test_payment_789',
        status: 'COMPLETED',
        amountMoney: { amount: BigInt(100000), currency: 'USD' },
        riskEvaluation: {
          riskLevel: 'HIGH',
          createdAt: '2026-01-03T12:00:00Z',
        },
      };

      const result = await checkPaymentRiskAndNotify(payment as Square.Payment, 'SR-789', 'suspicious@example.com');

      expect(result.hasRisk).toBe(true);
      expect(result.riskLevel).toBe('HIGH');
      expect(sendEmail).toHaveBeenCalledTimes(1);
      expect(sendEmail).toHaveBeenCalledWith(expect.objectContaining({
        to: 'admin@sportsradarltd.com',
        subject: expect.stringContaining('HIGH Risk'),
        html: expect.stringContaining('Consider canceling/refunding'),
      }));
    });

    it('should handle payment without risk evaluation', async () => {
      const payment: Partial<Square.Payment> = {
        id: 'test_payment_no_risk',
        status: 'COMPLETED',
        amountMoney: { amount: BigInt(5000), currency: 'USD' },
        // No riskEvaluation field
      };

      const result = await checkPaymentRiskAndNotify(payment as Square.Payment);

      expect(result.hasRisk).toBe(false);
      expect(result.riskLevel).toBeUndefined();
      expect(sendEmail).not.toHaveBeenCalled();
    });

    it('should not notify for PENDING risk evaluation', async () => {
      const payment: Partial<Square.Payment> = {
        id: 'test_payment_pending',
        status: 'COMPLETED',
        amountMoney: { amount: BigInt(5000), currency: 'USD' },
        riskEvaluation: {
          riskLevel: 'PENDING',
          createdAt: '2026-01-03T12:00:00Z',
        },
      };

      const result = await checkPaymentRiskAndNotify(payment as Square.Payment);

      expect(result.hasRisk).toBe(false);
      expect(result.riskLevel).toBe('PENDING');
      expect(sendEmail).not.toHaveBeenCalled();
    });
  });

  describe('checkPaymentHoldAndNotify', () => {
    it('should notify when payment has delayed_until and is not completed', async () => {
      const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      const payment: Partial<Square.Payment> = {
        id: 'test_payment_held',
        status: 'APPROVED', // Not completed yet
        amountMoney: { amount: BigInt(75000), currency: 'USD' },
        delayedUntil: futureDate,
        delayAction: 'COMPLETE',
      };

      const result = await checkPaymentHoldAndNotify(payment as Square.Payment, 'SR-HELD-123', 'customer@example.com');

      expect(result.isHeld).toBe(true);
      expect(result.delayedUntil).toBe(futureDate);
      expect(sendEmail).toHaveBeenCalledTimes(1);
      expect(sendEmail).toHaveBeenCalledWith(expect.objectContaining({
        to: 'admin@sportsradarltd.com',
        subject: expect.stringContaining('Payment Hold'),
        html: expect.stringContaining('Do not ship until payment is fully cleared'),
      }));
    });

    it('should not notify when payment is already completed', async () => {
      const payment: Partial<Square.Payment> = {
        id: 'test_payment_completed',
        status: 'COMPLETED',
        amountMoney: { amount: BigInt(75000), currency: 'USD' },
        delayedUntil: '2026-01-10T12:00:00Z',
        delayAction: 'COMPLETE',
      };

      const result = await checkPaymentHoldAndNotify(payment as Square.Payment);

      expect(result.isHeld).toBe(false);
      expect(sendEmail).not.toHaveBeenCalled();
    });

    it('should not notify when no delayed_until field', async () => {
      const payment: Partial<Square.Payment> = {
        id: 'test_payment_no_delay',
        status: 'APPROVED',
        amountMoney: { amount: BigInt(5000), currency: 'USD' },
        // No delayedUntil field
      };

      const result = await checkPaymentHoldAndNotify(payment as Square.Payment);

      expect(result.isHeld).toBe(false);
      expect(sendEmail).not.toHaveBeenCalled();
    });
  });

  describe('checkPaymentAndNotify (combined)', () => {
    it('should check both risk and hold status', async () => {
      const payment: Partial<Square.Payment> = {
        id: 'test_payment_both',
        status: 'APPROVED',
        amountMoney: { amount: BigInt(100000), currency: 'USD' },
        riskEvaluation: {
          riskLevel: 'HIGH',
          createdAt: '2026-01-03T12:00:00Z',
        },
        delayedUntil: '2026-01-10T12:00:00Z',
        delayAction: 'COMPLETE',
      };

      const result = await checkPaymentAndNotify(payment as Square.Payment, 'SR-BOTH-123', 'risky@example.com');

      expect(result.hasRisk).toBe(true);
      expect(result.riskLevel).toBe('HIGH');
      expect(result.isHeld).toBe(true);
      expect(result.delayedUntil).toBe('2026-01-10T12:00:00Z');
      // Both notifications should be sent
      expect(sendEmail).toHaveBeenCalledTimes(2);
    });

    it('should handle payment with no issues', async () => {
      const payment: Partial<Square.Payment> = {
        id: 'test_payment_clean',
        status: 'COMPLETED',
        amountMoney: { amount: BigInt(5000), currency: 'USD' },
        riskEvaluation: {
          riskLevel: 'NORMAL',
          createdAt: '2026-01-03T12:00:00Z',
        },
      };

      const result = await checkPaymentAndNotify(payment as Square.Payment, 'SR-CLEAN-123');

      expect(result.hasRisk).toBe(false);
      expect(result.isHeld).toBe(false);
      expect(sendEmail).not.toHaveBeenCalled();
    });
  });
});
