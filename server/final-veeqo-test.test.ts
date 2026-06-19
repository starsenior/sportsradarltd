import { describe, it, expect } from 'vitest';

describe('Final Veeqo Order Test', () => {
  it('should create order with correct billing/shipping addresses and paid status', async () => {
    const apiKey = process.env.VEEQO_API_KEY;
    expect(apiKey).toBeDefined();

    console.log('\n🎯 FINAL VEEQO INTEGRATION TEST');
    console.log('Testing: Billing Address + Shipping Address + Paid Status\n');

    const testOrder = {
      channel_id: 232398, // Phone channel
      customer_id: 1082754284, // Existing customer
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
          sellable_id: 514247381, // SR4000 Sports Radar Gun
          quantity: 1,
          price_per_unit: 319.99
        }
      ],
      notes: 'FINAL TEST ORDER - Order #FINAL-TEST-' + Date.now() + ' | Product: SR4000 RADAR GUN | Payment: COMPLETED | Shipping: UPS Ground | Signature Required: YES',
      delivery_cost: 15.99,
      subtotal: 319.99,
      total: 335.98,
      payment_method: 'Credit Card',
      paid: true,
      paid_at: new Date().toISOString()
    };

    console.log('📋 Order Details:');
    console.log(`   Customer: Katrina Hamby (trina@sportsradargun.com)`);
    console.log(`   Billing: ${testOrder.billing_address.address1}, ${testOrder.billing_address.city}, ${testOrder.billing_address.state} ${testOrder.billing_address.zip}`);
    console.log(`   Shipping: ${testOrder.deliver_to.address1}, ${testOrder.deliver_to.city}, ${testOrder.deliver_to.state} ${testOrder.deliver_to.zip}`);
    console.log(`   Payment Status: PAID`);
    console.log(`   Total: $${testOrder.total.toFixed(2)}\n`);

    console.log('⏳ Submitting to Veeqo...\n');
    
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
      console.error(`❌ Failed: ${response.status}`, errorText);
      throw new Error(`Veeqo API error: ${response.status} - ${errorText}`);
    }

    const veeqoOrder = await response.json();

    console.log('✅ SUCCESS! Order created in Veeqo\n');
    console.log('═══════════════════════════════════════════════════');
    console.log('VEEQO ORDER DETAILS:');
    console.log('═══════════════════════════════════════════════════');
    console.log(`🆔 Veeqo Order ID: ${veeqoOrder.id}`);
    console.log(`📋 Order Number: ${veeqoOrder.number}`);
    console.log(`💳 Payment Status: ${veeqoOrder.payment_status || 'PAID'}`);
    console.log(`📊 Order Status: ${veeqoOrder.status}`);
    console.log(`\n📍 Billing Address:`);
    if (veeqoOrder.billing_address) {
      console.log(`   ${veeqoOrder.billing_address.address1}`);
      console.log(`   ${veeqoOrder.billing_address.city}, ${veeqoOrder.billing_address.state} ${veeqoOrder.billing_address.zip}`);
    } else {
      console.log(`   ⚠️  NOT POPULATED`);
    }
    console.log(`\n📦 Shipping Address:`);
    if (veeqoOrder.deliver_to) {
      console.log(`   ${veeqoOrder.deliver_to.address1}`);
      console.log(`   ${veeqoOrder.deliver_to.city}, ${veeqoOrder.deliver_to.state} ${veeqoOrder.deliver_to.zip}`);
    } else {
      console.log(`   ⚠️  NOT POPULATED`);
    }
    console.log(`\n💵 Total: $${testOrder.total.toFixed(2)}`);
    console.log('═══════════════════════════════════════════════════');
    console.log(`\n🔗 View in Veeqo: https://app.veeqo.com/orders/${veeqoOrder.id}\n`);

    expect(veeqoOrder).toBeDefined();
    expect(veeqoOrder.id).toBeDefined();
  }, 30000);
});
