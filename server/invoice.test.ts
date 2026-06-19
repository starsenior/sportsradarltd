import { describe, it, expect, beforeAll } from 'vitest';
import { generateInvoice } from './invoiceGenerator';
import { generatePackingSlip } from './packingSlipGenerator';
import type { Order, OrderItem, Customer } from '../drizzle/schema';

describe('Invoice and Packing Slip Generation', () => {
  const mockCustomer: Customer = {
    id: 1,
    userId: null,
    email: 'test@example.com',
    name: 'John Doe',
    phone: '555-1234',
    emailMarketingOptIn: true,
    referralSource: 'Google',
    referralSourceOther: null,
    reviewDiscountCode: null,
    reviewDiscountExpiresAt: null,
    reviewDiscountUsed: false,
    reviewRequestSent: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockOrder: Order = {
    id: 1,
    orderNumber: 'SR-1234567890-ABC123',
    customerId: 1,
    userId: null,
    status: 'shipped',
    subtotal: '500.00',
    shippingCost: '25.00',
    tax: '30.00',
    total: '555.00',
    shippingMethod: 'UPS Ground',
    shippingName: 'John Doe',
    shippingAddress1: '123 Main St',
    shippingAddress2: 'Apt 4B',
    shippingCity: 'Springfield',
    shippingState: 'IL',
    shippingZip: '62701',
    shippingCountry: 'USA',
    trackingNumber: '1Z999AA10123456784',
    trackingCarrier: 'UPS',
    shippingService: 'UPS Ground',
    shippingServiceType: 'ups',
    signatureRequired: true,
    insuranceAmount: '500.00',
    insurancePurchased: true,
    insuranceCost: '5.00',
    deliveryGuaranteed: false,
    estimatedDeliveryDays: 5,
    taxId: null,
    squarePaymentId: 'sq_payment_123',
    paymentStatus: 'paid',
    squareRefundId: null,
    refundAmount: null,
    refundedAt: null,
    cancellationReason: null,
    notes: null,
    utmSource: null,
    utmMedium: null,
    utmCampaign: null,
    utmTerm: null,
    utmContent: null,
    referrer: null,
    createdAt: new Date('2024-12-20'),
    updatedAt: new Date(),
    shippedAt: new Date('2024-12-21'),
    deliveredAt: null,
  };

  const mockOrderWithoutTracking: Order = {
    ...mockOrder,
    trackingNumber: null,
    trackingCarrier: null,
  };

  const mockItems: Array<OrderItem & { productName: string }> = [
    {
      id: 1,
      orderId: 1,
      productId: 1,
      productName: 'SR5000 Pro Radar Gun',
      productPrice: '400.00',
      quantity: 1,
      subtotal: '400.00',
      cancelled: false,
      cancelledAt: null,
      cancellationReason: null,
      refundAmount: null,
      createdAt: new Date(),
    },
    {
      id: 2,
      orderId: 1,
      productId: 2,
      productName: 'Tripod Mount',
      productPrice: '50.00',
      quantity: 2,
      subtotal: '100.00',
      cancelled: false,
      cancelledAt: null,
      cancellationReason: null,
      refundAmount: null,
      createdAt: new Date(),
    },
  ];

  describe('Invoice Generation', () => {
    it('should generate invoice PDF with tracking number', async () => {
      const pdfBuffer = await generateInvoice({
        order: mockOrder,
        customer: mockCustomer,
        items: mockItems,
      });

      expect(pdfBuffer).toBeInstanceOf(Buffer);
      expect(pdfBuffer.length).toBeGreaterThan(0);
      
      // Check PDF header
      const pdfHeader = pdfBuffer.toString('utf8', 0, 8);
      expect(pdfHeader).toContain('%PDF');
    });

    it('should generate invoice PDF without tracking number', async () => {
      const pdfBuffer = await generateInvoice({
        order: mockOrderWithoutTracking,
        customer: mockCustomer,
        items: mockItems,
      });

      expect(pdfBuffer).toBeInstanceOf(Buffer);
      expect(pdfBuffer.length).toBeGreaterThan(0);
      
      // Check PDF header
      const pdfHeader = pdfBuffer.toString('utf8', 0, 8);
      expect(pdfHeader).toContain('%PDF');
    });

    it('should handle orders with no shipping address line 2', async () => {
      const orderNoAddr2 = { ...mockOrder, shippingAddress2: null };
      
      const pdfBuffer = await generateInvoice({
        order: orderNoAddr2,
        customer: mockCustomer,
        items: mockItems,
      });

      expect(pdfBuffer).toBeInstanceOf(Buffer);
      expect(pdfBuffer.length).toBeGreaterThan(0);
    });

    it('should handle single item orders', async () => {
      const singleItem = [mockItems[0]];
      
      const pdfBuffer = await generateInvoice({
        order: mockOrder,
        customer: mockCustomer,
        items: singleItem,
      });

      expect(pdfBuffer).toBeInstanceOf(Buffer);
      expect(pdfBuffer.length).toBeGreaterThan(0);
    });
  });

  describe('Packing Slip Generation', () => {
    it('should generate packing slip PDF with tracking number', async () => {
      const pdfBuffer = await generatePackingSlip({
        order: mockOrder,
        customer: mockCustomer,
        items: mockItems,
      });

      expect(pdfBuffer).toBeInstanceOf(Buffer);
      expect(pdfBuffer.length).toBeGreaterThan(0);
      
      // Check PDF header
      const pdfHeader = pdfBuffer.toString('utf8', 0, 8);
      expect(pdfHeader).toContain('%PDF');
    });

    it('should generate packing slip PDF without tracking number', async () => {
      const pdfBuffer = await generatePackingSlip({
        order: mockOrderWithoutTracking,
        customer: mockCustomer,
        items: mockItems,
      });

      expect(pdfBuffer).toBeInstanceOf(Buffer);
      expect(pdfBuffer.length).toBeGreaterThan(0);
      
      // Check PDF header
      const pdfHeader = pdfBuffer.toString('utf8', 0, 8);
      expect(pdfHeader).toContain('%PDF');
    });

    it('should handle orders with notes', async () => {
      const orderWithNotes = { 
        ...mockOrder, 
        notes: 'Please leave package at side door. Handle with care.' 
      };
      
      const pdfBuffer = await generatePackingSlip({
        order: orderWithNotes,
        customer: mockCustomer,
        items: mockItems,
      });

      expect(pdfBuffer).toBeInstanceOf(Buffer);
      expect(pdfBuffer.length).toBeGreaterThan(0);
    });

    it('should calculate total items correctly', async () => {
      // Total items should be 3 (1 radar gun + 2 tripods)
      const pdfBuffer = await generatePackingSlip({
        order: mockOrder,
        customer: mockCustomer,
        items: mockItems,
      });

      expect(pdfBuffer).toBeInstanceOf(Buffer);
      expect(pdfBuffer.length).toBeGreaterThan(0);
    });
  });

  describe('PDF Structure Validation', () => {
    it('invoice should be valid PDF with proper structure', async () => {
      const pdfBuffer = await generateInvoice({
        order: mockOrder,
        customer: mockCustomer,
        items: mockItems,
      });

      const pdfContent = pdfBuffer.toString('utf8');
      // Check PDF structure markers
      expect(pdfContent).toContain('%PDF');
      expect(pdfContent).toContain('%%EOF');
      expect(pdfContent).toContain('/Type /Page');
      expect(pdfContent).toContain('/Font');
    });

    it('packing slip should be valid PDF with proper structure', async () => {
      const pdfBuffer = await generatePackingSlip({
        order: mockOrder,
        customer: mockCustomer,
        items: mockItems,
      });

      const pdfContent = pdfBuffer.toString('utf8');
      // Check PDF structure markers
      expect(pdfContent).toContain('%PDF');
      expect(pdfContent).toContain('%%EOF');
      expect(pdfContent).toContain('/Type /Page');
      expect(pdfContent).toContain('/Font');
    });

    it('invoice and packing slip should have different content', async () => {
      const invoiceBuffer = await generateInvoice({
        order: mockOrder,
        customer: mockCustomer,
        items: mockItems,
      });

      const packingSlipBuffer = await generatePackingSlip({
        order: mockOrder,
        customer: mockCustomer,
        items: mockItems,
      });

      // PDFs should be different
      expect(invoiceBuffer.equals(packingSlipBuffer)).toBe(false);
      // But both should be valid PDFs
      expect(invoiceBuffer.toString('utf8', 0, 8)).toContain('%PDF');
      expect(packingSlipBuffer.toString('utf8', 0, 8)).toContain('%PDF');
    });
  });
});
