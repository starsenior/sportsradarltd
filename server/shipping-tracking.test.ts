/**
 * Shipping and Tracking Tests
 * Tests for multi-package tracking and shipping rate selection
 */

import { describe, it, expect, beforeAll } from 'vitest';
import * as db from './db';

describe('Order Tracking Packages', () => {
  it('should have getOrderTrackingPackages function available', () => {
    expect(typeof db.getOrderTrackingPackages).toBe('function');
  });

  it('should have addOrderTrackingPackage function available', () => {
    expect(typeof db.addOrderTrackingPackage).toBe('function');
  });

  it('should have updateOrderTrackingPackage function available', () => {
    expect(typeof db.updateOrderTrackingPackage).toBe('function');
  });

  it('should have deleteOrderTrackingPackage function available', () => {
    expect(typeof db.deleteOrderTrackingPackage).toBe('function');
  });

  it('should return empty array for non-existent order', async () => {
    const packages = await db.getOrderTrackingPackages(999999);
    expect(Array.isArray(packages)).toBe(true);
    expect(packages.length).toBe(0);
  });
});

describe('Rental Tracking Packages', () => {
  it('should have getRentalTrackingPackages function available', () => {
    expect(typeof db.getRentalTrackingPackages).toBe('function');
  });

  it('should have addRentalTrackingPackage function available', () => {
    expect(typeof db.addRentalTrackingPackage).toBe('function');
  });

  it('should have updateRentalTrackingPackage function available', () => {
    expect(typeof db.updateRentalTrackingPackage).toBe('function');
  });

  it('should have deleteRentalTrackingPackage function available', () => {
    expect(typeof db.deleteRentalTrackingPackage).toBe('function');
  });

  it('should return empty array for non-existent rental order', async () => {
    const packages = await db.getRentalTrackingPackages(999999);
    expect(Array.isArray(packages)).toBe(true);
    expect(packages.length).toBe(0);
  });

  it('should filter by package type', async () => {
    const outboundPackages = await db.getRentalTrackingPackages(999999, 'outbound');
    expect(Array.isArray(outboundPackages)).toBe(true);
    
    const returnPackages = await db.getRentalTrackingPackages(999999, 'return');
    expect(Array.isArray(returnPackages)).toBe(true);
  });
});

describe('Veeqo Integration', () => {
  it('should have VEEQO_ENABLED check in createOrderInVeeqo', async () => {
    // Import the function
    const { createOrderInVeeqo } = await import('./veeqo');
    
    // Test with a mock order - should return null when VEEQO_ENABLED is not set
    const mockOrder = {
      orderNumber: 'TEST-123',
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
    };
    
    const result = await createOrderInVeeqo(mockOrder, []);
    
    // When VEEQO_ENABLED is not 'true', it should return null
    // This prevents test orders from being created
    expect(result).toBeNull();
  });

  it('should have VEEQO_ENABLED check in createRMAOrderInVeeqo', async () => {
    const { createRMAOrderInVeeqo } = await import('./rmaVeeqo');
    
    const result = await createRMAOrderInVeeqo({
      rmaNumber: 'RMA-TEST-123',
      rmaId: 999999,
      packageInfo: {
        id: 1,
        rmaId: 999999,
        length: 12,
        width: 10,
        height: 6,
        weight: 5,
      },
      customer: {
        email: 'test@example.com',
        name: 'Test User',
        address1: '123 Test St',
        city: 'Test City',
        state: 'FL',
        zip: '12345',
        country: 'US',
      },
      packageIndex: 0,
      totalPackages: 1,
      isInternational: false,
    });
    
    // When VEEQO_ENABLED is not 'true', it should return error
    expect(result.success).toBe(false);
    expect(result.error).toContain('Veeqo is disabled');
  });
});

describe('Shipping Rates', () => {
  it('should have getAllShippingRates function available', async () => {
    const { getAllShippingRates } = await import('./shipping-rates');
    expect(typeof getAllShippingRates).toBe('function');
  });
});
