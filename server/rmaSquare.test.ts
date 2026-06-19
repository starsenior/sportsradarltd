/**
 * RMA Square Service Tests
 * Tests for Square payment integration for RMA repair charges
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the Square client
vi.mock('square', () => ({
  SquareClient: vi.fn().mockImplementation(() => ({
    customers: {
      search: vi.fn().mockResolvedValue({ customers: [] }),
      create: vi.fn().mockResolvedValue({ customer: { id: 'cust_123' } }),
    },
    locations: {
      list: vi.fn().mockResolvedValue({ locations: [{ id: 'loc_123', status: 'ACTIVE' }] }),
    },
    orders: {
      create: vi.fn().mockResolvedValue({ order: { id: 'order_123' } }),
      get: vi.fn().mockResolvedValue({ order: { id: 'order_123', state: 'OPEN' } }),
    },
    invoices: {
      create: vi.fn().mockResolvedValue({ invoice: { id: 'inv_123', version: 0 } }),
      publish: vi.fn().mockResolvedValue({ 
        invoice: { 
          id: 'inv_123', 
          invoiceNumber: 'INV-001',
          publicUrl: 'https://squareup.com/pay-invoice/inv_123',
          status: 'UNPAID'
        } 
      }),
      get: vi.fn().mockResolvedValue({ 
        invoice: { 
          id: 'inv_123', 
          status: 'UNPAID',
          paymentRequests: [{ computedAmountMoney: { amount: 10000n } }]
        } 
      }),
      cancel: vi.fn().mockResolvedValue({ invoice: { status: 'CANCELED' } }),
    },
    checkout: {
      createPaymentLink: vi.fn().mockResolvedValue({
        paymentLink: {
          id: 'link_123',
          url: 'https://square.link/u/abc123',
          orderId: 'order_456',
        },
      }),
      deletePaymentLink: vi.fn().mockResolvedValue({}),
    },
    payments: {
      create: vi.fn().mockResolvedValue({
        payment: {
          id: 'pay_123',
          status: 'COMPLETED',
          receiptUrl: 'https://squareup.com/receipt/pay_123',
        },
      }),
    },
    refunds: {
      refundPayment: vi.fn().mockResolvedValue({
        refund: {
          id: 'refund_123',
          status: 'COMPLETED',
        },
      }),
    },
  })),
  SquareEnvironment: {
    Sandbox: 'sandbox',
    Production: 'production',
  },
}));

// Mock the square-payment module
vi.mock('./square-payment', () => ({
  checkPaymentAndNotify: vi.fn().mockResolvedValue({
    hasRisk: false,
    isHeld: false,
  }),
}));

// Set environment variable before importing the module
process.env.SQUARE_ACCESS_TOKEN = 'sandbox-test-token';

// Import after mocking
import * as rmaSquare from './rmaSquare';

describe('RMA Square Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getOrCreateRMACustomer', () => {
    it('should export getOrCreateRMACustomer function', () => {
      expect(typeof rmaSquare.getOrCreateRMACustomer).toBe('function');
    });

    it('should return success with customerId for valid input', async () => {
      const result = await rmaSquare.getOrCreateRMACustomer({
        email: 'test@example.com',
        name: 'John Doe',
      });

      expect(result.success).toBe(true);
      expect(result.customerId).toBeDefined();
    });
  });

  describe('createRMAInvoice', () => {
    it('should export createRMAInvoice function', () => {
      expect(typeof rmaSquare.createRMAInvoice).toBe('function');
    });

    it('should create an invoice with valid parameters', async () => {
      const result = await rmaSquare.createRMAInvoice({
        rmaId: 1,
        rmaNumber: 'RMA-2026-00001',
        customerEmail: 'customer@example.com',
        customerName: 'Jane Doe',
        lineItems: [
          {
            itemNumber: 'LABOR-001',
            description: 'Diagnostic and repair labor',
            quantity: 1,
            unitPrice: 75.00,
          },
          {
            itemNumber: 'PARTS-001',
            description: 'Replacement circuit board',
            quantity: 1,
            unitPrice: 25.00,
          },
        ],
        sendEmail: true,
      });

      expect(result.success).toBe(true);
      expect(result.invoiceId).toBeDefined();
      expect(result.invoiceUrl).toBeDefined();
    });
  });

  describe('createRMAPaymentLink', () => {
    it('should export createRMAPaymentLink function', () => {
      expect(typeof rmaSquare.createRMAPaymentLink).toBe('function');
    });

    it('should create a payment link with valid parameters', async () => {
      const result = await rmaSquare.createRMAPaymentLink({
        rmaId: 1,
        rmaNumber: 'RMA-2026-00001',
        amount: 100.00,
        description: 'RMA Repair Charges',
      });

      expect(result.success).toBe(true);
      expect(result.paymentLinkId).toBeDefined();
      expect(result.paymentLinkUrl).toBeDefined();
    });
  });

  describe('checkRMAPaymentStatus', () => {
    it('should export checkRMAPaymentStatus function', () => {
      expect(typeof rmaSquare.checkRMAPaymentStatus).toBe('function');
    });

    it('should check invoice payment status', async () => {
      const result = await rmaSquare.checkRMAPaymentStatus({
        invoiceId: 'inv_123',
      });

      expect(result.success).toBe(true);
      expect(['pending', 'paid', 'cancelled', 'failed']).toContain(result.status);
    });

    it('should return error when no invoice or order ID provided', async () => {
      const result = await rmaSquare.checkRMAPaymentStatus({});

      expect(result.success).toBe(false);
      expect(result.status).toBe('pending');
      expect(result.error).toBeDefined();
    });
  });

  describe('processRMAPayment', () => {
    it('should export processRMAPayment function', () => {
      expect(typeof rmaSquare.processRMAPayment).toBe('function');
    });

    it('should process a payment with valid parameters', async () => {
      const result = await rmaSquare.processRMAPayment({
        rmaId: 1,
        rmaNumber: 'RMA-2026-00001',
        sourceId: 'cnon:card-nonce-ok',
        amount: 100.00,
        customerEmail: 'customer@example.com',
        customerName: 'Jane Doe',
      });

      expect(result.success).toBe(true);
      expect(result.paymentId).toBeDefined();
    });
  });

  describe('refundRMAPayment', () => {
    it('should export refundRMAPayment function', () => {
      expect(typeof rmaSquare.refundRMAPayment).toBe('function');
    });

    it('should process a refund with valid parameters', async () => {
      const result = await rmaSquare.refundRMAPayment({
        paymentId: 'pay_123',
        amount: 50.00,
        reason: 'Customer requested partial refund',
      });

      expect(result.success).toBe(true);
      expect(result.refundId).toBeDefined();
    });
  });

  describe('cancelRMAInvoice', () => {
    it('should export cancelRMAInvoice function', () => {
      expect(typeof rmaSquare.cancelRMAInvoice).toBe('function');
    });

    it('should cancel an unpaid invoice', async () => {
      const result = await rmaSquare.cancelRMAInvoice('inv_123');

      expect(result.success).toBe(true);
    });
  });

  describe('deleteRMAPaymentLink', () => {
    it('should export deleteRMAPaymentLink function', () => {
      expect(typeof rmaSquare.deleteRMAPaymentLink).toBe('function');
    });

    it('should delete a payment link', async () => {
      const result = await rmaSquare.deleteRMAPaymentLink('link_123');

      expect(result.success).toBe(true);
    });
  });
});
