import { describe, it, expect } from 'vitest';

describe('Veeqo End-to-End Order Test', () => {
  it('should create a complete test order in Veeqo using actual sellable IDs', async () => {
    const apiKey = process.env.VEEQO_API_KEY;
    expect(apiKey).toBeDefined();

    const testOrder = {
      channel_id: 232398, // Phone channel
      customer_id: 1082754284, // Existing customer in Veeqo
      deliver_to: {
        first_name: 'Katrina',
        last_name: 'Hamby',
        address1: '7397 S. Suncoast Blvd.',
        address2: '',
        city: 'Homosassa',
        state: 'FL',
        zip: '34446',
        country: 'United States',
        phone: '352-503-6825'
      },
      line_items_attributes: [
        {
          sellable_id: 514121721, // SR3600 Speed Radar Gun
          quantity: 1,
          price_per_unit: 319.99
        }
      ],
      notes: 'TEST ORDER from Sports Radar Ltd website - Order #E2E-TEST-' + Date.now() + ' | Shipping Service: UPS Ground | Signature Required: YES | Estimated Delivery: 5 business days',
      delivery_cost: 15.99,
      subtotal: 319.99,
      total: 335.98
    };

    console.log('\n🚀 Submitting END-TO-END test order to Veeqo...');
    console.log(`📦 Customer ID: ${testOrder.customer_id}`);
    console.log(`📧 Email: trina@sportsradargun.com`);
    console.log(`📍 Shipping: ${testOrder.deliver_to.address1}, ${testOrder.deliver_to.city}, ${testOrder.deliver_to.state}`);
    console.log(`💰 Total: $${testOrder.total.toFixed(2)}`);
    console.log(`📦 Items: ${testOrder.line_items_attributes.length}`);
    testOrder.line_items_attributes.forEach(item => {
      console.log(`   - Sellable ID: ${item.sellable_id} x${item.quantity} @ $${item.price_per_unit}`);
    });

    console.log('\n📋 Order Data:');
    console.log(JSON.stringify(testOrder, null, 2));

    console.log('\n⏳ Submitting to Veeqo API...');
    
    const response = await fetch('https://api.veeqo.com/orders', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey!,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ order: testOrder }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`\n❌ Failed to create order: ${response.status}`, errorText);
      throw new Error(`Veeqo API error: ${response.status} - ${errorText}`);
    }

    const veeqoOrder = await response.json();

    console.log('\n✅ SUCCESS! Order created in Veeqo');
    console.log(`🆔 Veeqo Order ID: ${veeqoOrder.id}`);
    console.log(`📋 Veeqo Order Number: ${veeqoOrder.number || 'N/A'}`);
    console.log(`🔗 View in Veeqo: https://app.veeqo.com/orders/${veeqoOrder.id}`);
    console.log(`\n✉️  Customer: ${'trina@sportsradargun.com'}`);
    console.log(`💵 Total: $${testOrder.total.toFixed(2)}`);
    console.log(`\n🎉 The order should now appear in your Veeqo dashboard!`);

    expect(veeqoOrder).toBeDefined();
    expect(veeqoOrder.id).toBeDefined();
  }, 30000);
});
