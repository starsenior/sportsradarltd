import { describe, it, expect } from "vitest";
import { testVeeqoConnection, createOrderInVeeqo } from "./veeqo";

describe("Veeqo API Integration", () => {
  it("should have VEEQO_API_KEY environment variable set", () => {
    expect(process.env.VEEQO_API_KEY).toBeDefined();
    expect(process.env.VEEQO_API_KEY).not.toBe("");
  });

  it("should successfully connect to Veeqo API with valid API key", async () => {
    const isConnected = await testVeeqoConnection();
    expect(isConnected).toBe(true);
  }, 10000); // 10 second timeout for API call

  it("should create complete order in Veeqo with customer, order, and payment", async () => {
    // Mock order data
    const mockOrder = {
      orderNumber: `TEST-${Date.now()}`,
      email: `test+${Date.now()}@sportsradargun.com`,
      firstName: 'Test',
      lastName: 'Integration',
      phone: '555-1234',
      billingAddress1: '123 Billing St',
      billingAddress2: '',
      billingCity: 'Billing City',
      billingState: 'FL',
      billingZip: '12345',
      billingCountry: 'United States',
      shippingAddress1: '456 Shipping Ave',
      shippingAddress2: 'Apt 2',
      shippingCity: 'Shipping City',
      shippingState: 'CA',
      shippingZip: '54321',
      shippingCountry: 'United States',
      shippingService: 'UPS Ground',
      signatureRequired: false,
      insurancePurchased: false,
      insuranceAmount: '0',
      deliveryGuaranteed: false,
      estimatedDeliveryDays: null,
      shippingCost: '15.99',
      subtotal: '319.99',
      total: '335.98',
      createdAt: new Date().toISOString(),
    };

    const mockOrderItems = [
      {
        productName: 'SR4000 Sports Radar Gun',
        sku: 'SR4000',
        quantity: 1,
        price: '319.99',
      },
    ];

    // Create order in Veeqo (includes customer creation, order creation, and payment)
    const veeqoOrder = await createOrderInVeeqo(mockOrder, mockOrderItems);

    // Verify order was created
    expect(veeqoOrder).not.toBeNull();
    expect(veeqoOrder).toHaveProperty('id');
    expect(veeqoOrder).toHaveProperty('number');
    
    // Verify shipping address populated correctly
    expect(veeqoOrder.deliver_to).toBeDefined();
    expect(veeqoOrder.deliver_to.address1).toBe('456 Shipping Ave');
    expect(veeqoOrder.deliver_to.city).toBe('Shipping City');
    expect(veeqoOrder.deliver_to.state).toBe('CA');
    expect(veeqoOrder.deliver_to.zip).toBe('54321');

    console.log(`\n✅ Test order created successfully in Veeqo:`);
    console.log(`   Order Number: #${veeqoOrder.number}`);
    console.log(`   Veeqo Order ID: ${veeqoOrder.id}`);
    console.log(`   Shipping Address: ${veeqoOrder.deliver_to?.address1 || 'NONE'}`);
    console.log(`   View in Veeqo: https://app.veeqo.com/orders/${veeqoOrder.id}`);
    console.log(`\n⚠️  Note: Check Veeqo to verify order shows as "Ready To Ship" (payment created)`);
  }, 30000); // 30 second timeout for API calls
});
