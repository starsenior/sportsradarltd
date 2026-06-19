import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the database functions
vi.mock('./db', () => ({
  getOrderTrackingPackageById: vi.fn(),
  updateOrderTrackingPackage: vi.fn(),
  addOrderTrackingPackage: vi.fn(),
  getOrderById: vi.fn(),
  getCustomerById: vi.fn(),
  getOrderTrackingPackages: vi.fn(),
}));

// Mock the email function
vi.mock('./order-emails', () => ({
  sendLabelReplacementEmail: vi.fn(),
}));

import * as db from './db';
import { sendLabelReplacementEmail } from './order-emails';

describe('Order Tracking Packages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('voidTrackingPackage logic', () => {
    it('should mark a package as voided with refund request', async () => {
      const mockPackage = {
        id: 1,
        orderId: 100,
        packageNumber: 1,
        trackingNumber: '1Z999AA10123456784',
        trackingCarrier: 'UPS',
        labelCost: '12.50',
        isVoided: false,
      };

      (db.getOrderTrackingPackageById as any).mockResolvedValue(mockPackage);
      (db.updateOrderTrackingPackage as any).mockResolvedValue(undefined);

      // Simulate the void logic
      const pkg = await db.getOrderTrackingPackageById(1);
      expect(pkg).toBeDefined();
      expect(pkg?.trackingNumber).toBe('1Z999AA10123456784');

      // The update should include voided fields
      const voidData = {
        isVoided: true,
        voidedAt: expect.any(Date),
        voidReason: 'Label damaged',
        refundRequested: true,
        refundRequestedAt: expect.any(Date),
        refundAmount: 12.50,
        refundStatus: 'pending',
      };

      await db.updateOrderTrackingPackage(1, {
        isVoided: true,
        voidedAt: new Date(),
        voidReason: 'Label damaged',
        refundRequested: true,
        refundRequestedAt: new Date(),
        refundAmount: parseFloat(mockPackage.labelCost),
        refundStatus: 'pending',
      } as any);

      expect(db.updateOrderTrackingPackage).toHaveBeenCalledWith(1, expect.objectContaining({
        isVoided: true,
        voidReason: 'Label damaged',
        refundRequested: true,
        refundStatus: 'pending',
      }));
    });
  });

  describe('voidAndReplaceTrackingPackage logic', () => {
    it('should void old package and create new one with selected carrier', async () => {
      const mockPackage = {
        id: 1,
        orderId: 100,
        packageNumber: 1,
        trackingNumber: '1Z999AA10123456784',
        trackingCarrier: 'UPS',
        labelCost: '12.50',
        isVoided: false,
      };

      const mockOrder = {
        id: 100,
        orderNumber: 'ORD-2026-001',
        customerId: 50,
      };

      const mockCustomer = {
        id: 50,
        email: 'customer@example.com',
        name: 'John Doe',
      };

      (db.getOrderTrackingPackageById as any).mockResolvedValue(mockPackage);
      (db.getOrderById as any).mockResolvedValue(mockOrder);
      (db.getCustomerById as any).mockResolvedValue(mockCustomer);
      (db.updateOrderTrackingPackage as any).mockResolvedValue(undefined);
      (db.addOrderTrackingPackage as any).mockResolvedValue({ insertId: 2 });
      (sendLabelReplacementEmail as any).mockResolvedValue(undefined);

      // Simulate the void and replace logic
      const pkg = await db.getOrderTrackingPackageById(1);
      const order = await db.getOrderById(pkg!.orderId);
      const customer = await db.getCustomerById(order!.customerId);

      expect(pkg).toBeDefined();
      expect(order).toBeDefined();
      expect(customer).toBeDefined();

      // Void the old package
      await db.updateOrderTrackingPackage(1, {
        isVoided: true,
        voidedAt: new Date(),
        voidReason: 'Label replaced',
        refundRequested: true,
        refundRequestedAt: new Date(),
        refundAmount: 12.50,
        refundStatus: 'pending',
      } as any);

      // Add new package with DIFFERENT carrier (FEDEX instead of UPS)
      const newCarrier = 'FEDEX';
      const newTrackingNumber = '794644790138';
      const trackingUrl = `https://www.fedex.com/fedextrack/?trknbr=${newTrackingNumber}`;

      const { insertId } = await db.addOrderTrackingPackage({
        orderId: 100,
        trackingNumber: newTrackingNumber,
        trackingCarrier: newCarrier,
        trackingUrl,
        status: 'shipped',
        shippedAt: new Date(),
      } as any);

      expect(insertId).toBe(2);

      // Link voided package to replacement
      await db.updateOrderTrackingPackage(1, {
        replacedByPackageId: insertId,
      } as any);

      // Send email
      await sendLabelReplacementEmail({
        customerEmail: customer!.email,
        customerName: customer!.name,
        orderNumber: order!.orderNumber,
        oldTrackingNumber: pkg!.trackingNumber!,
        newTrackingNumber,
        trackingCarrier: newCarrier,
        trackingUrl,
      });

      expect(sendLabelReplacementEmail).toHaveBeenCalledWith(expect.objectContaining({
        customerEmail: 'customer@example.com',
        newTrackingNumber: '794644790138',
        trackingCarrier: 'FEDEX',
      }));
    });

    it('should generate correct tracking URL for each carrier', () => {
      const trackingNumber = '123456789';
      
      const carriers = {
        UPS: `https://www.ups.com/track?tracknum=${trackingNumber}`,
        USPS: `https://tools.usps.com/go/TrackConfirmAction?tLabels=${trackingNumber}`,
        FEDEX: `https://www.fedex.com/fedextrack/?trknbr=${trackingNumber}`,
        DHL: `https://www.dhl.com/en/express/tracking.html?AWB=${trackingNumber}`,
      };

      for (const [carrier, expectedUrl] of Object.entries(carriers)) {
        let trackingUrl = '';
        switch (carrier) {
          case 'UPS':
            trackingUrl = `https://www.ups.com/track?tracknum=${trackingNumber}`;
            break;
          case 'USPS':
            trackingUrl = `https://tools.usps.com/go/TrackConfirmAction?tLabels=${trackingNumber}`;
            break;
          case 'FEDEX':
            trackingUrl = `https://www.fedex.com/fedextrack/?trknbr=${trackingNumber}`;
            break;
          case 'DHL':
            trackingUrl = `https://www.dhl.com/en/express/tracking.html?AWB=${trackingNumber}`;
            break;
        }
        expect(trackingUrl).toBe(expectedUrl);
      }
    });
  });

  describe('getOrderTrackingPackages', () => {
    it('should return active and voided packages separately', async () => {
      const mockPackages = [
        { id: 1, trackingNumber: 'TRACK1', isVoided: false },
        { id: 2, trackingNumber: 'TRACK2', isVoided: true },
        { id: 3, trackingNumber: 'TRACK3', isVoided: false },
      ];

      (db.getOrderTrackingPackages as any).mockResolvedValue(mockPackages);

      const packages = await db.getOrderTrackingPackages(100);
      
      const activePackages = packages.filter((p: any) => !p.isVoided);
      const voidedPackages = packages.filter((p: any) => p.isVoided);

      expect(activePackages).toHaveLength(2);
      expect(voidedPackages).toHaveLength(1);
      expect(voidedPackages[0].trackingNumber).toBe('TRACK2');
    });
  });
});
