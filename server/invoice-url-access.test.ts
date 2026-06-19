import { describe, it, expect, beforeAll } from 'vitest';
import { generateInvoice } from './invoiceGenerator';
import { generatePackingSlip } from './packingSlipGenerator';
import { storagePut } from './storage';
import * as fs from 'fs';
import * as path from 'path';

describe('Invoice and Packing Slip URL Access', () => {
  const mockOrder = {
    id: 1,
    orderNumber: 'TEST-001',
    customerId: 1,
    status: 'completed' as const,
    paymentStatus: 'paid' as const,
    paymentMethod: 'Credit Card',
    subtotal: 100.00,
    shippingCost: 10.00,
    tax: 8.00,
    total: 118.00,
    shippingName: 'John Doe',
    shippingCompanyName: null,
    shippingAddress1: '123 Main St',
    shippingAddress2: null,
    shippingCity: 'Springfield',
    shippingState: 'IL',
    shippingZip: '62701',
    shippingCountry: 'USA',
    billingAddress1: '123 Main St',
    billingAddress2: null,
    billingCity: 'Springfield',
    billingState: 'IL',
    billingZip: '62701',
    trackingNumber: 'TRACK123',
    trackingCarrier: 'UPS',
    deliveryDate: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockCustomer = {
    id: 1,
    name: 'John Doe',
    email: 'john@example.com',
    phone: '555-1234',
    companyName: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockItems = [
    {
      id: 1,
      orderId: 1,
      productId: 1,
      productName: 'SR4000 RADAR GUN',
      quantity: 1,
      productPrice: 100.00,
      subtotal: 100.00,
      createdAt: new Date(),
    },
  ];

  it('should generate invoice PDF and save to correct directory', async () => {
    const pdfBuffer = await generateInvoice({
      order: mockOrder,
      customer: mockCustomer,
      items: mockItems,
    });

    expect(pdfBuffer).toBeInstanceOf(Buffer);
    expect(pdfBuffer.length).toBeGreaterThan(0);

    // Save to storage
    const fileKey = `invoices/test-invoice-${Date.now()}.pdf`;
    const result = await storagePut(fileKey, pdfBuffer, 'application/pdf');

    expect(result.key).toBe(fileKey);
    expect(result.url).toContain('/uploads/invoices/');

    // Verify file exists on disk
    const filePath = path.join(process.cwd(), 'public', 'uploads', fileKey);
    expect(fs.existsSync(filePath)).toBe(true);

    // Verify file size matches
    const stats = fs.statSync(filePath);
    expect(stats.size).toBe(pdfBuffer.length);

    // Clean up
    fs.unlinkSync(filePath);
  });

  it('should generate packing slip PDF and save to correct directory', async () => {
    const pdfBuffer = await generatePackingSlip({
      order: mockOrder,
      customer: mockCustomer,
      items: mockItems,
    });

    expect(pdfBuffer).toBeInstanceOf(Buffer);
    expect(pdfBuffer.length).toBeGreaterThan(0);

    // Save to storage
    const fileKey = `packing-slips/test-packing-slip-${Date.now()}.pdf`;
    const result = await storagePut(fileKey, pdfBuffer, 'application/pdf');

    expect(result.key).toBe(fileKey);
    expect(result.url).toContain('/uploads/packing-slips/');

    // Verify file exists on disk
    const filePath = path.join(process.cwd(), 'public', 'uploads', fileKey);
    expect(fs.existsSync(filePath)).toBe(true);

    // Verify file size matches
    const stats = fs.statSync(filePath);
    expect(stats.size).toBe(pdfBuffer.length);

    // Clean up
    fs.unlinkSync(filePath);
  });

  it('should ensure invoices directory exists', () => {
    const invoicesDir = path.join(process.cwd(), 'public', 'uploads', 'invoices');
    expect(fs.existsSync(invoicesDir)).toBe(true);
  });

  it('should ensure packing-slips directory exists', () => {
    const packingSlipsDir = path.join(process.cwd(), 'public', 'uploads', 'packing-slips');
    expect(fs.existsSync(packingSlipsDir)).toBe(true);
  });
});
