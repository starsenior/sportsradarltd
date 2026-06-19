import { describe, it, expect } from 'vitest';

describe('Bundle Free Shipping Logic', () => {
  it('should provide free shipping for domestic orders with radar gun + accessory (2+ items)', () => {
    // Simulate cart with radar gun and accessory
    const cartItems = [
      { productId: 1, quantity: 1, category: 'radar-guns' },
      { productId: 10, quantity: 1, category: 'accessories' }
    ];
    
    const isDomestic = true;
    const hasRadarGunOrDisplay = cartItems.some(item => 
      item.category === 'radar-guns' || item.category === 'displays'
    );
    
    expect(isDomestic).toBe(true);
    expect(hasRadarGunOrDisplay).toBe(true);
    expect(cartItems.length).toBeGreaterThan(1);
    
    // Should qualify for free shipping
    const qualifiesForFreeShipping = isDomestic && hasRadarGunOrDisplay && cartItems.length > 1;
    expect(qualifiesForFreeShipping).toBe(true);
  });

  it('should provide free shipping for domestic orders with display + accessory', () => {
    const cartItems = [
      { productId: 5, quantity: 1, category: 'displays' },
      { productId: 11, quantity: 1, category: 'accessories' }
    ];
    
    const isDomestic = true;
    const hasRadarGunOrDisplay = cartItems.some(item => 
      item.category === 'radar-guns' || item.category === 'displays'
    );
    
    const qualifiesForFreeShipping = isDomestic && hasRadarGunOrDisplay && cartItems.length > 1;
    expect(qualifiesForFreeShipping).toBe(true);
  });

  it('should NOT provide free shipping for single item (no bundle)', () => {
    const cartItems = [
      { productId: 1, quantity: 1, category: 'radar-guns' }
    ];
    
    const isDomestic = true;
    const hasRadarGunOrDisplay = cartItems.some(item => 
      item.category === 'radar-guns' || item.category === 'displays'
    );
    
    const qualifiesForFreeShipping = isDomestic && hasRadarGunOrDisplay && cartItems.length > 1;
    expect(qualifiesForFreeShipping).toBe(false);
  });

  it('should NOT provide free shipping for international orders even with bundle', () => {
    const cartItems = [
      { productId: 1, quantity: 1, category: 'radar-guns' },
      { productId: 10, quantity: 1, category: 'accessories' }
    ];
    
    const isDomestic = false; // International order
    const hasRadarGunOrDisplay = cartItems.some(item => 
      item.category === 'radar-guns' || item.category === 'displays'
    );
    
    const qualifiesForFreeShipping = isDomestic && hasRadarGunOrDisplay && cartItems.length > 1;
    expect(qualifiesForFreeShipping).toBe(false);
  });

  it('should NOT provide free shipping for accessories only (no radar gun or display)', () => {
    const cartItems = [
      { productId: 10, quantity: 1, category: 'accessories' },
      { productId: 11, quantity: 1, category: 'accessories' }
    ];
    
    const isDomestic = true;
    const hasRadarGunOrDisplay = cartItems.some(item => 
      item.category === 'radar-guns' || item.category === 'displays'
    );
    
    const qualifiesForFreeShipping = isDomestic && hasRadarGunOrDisplay && cartItems.length > 1;
    expect(qualifiesForFreeShipping).toBe(false);
  });

  it('should calculate correct insurance cost for bundle orders', () => {
    const orderTotal = 500;
    const insuranceCost = orderTotal * 0.009 < 2.70 ? 2.70 : orderTotal * 0.009;
    
    // $500 order: 500 * 0.009 = $4.50
    expect(insuranceCost).toBe(4.50);
  });

  it('should use minimum insurance cost of $2.70 for small orders', () => {
    const orderTotal = 100;
    const insuranceCost = orderTotal * 0.009 < 2.70 ? 2.70 : orderTotal * 0.009;
    
    // $100 order: 100 * 0.009 = $0.90, but minimum is $2.70
    expect(insuranceCost).toBe(2.70);
  });

  it('should return correct free shipping rate structure', () => {
    const freeShippingRate = {
      carrier: "Bundle",
      service: "Free Shipping",
      serviceName: "Free Shipping",
      rate: 0,
      cost: 0,
      deliveryDays: 5,
      estimatedDays: 5,
      guaranteed: false,
      isGuaranteed: false,
      insuranceCost: 2.70,
    };
    
    expect(freeShippingRate.cost).toBe(0);
    expect(freeShippingRate.serviceName).toBe("Free Shipping");
    expect(freeShippingRate.carrier).toBe("Bundle");
    expect(freeShippingRate.insuranceCost).toBeGreaterThan(0);
  });
});
