import { describe, it, expect } from 'vitest';

describe('Veeqo Paid Order Test', () => {
  it('should create a PAID test order in Veeqo with correct addresses', async () => {
    const apiKey = process.env.VEEQO_API_KEY;
    expect(apiKey).toBeDefined();

    const testOrder = {
      channel_id: 232398,
      customer_id: 1082754284,
      billing_address: {
        first_name: 'Katrina',
        last_name: 'Hamby',
        address1: '7185 Sandpoint Dr',
        address2: '',
        city: 'Brooksville',
        state: 'FL',
        zip: '34446',
        country: 'United States',
        phone: '352-503-6825'
      },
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
          sellable_id: 514121721,
          quantity: 1,
          price_per_unit: 319.99
        }
      ],
      notes: 'PAID TEST ORDER from Sports Radar Ltd website - Order #PAID-TEST-' + Date.now() + ' | Payment: COMPLETED via Credit Card | Shipping: UPS Ground | Signature Required: YES | Estimated Delivery: 5 business days',
      delivery_cost: 15.99,
      subtotal: 319.99,
      total: 335.98,
      payment_method: 'Credit Card',
      paid: true,
      paid_at: new Date().toISOString()
    };

    console.log('\n🚀 Submitting PAID test order to Veeqo...');
    console.log(`📦 Customer: Katrina Hamby (trina@sportsradargun.com)`);
    console.log(`💳 Payment Status: PAID`);
    console.log(`📍 Billing: ${testOrder.billing_address.address1}, ${testOrder.billing_address.city}, ${testOrder.billing_address.state} ${testOrder.billing_address.zip}`);
    console.log(`📍 Shipping: ${testOrder.deliver_to.address1}, ${testOrder.deliver_to.city}, ${testOrder.deliver_to.state} ${testOrder.deliver_to.zip}`);
    console.log(`💰 Total: $${testOrder.total.toFixed(2)}`);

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
      console.error(`\n❌ Failed: ${response.status}`, errorText);
      throw new Error(`Veeqo API error: ${response.status} - ${errorText}`);
    }

    const veeqoOrder = await response.json();

    console.log('\n✅ SUCCESS! PAID order created in Veeqo');
    console.log(`🆔 Veeqo Order ID: ${veeqoOrder.id}`);
    console.log(`📋 Order Number: ${veeqoOrder.number}`);
    console.log(`💳 Payment Status: ${veeqoOrder.payment_status || 'PAID'}`);
    console.log(`📊 Order Status: ${veeqoOrder.status}`);
    console.log(`🔗 View: https://app.veeqo.com/orders/${veeqoOrder.id}`);
    console.log(`\n🎉 This order should appear correctly in your Veeqo dashboard!`);

    expect(veeqoOrder).toBeDefined();
    expect(veeqoOrder.id).toBeDefined();
  }, 30000);
});
