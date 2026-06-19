import { describe, it, expect } from 'vitest';
import { convertToVeeqoOrder, createVeeqoOrder } from './veeqo';

describe('Veeqo Live Order Submission Test', () => {
  it('should submit a real test order to Veeqo for trina@sportsradargun.com', async () => {
    const testOrder = {
      id: 99999,
      orderNumber: 'LIVE-TEST-' + Date.now(),
      email: 'trina@sportsradargun.com',
      firstName: 'Katrina',
      lastName: 'Hamby',
      phone: '352-503-6825',
      billingAddress1: '7185 Sandpoint Dr',
      billingAddress2: '',
      billingCity: 'Brooksville',
      billingState: 'FL',
      billingZip: '34446',
      billingCountry: 'United States',
      shippingAddress1: '7397 S. Suncoast Blvd.',
      shippingAddress2: '',
      shippingCity: 'Homosassa',
      shippingState: 'FL',
      shippingZip: '34446',
      shippingCountry: 'United States',
      shippingService: 'UPS Ground',
      shippingServiceType: 'Standard',
      shippingCost: 15.99,
      insuranceAmount: 429.98,
      insurancePurchased: true,
      insuranceCost: 3.87,
      signatureRequired: true,
      deliveryGuaranteed: false,
      estimatedDeliveryDays: 5,
      subtotal: 429.98,
      tax: 25.80,
      total: 475.64,
      createdAt: new Date(),
      status: 'processing'
    };

    const testOrderItems = [
      {
        productId: 1,
        productName: 'SR4000 RADAR GUN',
        quantity: 1,
        price: '399.99',
        sku: 'SR4000'
      },
      {
        productId: 10,
        productName: '9V Power Adapter',
        quantity: 1,
        price: '29.99',
        sku: 'WA-9VDC'
      }
    ];

    console.log('\n🚀 Submitting LIVE test order to Veeqo...');
    console.log(`📦 Order Number: ${testOrder.orderNumber}`);
    console.log(`👤 Customer: ${testOrder.firstName} ${testOrder.lastName}`);
    console.log(`📧 Email: ${testOrder.email}`);
    console.log(`📍 Shipping: ${testOrder.shippingAddress1}, ${testOrder.shippingCity}, ${testOrder.shippingState} ${testOrder.shippingZip}`);
    console.log(`💰 Total: $${testOrder.total.toFixed(2)}`);
    console.log(`📦 Items: ${testOrderItems.length}`);
    testOrderItems.forEach(item => {
      console.log(`   - ${item.productName} (${item.sku}) x${item.quantity} @ $${item.price}`);
    });

    // Convert to Veeqo format
    const veeqoOrderData = convertToVeeqoOrder(testOrder, testOrderItems);
    
    // Add channel_id (Phone channel - allows manual order creation)
    veeqoOrderData.channel_id = 232398;
    
    console.log('\n📋 Veeqo Order Data:');
    console.log(JSON.stringify(veeqoOrderData, null, 2));

    // Submit to Veeqo
    console.log('\n⏳ Submitting to Veeqo API...');
    const veeqoOrder = await createVeeqoOrder(veeqoOrderData);

    expect(veeqoOrder).toBeDefined();
    expect(veeqoOrder).not.toBeNull();
    
    if (veeqoOrder) {
      console.log('\n✅ SUCCESS! Order submitted to Veeqo');
      console.log(`🆔 Veeqo Order ID: ${veeqoOrder.id}`);
      console.log(`📋 Veeqo Order Number: ${veeqoOrder.number || 'N/A'}`);
      console.log(`🔗 Check your Veeqo dashboard: https://app.veeqo.com/orders/${veeqoOrder.id}`);
      console.log(`\n✉️  Customer: ${testOrder.email}`);
      console.log(`📦 Order: ${testOrder.orderNumber}`);
      console.log(`💵 Total: $${testOrder.total.toFixed(2)}`);
    } else {
      console.log('\n❌ FAILED: Order was not created in Veeqo');
      throw new Error('Veeqo order creation returned null');
    }
  }, 30000); // 30 second timeout for API call
});
