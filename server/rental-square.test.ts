/**
 * Rental Square Payment Integration Tests
 * Tests the Square payment service for rental operations
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the Square SDK
vi.mock('square', () => ({
  SquareClient: vi.fn().mockImplementation(() => ({
    customers: {
      search: vi.fn().mockResolvedValue({ customers: [] }),
      create: vi.fn().mockResolvedValue({ 
        customer: { id: 'sq_cust_123' } 
      }),
    },
    cards: {
      create: vi.fn().mockResolvedValue({
        card: {
          id: 'sq_card_123',
          last4: '4242',
          cardBrand: 'VISA',
          expMonth: 12,
          expYear: 2027,
          prepaidType: 'NOT_PREPAID',
        },
      }),
      get: vi.fn().mockResolvedValue({
        card: {
          id: 'sq_card_123',
          last4: '4242',
          cardBrand: 'VISA',
          expMonth: 12,
          expYear: 2027,
          prepaidType: 'NOT_PREPAID',
        },
      }),
      disable: vi.fn().mockResolvedValue({}),
      list: vi.fn().mockResolvedValue({
        cards: [
          {
            id: 'sq_card_123',
            last4: '4242',
            cardBrand: 'VISA',
            expMonth: 12,
            expYear: 2027,
            enabled: true,
          },
        ],
      }),
    },
    payments: {
      create: vi.fn().mockResolvedValue({
        payment: {
          id: 'sq_pay_123',
          status: 'COMPLETED',
          receiptUrl: 'https://squareup.com/receipt/123',
          amountMoney: { amount: BigInt(10000), currency: 'USD' },
        },
      }),
      get: vi.fn().mockResolvedValue({
        payment: {
          id: 'sq_pay_123',
          status: 'COMPLETED',
          receiptUrl: 'https://squareup.com/receipt/123',
          amountMoney: { amount: BigInt(10000), currency: 'USD' },
          processingFee: [{ amountMoney: { amount: BigInt(320), currency: 'USD' } }],
        },
      }),
    },
    refunds: {
      refundPayment: vi.fn().mockResolvedValue({
        refund: {
          id: 'sq_refund_123',
          status: 'COMPLETED',
        },
      }),
    },
  })),
  SquareEnvironment: {
    Sandbox: 'https://connect.squareupsandbox.com',
    Production: 'https://connect.squareup.com',
  },
}));

// Set environment variable before importing the module
process.env.SQUARE_ACCESS_TOKEN = 'sandbox-test-token';

// Import after mocking
import * as rentalSquare from './rentalSquare';

describe('Rental Square Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getOrCreateCustomer', () => {
    it('should create a new customer when none exists', async () => {
      const customerId = await rentalSquare.getOrCreateCustomer({
        email: 'test@example.com',
        name: 'John Doe',
      });

      expect(customerId).toBe('sq_cust_123');
    });
  });

  describe('saveCardOnFile', () => {
    it('should save a card and return card details', async () => {
      const result = await rentalSquare.saveCardOnFile({
        customerId: 'sq_cust_123',
        cardNonce: 'cnon_test_123',
      });

      expect(result.cardId).toBe('sq_card_123');
      expect(result.last4).toBe('4242');
      expect(result.brand).toBe('VISA');
    });
  });

  describe('getCardDetails', () => {
    it('should return card details for a valid card ID', async () => {
      const details = await rentalSquare.getCardDetails('sq_card_123');

      expect(details.last4).toBe('4242');
      expect(details.brand).toBe('VISA');
      expect(details.expMonth).toBe(12);
      expect(details.expYear).toBe(2027);
    });
  });

  describe('isPrepaidCard', () => {
    it('should return false for non-prepaid cards', async () => {
      const isPrepaid = await rentalSquare.isPrepaidCard('sq_card_123');
      expect(isPrepaid).toBe(false);
    });
  });

  describe('chargeCard', () => {
    it('should successfully charge a card', async () => {
      const result = await rentalSquare.chargeCard({
        customerId: 'sq_cust_123',
        cardId: 'sq_card_123',
        amount: 100.00,
        description: 'Test charge',
        orderNumber: 'RNT-TEST-001',
      });

      expect(result.success).toBe(true);
      expect(result.paymentId).toBe('sq_pay_123');
      expect(result.receiptUrl).toBe('https://squareup.com/receipt/123');
    });
  });

  describe('createRentalPayment', () => {
    it('should process rental payment with deposit and rental amount', async () => {
      const result = await rentalSquare.createRentalPayment({
        customerId: 'sq_cust_123',
        cardId: 'sq_card_123',
        rentalAmount: 50.00,
        depositAmount: 200.00,
        shippingAmount: 15.00,
        returnShippingAmount: 15.00,
        description: 'Rental: Speed Gun - Order RNT-TEST-001',
        orderNumber: 'RNT-TEST-001',
      });

      expect(result.success).toBe(true);
      expect(result.paymentId).toBe('sq_pay_123');
    });
  });

  describe('chargeOverdueFees', () => {
    it('should charge overdue fees and calculate processing fee', async () => {
      const result = await rentalSquare.chargeOverdueFees({
        customerId: 'sq_cust_123',
        cardId: 'sq_card_123',
        amount: 25.00,
        daysOverdue: 5,
        orderNumber: 'RNT-TEST-001',
        rentalOrderId: 1,
      });

      expect(result.success).toBe(true);
      expect(result.paymentId).toBe('sq_pay_123');
      // Processing fee should be approximately 2.9% + $0.30
      expect(result.processingFee).toBeCloseTo(1.025, 2);
    });
  });

  describe('refundPayment', () => {
    it('should successfully refund a payment', async () => {
      const result = await rentalSquare.refundPayment({
        paymentId: 'sq_pay_123',
        refundAmount: 200.00,
        reason: 'Deposit refund - equipment returned in good condition',
      });

      expect(result.success).toBe(true);
      expect(result.refundId).toBe('sq_refund_123');
    });
  });

  describe('getPaymentDetails', () => {
    it('should return payment details with processing fee', async () => {
      const details = await rentalSquare.getPaymentDetails('sq_pay_123');

      expect(details.amount).toBe(100.00);
      expect(details.processingFee).toBe(3.20);
      expect(details.netAmount).toBe(96.80);
      expect(details.status).toBe('COMPLETED');
      expect(details.receiptUrl).toBe('https://squareup.com/receipt/123');
    });
  });

  describe('disableCard', () => {
    it('should successfully disable a card', async () => {
      const result = await rentalSquare.disableCard('sq_card_123');
      expect(result.success).toBe(true);
    });
  });

  describe('listCustomerCards', () => {
    it('should return list of enabled cards for a customer', async () => {
      const cards = await rentalSquare.listCustomerCards('sq_cust_123');

      expect(cards).toHaveLength(1);
      expect(cards[0].cardId).toBe('sq_card_123');
      expect(cards[0].last4).toBe('4242');
      expect(cards[0].brand).toBe('VISA');
    });
  });
});
