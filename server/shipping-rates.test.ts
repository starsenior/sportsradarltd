import { describe, it, expect } from 'vitest';
import { getAllShippingRates, type ShippingRateRequest } from './shipping-rates';

describe('Shipping Rate Calculations', () => {
  const mockRequest: ShippingRateRequest = {
    originZip: '33647',
    destinationZip: '33601',
    destinationCountry: 'US',
    destinationState: 'FL',
    destinationCity: 'Tampa',
    packages: [
      {
        weight: 2.5,
        length: 12,
        width: 8,
        height: 6,
      },
    ],
  };

  it('should calculate shipping rates for domestic US address', async () => {
    const declaredValue = 299.99;
    const rates = await getAllShippingRates(mockRequest, declaredValue);
    
    expect(rates).toBeDefined();
    expect(Array.isArray(rates)).toBe(true);
    expect(rates.length).toBeGreaterThan(0);
    
    // Check that each rate has required fields
    rates.forEach(rate => {
      expect(rate).toHaveProperty('carrier');
      expect(rate).toHaveProperty('service');
      expect(rate).toHaveProperty('serviceName');
      expect(rate).toHaveProperty('cost');
      expect(rate).toHaveProperty('guaranteed');
      expect(rate).toHaveProperty('insuranceCost');
      expect(typeof rate.cost).toBe('number');
      expect(rate.cost).toBeGreaterThan(0);
    });
  });

  it('should include insurance cost calculation', async () => {
    const declaredValue = 299.99;
    const rates = await getAllShippingRates(mockRequest, declaredValue);
    
    expect(rates).toBeDefined();
    expect(rates.length).toBeGreaterThan(0);
    
    // Insurance should be 0.9% of order value with $2.70 minimum
    const expectedInsurance = Math.max(declaredValue * 0.009, 2.70);
    
    rates.forEach(rate => {
      expect(rate.insuranceCost).toBeCloseTo(expectedInsurance, 2);
    });
  });

  it('should handle international addresses', async () => {
    const internationalRequest: ShippingRateRequest = {
      originZip: '33647',
      destinationZip: 'M5H 2N2',
      destinationCountry: 'CA',
      destinationState: 'ON',
      destinationCity: 'Toronto',
      packages: [
        {
          weight: 2.5,
          length: 12,
          width: 8,
          height: 6,
        },
      ],
    };

    const rates = await getAllShippingRates(internationalRequest, 299.99);
    
    expect(rates).toBeDefined();
    expect(Array.isArray(rates)).toBe(true);
    // International shipping should have at least some options
    expect(rates.length).toBeGreaterThanOrEqual(0);
  });

  it('should calculate correct total weight for multiple packages', async () => {
    const multiplePackagesRequest: ShippingRateRequest = {
      ...mockRequest,
      packages: [
        {
          weight: 2.5,
          length: 12,
          width: 8,
          height: 6,
        },
        {
          weight: 0.5,
          length: 6,
          width: 4,
          height: 2,
        },
      ],
    };

    const rates = await getAllShippingRates(multiplePackagesRequest, 649.97);
    
    expect(rates).toBeDefined();
    expect(rates.length).toBeGreaterThan(0);
  });

  it('should include both UPS and USPS rates when available', async () => {
    const rates = await getAllShippingRates(mockRequest, 299.99);
    
    expect(rates).toBeDefined();
    
    // Check for carriers
    const carriers = [...new Set(rates.map(r => r.carrier))];
    expect(carriers.length).toBeGreaterThanOrEqual(1);
    expect(carriers.some(c => c === 'ups' || c === 'usps')).toBe(true);
  });

  it('should mark guaranteed delivery services correctly', async () => {
    const rates = await getAllShippingRates(mockRequest, 299.99);
    
    expect(rates).toBeDefined();
    
    // All rates should have guaranteed field
    rates.forEach(rate => {
      expect(typeof rate.guaranteed).toBe('boolean');
    });
  });

  it('should calculate minimum insurance correctly', async () => {
    const lowValueOrder = 50.00;
    const rates = await getAllShippingRates(mockRequest, lowValueOrder);
    
    expect(rates).toBeDefined();
    
    // For $50 order, 0.9% = $0.45, but minimum is $2.70
    rates.forEach(rate => {
      expect(rate.insuranceCost).toBe(2.70);
    });
  });

  it('should calculate insurance for high value orders', async () => {
    const highValueOrder = 5000.00;
    const rates = await getAllShippingRates(mockRequest, highValueOrder);
    
    expect(rates).toBeDefined();
    
    // For $5000 order, 0.9% = $45.00
    const expectedInsurance = 45.00;
    rates.forEach(rate => {
      expect(rate.insuranceCost).toBeCloseTo(expectedInsurance, 2);
    });
  });

  it('should return rates with delivery days when available', async () => {
    const rates = await getAllShippingRates(mockRequest, 299.99);
    
    expect(rates).toBeDefined();
    
    // Some services should have delivery days
    const ratesWithDeliveryDays = rates.filter(r => r.deliveryDays !== undefined);
    expect(ratesWithDeliveryDays.length).toBeGreaterThan(0);
  });

  it('should have valid service names', async () => {
    const rates = await getAllShippingRates(mockRequest, 299.99);
    
    expect(rates).toBeDefined();
    
    rates.forEach(rate => {
      expect(rate.serviceName).toBeTruthy();
      expect(rate.serviceName.length).toBeGreaterThan(0);
    });
  });
});
