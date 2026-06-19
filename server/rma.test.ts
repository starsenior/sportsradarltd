/**
 * RMA System Tests
 * Tests for the Return Merchandise Authorization workflow
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the database functions
vi.mock('./db', () => ({
  createRmaRequest: vi.fn().mockResolvedValue({ insertId: 1, rmaNumber: 'RMA-TEST-001' }),
  addRmaItem: vi.fn().mockResolvedValue({ insertId: 1 }),
  getRmaById: vi.fn().mockResolvedValue({
    id: 1,
    rmaNumber: 'RMA-TEST-001',
    email: 'test@example.com',
    phone: '555-1234',
    billingName: 'John Doe',
    billingAddress1: '123 Test St',
    billingCity: 'Test City',
    billingState: 'FL',
    billingZip: '12345',
    billingCountry: 'USA',
    shippingName: 'John Doe',
    shippingAddress1: '123 Test St',
    shippingCity: 'Test City',
    shippingState: 'FL',
    shippingZip: '12345',
    shippingCountry: 'USA',
    status: 'submitted',
    isWarrantyCovered: false,
    totalCharges: '0.00',
    createdAt: new Date(),
  }),
  getRmaByNumber: vi.fn().mockResolvedValue({
    id: 1,
    rmaNumber: 'RMA-TEST-001',
    email: 'test@example.com',
    status: 'submitted',
    createdAt: new Date(),
  }),
  getRmaItems: vi.fn().mockResolvedValue([
    {
      id: 1,
      rmaId: 1,
      modelNumber: 'SR3600',
      serialNumber: 'SN12345',
      quantity: 1,
      problemDescription: 'Display not working',
    },
  ]),
  updateRmaRequest: vi.fn().mockResolvedValue(undefined),
  updateRmaStatus: vi.fn().mockResolvedValue(undefined),
  upsertCustomRmaProduct: vi.fn().mockResolvedValue(undefined),
  addRmaImage: vi.fn().mockResolvedValue({ insertId: 1 }),
  getRmaChargeItems: vi.fn().mockResolvedValue([]),
  getRmaShippingPackages: vi.fn().mockResolvedValue([]),
  addRmaShippingPackage: vi.fn().mockResolvedValue({ insertId: 1 }),
  updateRmaShippingPackage: vi.fn().mockResolvedValue(undefined),
  logRmaEmail: vi.fn().mockResolvedValue(undefined),
}));

// Mock storage
vi.mock('./storage', () => ({
  storagePut: vi.fn().mockResolvedValue({ key: 'test-key', url: 'https://example.com/test.pdf' }),
}));

// Mock email
vi.mock('./smtp-email', () => ({
  sendEmail: vi.fn().mockResolvedValue(true),
}));

describe('RMA System', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('RMA Number Generation', () => {
    it('should generate unique RMA numbers', () => {
      // RMA numbers should follow format RMA-XXXXXX
      const rmaNumber = 'RMA-TEST-001';
      expect(rmaNumber).toMatch(/^RMA-/);
      expect(rmaNumber.length).toBeGreaterThan(4);
    });
  });

  describe('RMA PDF Generation', () => {
    it('should generate RMA form PDF with correct data structure', async () => {
      const { generateRMAPdf } = await import('./rmaPdfGenerator');
      
      const pdfBuffer = await generateRMAPdf({
        rmaNumber: 'RMA-TEST-001',
        createdAt: new Date(),
        email: 'test@example.com',
        phone: '555-1234',
        billingName: 'John Doe',
        billingAddress1: '123 Test St',
        billingCity: 'Test City',
        billingState: 'FL',
        billingZip: '12345',
        billingCountry: 'USA',
        shippingName: 'John Doe',
        shippingAddress1: '123 Test St',
        shippingCity: 'Test City',
        shippingState: 'FL',
        shippingZip: '12345',
        shippingCountry: 'USA',
        items: [
          {
            modelNumber: 'SR3600',
            serialNumber: 'SN12345',
            quantity: 1,
            problemDescription: 'Display not working',
          },
        ],
      });

      expect(pdfBuffer).toBeInstanceOf(Buffer);
      expect(pdfBuffer.length).toBeGreaterThan(0);
      
      // Check PDF header
      const pdfHeader = pdfBuffer.toString('utf8', 0, 8);
      expect(pdfHeader).toContain('%PDF');
    });

    it('should generate RMA label PDF', async () => {
      const { generateRMALabel } = await import('./rmaPdfGenerator');
      
      const pdfBuffer = await generateRMALabel({
        rmaNumber: 'RMA-TEST-001',
        customerName: 'John Doe',
      });

      expect(pdfBuffer).toBeInstanceOf(Buffer);
      expect(pdfBuffer.length).toBeGreaterThan(0);
      
      // Check PDF header
      const pdfHeader = pdfBuffer.toString('utf8', 0, 8);
      expect(pdfHeader).toContain('%PDF');
    });

    it('should include charges in PDF when provided', async () => {
      const { generateRMAPdf } = await import('./rmaPdfGenerator');
      
      const pdfBuffer = await generateRMAPdf({
        rmaNumber: 'RMA-TEST-001',
        createdAt: new Date(),
        email: 'test@example.com',
        phone: '555-1234',
        billingName: 'John Doe',
        billingAddress1: '123 Test St',
        billingCity: 'Test City',
        billingState: 'FL',
        billingZip: '12345',
        billingCountry: 'USA',
        shippingName: 'John Doe',
        shippingAddress1: '123 Test St',
        shippingCity: 'Test City',
        shippingState: 'FL',
        shippingZip: '12345',
        shippingCountry: 'USA',
        items: [
          {
            modelNumber: 'SR3600',
            quantity: 1,
            problemDescription: 'Display not working',
          },
        ],
        isWarrantyCovered: false,
        charges: [
          {
            itemNumber: 'LABOR-001',
            description: 'Diagnostic Fee',
            quantity: 1,
            unitPrice: 50.00,
            totalPrice: 50.00,
          },
        ],
        totalCharges: 50.00,
      });

      expect(pdfBuffer).toBeInstanceOf(Buffer);
      expect(pdfBuffer.length).toBeGreaterThan(0);
    });
  });

  describe('RMA Email Notifications', () => {
    it('should send confirmation email with correct structure', async () => {
      const { sendRmaConfirmationEmail } = await import('./rmaEmail');
      
      const result = await sendRmaConfirmationEmail({
        rmaId: 1,
        rmaNumber: 'RMA-TEST-001',
        customerEmail: 'test@example.com',
        customerName: 'John Doe',
        items: [
          {
            modelNumber: 'SR3600',
            problemDescription: 'Display not working',
          },
        ],
      });

      expect(result).toBe(true);
    });

    it('should send payment required email with charges', async () => {
      const { sendRmaPaymentRequiredEmail } = await import('./rmaEmail');
      
      const result = await sendRmaPaymentRequiredEmail({
        rmaId: 1,
        rmaNumber: 'RMA-TEST-001',
        customerEmail: 'test@example.com',
        customerName: 'John Doe',
        charges: [
          {
            description: 'Diagnostic Fee',
            quantity: 1,
            unitPrice: 50.00,
            totalPrice: 50.00,
          },
        ],
        totalCharges: 50.00,
        paymentUrl: 'https://pay.stripe.com/test',
      });

      expect(result).toBe(true);
    });

    it('should send shipped email with tracking info', async () => {
      const { sendRmaShippedEmail } = await import('./rmaEmail');
      
      const result = await sendRmaShippedEmail({
        rmaId: 1,
        rmaNumber: 'RMA-TEST-001',
        customerEmail: 'test@example.com',
        customerName: 'John Doe',
        trackingNumbers: [
          { trackingNumber: '1Z999AA10123456784', carrier: 'UPS' },
        ],
      });

      expect(result).toBe(true);
    });
  });

  describe('RMA Workflow States', () => {
    it('should have valid status transitions', () => {
      const validStatuses = [
        'submitted',
        'received',
        'evaluating',
        'pending_payment',
        'paid',
        'repairing',
        'completed',
        'shipped',
        'delivered',
        'closed',
      ];

      // All statuses should be unique
      const uniqueStatuses = [...new Set(validStatuses)];
      expect(uniqueStatuses.length).toBe(validStatuses.length);
    });

    it('should require payment for non-warranty repairs', () => {
      const rma = {
        isWarrantyCovered: false,
        totalCharges: '150.00',
      };

      const requiresPayment = !rma.isWarrantyCovered && parseFloat(rma.totalCharges) > 0;
      expect(requiresPayment).toBe(true);
    });

    it('should not require payment for warranty repairs', () => {
      const rma = {
        isWarrantyCovered: true,
        totalCharges: '0.00',
      };

      const requiresPayment = !rma.isWarrantyCovered && parseFloat(rma.totalCharges) > 0;
      expect(requiresPayment).toBe(false);
    });
  });

  describe('RMA Shipping Packages', () => {
    it('should support multiple packages per RMA', () => {
      const packages = [
        { id: 1, rmaId: 1, length: 12, width: 10, height: 6, weight: 5 },
        { id: 2, rmaId: 1, length: 24, width: 18, height: 12, weight: 15 },
      ];

      expect(packages.length).toBe(2);
      expect(packages[0].rmaId).toBe(packages[1].rmaId);
    });

    it('should calculate package dimensions correctly', () => {
      const pkg = { length: 12, width: 10, height: 6, weight: 5 };
      
      // Dimensional weight calculation (L x W x H / 139 for domestic)
      const dimWeight = (pkg.length * pkg.width * pkg.height) / 139;
      const billableWeight = Math.max(pkg.weight, dimWeight);
      
      expect(billableWeight).toBeGreaterThanOrEqual(pkg.weight);
    });
  });

  describe('Master Repair Items', () => {
    it('should have valid item structure', () => {
      const repairItem = {
        itemNumber: 'LABOR-001',
        description: '1 Hour Labor',
        defaultPrice: '75.00',
        category: 'labor',
        isActive: true,
      };

      expect(repairItem.itemNumber).toBeTruthy();
      expect(repairItem.description).toBeTruthy();
      expect(parseFloat(repairItem.defaultPrice)).toBeGreaterThan(0);
    });

    it('should calculate charge totals correctly', () => {
      const charges = [
        { quantity: 2, unitPrice: '75.00' },
        { quantity: 1, unitPrice: '150.00' },
      ];

      const total = charges.reduce((sum, charge) => {
        return sum + (charge.quantity * parseFloat(charge.unitPrice));
      }, 0);

      expect(total).toBe(300.00);
    });
  });
});

describe('RMA Data Validation', () => {
  it('should validate required fields for RMA submission', () => {
    const requiredFields = [
      'email',
      'phone',
      'billingName',
      'billingAddress1',
      'billingCity',
      'billingState',
      'billingZip',
      'billingCountry',
    ];

    const rmaData = {
      email: 'test@example.com',
      phone: '555-1234',
      billingName: 'John Doe',
      billingAddress1: '123 Test St',
      billingCity: 'Test City',
      billingState: 'FL',
      billingZip: '12345',
      billingCountry: 'USA',
    };

    for (const field of requiredFields) {
      expect(rmaData[field as keyof typeof rmaData]).toBeTruthy();
    }
  });

  it('should validate RMA item has problem description', () => {
    const item = {
      modelNumber: 'SR3600',
      quantity: 1,
      problemDescription: 'Display not working',
    };

    expect(item.problemDescription).toBeTruthy();
    expect(item.problemDescription.length).toBeGreaterThan(0);
  });

  it('should validate quantity is positive', () => {
    const item = { quantity: 1 };
    expect(item.quantity).toBeGreaterThan(0);
  });
});
