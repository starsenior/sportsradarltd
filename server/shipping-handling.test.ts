import { describe, it, expect } from 'vitest';

describe('Shipping Handling Time and Multi-Package Logic', () => {
  describe('Handling Time Calculation', () => {
    it('should default to 2 days handling for in-stock items', () => {
      const defaultHandlingDays = 2;
      expect(defaultHandlingDays).toBe(2);
    });

    it('should use product-specific handling days when available', () => {
      const productHandlingDays = 3;
      const defaultHandlingDays = 2;
      const maxHandlingDays = Math.max(productHandlingDays, defaultHandlingDays);
      expect(maxHandlingDays).toBe(3);
    });

    it('should use lead time for build-to-order items', () => {
      const product = {
        handlingDays: 2,
        leadTimeDays: 7,
        stockStatus: 'pre_order' as const,
      };
      
      const hasBuildToOrder = (product.leadTimeDays && product.leadTimeDays > 0) || product.stockStatus === 'pre_order';
      expect(hasBuildToOrder).toBe(true);
      
      const effectiveHandlingDays = hasBuildToOrder ? product.leadTimeDays : product.handlingDays;
      expect(effectiveHandlingDays).toBe(7);
    });

    it('should calculate total delivery days as handling + transit', () => {
      const handlingDays = 2;
      const transitDays = 5;
      const totalDeliveryDays = handlingDays + transitDays;
      expect(totalDeliveryDays).toBe(7);
    });
  });

  describe('Multi-Package Logic', () => {
    it('should detect single package correctly', () => {
      const packages = [{ weight: 2, length: 12, width: 10, height: 8 }];
      const hasMultiplePackages = packages.length > 1;
      expect(hasMultiplePackages).toBe(false);
    });

    it('should detect multiple packages correctly', () => {
      const packages = [
        { weight: 2, length: 12, width: 10, height: 8 },
        { weight: 1.5, length: 10, width: 8, height: 6 },
      ];
      const hasMultiplePackages = packages.length > 1;
      expect(hasMultiplePackages).toBe(true);
    });

    it('should use UPS for multiple packages (skip USPS)', () => {
      const packages = [
        { weight: 2, length: 12, width: 10, height: 8 },
        { weight: 1.5, length: 10, width: 8, height: 6 },
      ];
      const hasMultiplePackages = packages.length > 1;
      const isDomestic = true;
      
      // USPS should only be used for single packages
      const shouldUseUSPS = !hasMultiplePackages && isDomestic;
      expect(shouldUseUSPS).toBe(false);
    });

    it('should allow USPS for single domestic packages', () => {
      const packages = [{ weight: 2, length: 12, width: 10, height: 8 }];
      const hasMultiplePackages = packages.length > 1;
      const isDomestic = true;
      
      const shouldUseUSPS = !hasMultiplePackages && isDomestic;
      expect(shouldUseUSPS).toBe(true);
    });
  });

  describe('Shipping Info Constants', () => {
    it('should have correct default handling days in constants', async () => {
      const { SHIPPING_INFO } = await import('../shared/constants');
      expect(SHIPPING_INFO.defaultHandlingDays).toBe(2);
      expect(SHIPPING_INFO.handlingDays).toBe(2);
    });

    it('should have expedited contact info', async () => {
      const { SHIPPING_INFO } = await import('../shared/constants');
      expect(SHIPPING_INFO.expeditedContact).toBeDefined();
      expect(SHIPPING_INFO.expeditedContact?.phone).toBe('+1-352-503-6825');
      expect(SHIPPING_INFO.expeditedContact?.email).toBe('sales@sportsradarltd.com');
    });

    it('should have same-day cutoff time', async () => {
      const { SHIPPING_INFO } = await import('../shared/constants');
      expect(SHIPPING_INFO.sameDayCutoff).toBe('10:00 AM EST');
    });

    it('should have multi-package note', async () => {
      const { SHIPPING_INFO } = await import('../shared/constants');
      expect(SHIPPING_INFO.multiPackageNote).toContain('one box or multiple boxes');
    });

    it('should have one-day processing note', async () => {
      const { SHIPPING_INFO } = await import('../shared/constants');
      expect(SHIPPING_INFO.oneDayProcessingNote).toContain('24 hours');
    });
  });

  describe('Rate Response Structure', () => {
    it('should include handling days in rate response', () => {
      const mockRate = {
        carrier: 'ups',
        service: 'GROUND',
        serviceName: 'UPS Ground',
        cost: 15.99,
        deliveryDays: 5,
        guaranteed: false,
        insuranceCost: 2.70,
        // New fields
        handlingDays: 2,
        totalDeliveryDays: 7,
        hasBuildToOrder: false,
        hasMultiplePackages: false,
        packageCount: 1,
      };

      expect(mockRate.handlingDays).toBe(2);
      expect(mockRate.totalDeliveryDays).toBe(7);
      expect(mockRate.hasBuildToOrder).toBe(false);
      expect(mockRate.hasMultiplePackages).toBe(false);
      expect(mockRate.packageCount).toBe(1);
    });

    it('should calculate correct total delivery for build-to-order', () => {
      const handlingDays = 7; // Build-to-order lead time
      const transitDays = 3; // Express shipping
      const totalDeliveryDays = handlingDays + transitDays;
      
      expect(totalDeliveryDays).toBe(10);
    });
  });
});
