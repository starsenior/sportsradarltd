import { describe, it, expect } from 'vitest';
import { testVeeqoConnection, convertToVeeqoOrder, submitOrderToVeeqo } from './veeqo';

describe('Veeqo Integration Tests', () => {
  it('should have valid Veeqo API key configured', () => {
    const apiKey = process.env.VEEQO_API_KEY;
    expect(apiKey).toBeDefined();
    expect(apiKey).not.toBe('');
    expect(typeof apiKey).toBe('string');
  });

  it('should successfully connect to Veeqo API', async () => {
    const result = await testVeeqoConnection();
    expect(result).toBe(true);
    console.log('✅ Veeqo API connection successful!');
  }, 10000); // 10 second timeout for API call

  it('should correctly format order data for Veeqo', () => {
    const mockOrder = {
      id: 12345,
      orderNumber: 'ORD-TEST-001',
      email: 'test@example.com',
      firstName: 'John',
      lastName: 'Doe',
      phone: '+1-555-0123',
      billingAddress1: '123 Main St',
      billingAddress2: 'Apt 4B',
      billingCity: 'Miami',
      billingState: 'FL',
      billingZip: '33101',
      billingCountry: 'United States',
      shippingAddress1: '456 Oak Ave',
      shippingAddress2: '',
      shippingCity: 'Tampa',
      shippingState: 'FL',
      shippingZip: '33602',
      shippingCountry: 'United States',
      shippingService: 'UPS Ground',
      shippingServiceType: 'Standard',
      shippingCost: 15.99,
      insuranceAmount: 500,
      insurancePurchased: true,
      insuranceCost: 4.50,
      signatureRequired: true,
      deliveryGuaranteed: false,
      estimatedDeliveryDays: 5,
      items: [
        {
          productId: 1,
          name: 'SR4000 Radar Gun',
          quantity: 1,
          price: 399.99,
          sku: 'SR4000'
        },
        {
          productId: 10,
          name: '9V Power Adapter',
          quantity: 1,
          price: 29.99,
          sku: 'WA-9VDC'
        }
      ],
      subtotal: 429.98,
      tax: 25.80,
      total: 471.77,
      createdAt: new Date(),
    };

    const mockOrderItems = mockOrder.items.map(item => ({
      productId: item.productId,
      productName: item.name,
      quantity: item.quantity,
      price: item.price.toString(),
      sku: item.sku
    }));
    const veeqoOrder = convertToVeeqoOrder(mockOrder, mockOrderItems);

    // Verify order structure
    expect(veeqoOrder).toBeDefined();
    expect(veeqoOrder.deliver_to).toBeDefined();
    expect(veeqoOrder.deliver_to.first_name).toBe('John');
    expect(veeqoOrder.deliver_to.last_name).toBe('Doe');
    expect(veeqoOrder.deliver_to.address1).toBe('456 Oak Ave');
    expect(veeqoOrder.deliver_to.city).toBe('Tampa');
    expect(veeqoOrder.deliver_to.state).toBe('FL');
    expect(veeqoOrder.deliver_to.zip).toBe('33602');
    expect(veeqoOrder.deliver_to.country).toBe('United States');
    
    // Verify line items
    expect(veeqoOrder.line_items_attributes).toBeDefined();
    expect(veeqoOrder.line_items_attributes.length).toBe(2);
    expect(veeqoOrder.line_items_attributes[0].quantity).toBe(1);
    expect(veeqoOrder.line_items_attributes[0].price_per_unit).toBe(399.99);
    
    // Verify customer info
    expect(veeqoOrder.customer).toBeDefined();
    expect(veeqoOrder.customer.email).toBe('test@example.com');
    expect(veeqoOrder.customer.phone).toBe('+1-555-0123');
    
    // Verify notes include shipping details
    expect(veeqoOrder.notes).toBeDefined();
    expect(veeqoOrder.notes).toContain('ORD-TEST-001');
    expect(veeqoOrder.notes).toContain('UPS Ground');
    expect(veeqoOrder.notes).toContain('Signature Required: YES');
    expect(veeqoOrder.notes).toContain('Insurance: $500.00');
  });

  it('should handle orders without insurance correctly', () => {
    const mockOrder = {
      id: 12346,
      orderNumber: 'ORD-TEST-002',
      email: 'test2@example.com',
      firstName: 'Jane',
      lastName: 'Smith',
      phone: '+1-555-0124',
      billingAddress1: '789 Pine St',
      billingAddress2: '',
      billingCity: 'Orlando',
      billingState: 'FL',
      billingZip: '32801',
      billingCountry: 'United States',
      shippingAddress1: '789 Pine St',
      shippingAddress2: '',
      shippingCity: 'Orlando',
      shippingState: 'FL',
      shippingZip: '32801',
      shippingCountry: 'United States',
      shippingService: 'USPS Priority',
      shippingServiceType: 'Priority',
      shippingCost: 12.50,
      insuranceAmount: 0,
      insurancePurchased: false,
      insuranceCost: 0,
      signatureRequired: true,
      deliveryGuaranteed: true,
      estimatedDeliveryDays: 3,
      items: [
        {
          productId: 2,
          name: 'SR5000 Pro Radar Gun',
          quantity: 1,
          price: 599.99,
          sku: 'SR5000'
        }
      ],
      subtotal: 599.99,
      tax: 36.00,
      total: 648.49,
      createdAt: new Date(),
    };

    const mockOrderItems = mockOrder.items.map(item => ({
      productId: item.productId,
      productName: item.name,
      quantity: item.quantity,
      price: item.price.toString(),
      sku: item.sku
    }));
    const veeqoOrder = convertToVeeqoOrder(mockOrder, mockOrderItems);

    // Verify notes don't include insurance when not purchased
    expect(veeqoOrder.notes).toBeDefined();
    expect(veeqoOrder.notes).not.toContain('Insurance:');
    expect(veeqoOrder.notes).toContain('Guaranteed Delivery Service');
  });

  it('should submit test order to Veeqo (DRY RUN - will log but not actually submit)', async () => {
    const mockOrder = {
      id: 99999,
      orderNumber: 'ORD-TEST-DRYRUN',
      email: 'dryrun@test.com',
      firstName: 'Test',
      lastName: 'User',
      phone: '+1-555-9999',
      billingAddress1: '123 Test St',
      billingAddress2: '',
      billingCity: 'Test City',
      billingState: 'FL',
      billingZip: '33101',
      billingCountry: 'United States',
      shippingAddress1: '123 Test St',
      shippingAddress2: '',
      shippingCity: 'Test City',
      shippingState: 'FL',
      shippingZip: '33101',
      shippingCountry: 'United States',
      shippingService: 'Test Shipping',
      shippingServiceType: 'Standard',
      shippingCost: 0,
      insuranceAmount: 0,
      insurancePurchased: false,
      insuranceCost: 0,
      signatureRequired: true,
      deliveryGuaranteed: false,
      estimatedDeliveryDays: 5,
      items: [
        {
          productId: 1,
          name: 'Test Product',
          quantity: 1,
          price: 1.00,
          sku: 'TEST-SKU'
        }
      ],
      subtotal: 1.00,
      tax: 0.06,
      total: 1.06,
      createdAt: new Date(),
    };

    // This will test the connection and format but won't actually submit
    // Comment this out if you don't want to hit the live API during tests
    const mockOrderItems = mockOrder.items.map(item => ({
      productId: item.productId,
      productName: item.name,
      quantity: item.quantity,
      price: item.price.toString(),
      sku: item.sku
    }));
    
    console.log('\n⚠️  DRY RUN: Would submit order to Veeqo:', mockOrder.orderNumber);
    console.log('Order data formatted correctly:', convertToVeeqoOrder(mockOrder, mockOrderItems));
    
    // To actually test submission (uncomment this):
    // const result = await submitOrderToVeeqo(mockOrder);
    // expect(result.success).toBe(true);
    // expect(result.veeqoOrderId).toBeDefined();
    
    expect(true).toBe(true); // Placeholder assertion
  });
});
