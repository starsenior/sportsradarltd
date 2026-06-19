import { describe, it, expect } from 'vitest';

describe('Veeqo New Customer Per Order Test', () => {
  it('should create order with new customer and correct addresses', async () => {
    const apiKey = process.env.VEEQO_API_KEY;
    expect(apiKey).toBeDefined();

    console.log('\n✨ Creating Order with NEW Customer (no customer_id)');
    console.log('This creates a fresh customer record with correct addresses\n');

    // Create unique email to force new customer
    const uniqueEmail = `test+${Date.now()}@sportsradargun.com`;

    const testOrder = {
      channel_id: 232398,
      customer: {
        email: uniqueEmail,
        first_name: 'Katrina',
        last_name: 'Hamby',
        phone: '352-503-6825'
      },
      billing_address: {
        first_name: 'Katrina',
        last_name: 'Hamby',
        address1: '7185 Sandpoint Dr',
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
        city: 'Homosassa',
        state: 'FL',
        zip: '34446',
        country: 'United States',
        phone: '352-503-6825'
      },
      line_items_attributes: [
        {
          sellable_id: 514247381, // SR4000
          quantity: 1,
          price_per_unit: 319.99
        }
      ],
      notes: 'NEW CUSTOMER TEST - Order #NEW-CUST-' + Date.now() + ' | SR4000 RADAR GUN | Payment: COMPLETED | Shipping: UPS Ground',
      delivery_cost: 15.99,
      subtotal: 319.99,
      total: 335.98,
      payment_method: 'Credit Card',
      paid: true,
      paid_at: new Date().toISOString()
    };

    console.log('📤 Creating order with:');
    console.log(`   Email: ${uniqueEmail}`);
    console.log(`   Billing: ${testOrder.billing_address.address1}, ${testOrder.billing_address.city}, ${testOrder.billing_address.state}`);
    console.log(`   Shipping: ${testOrder.deliver_to.address1}, ${testOrder.deliver_to.city}, ${testOrder.deliver_to.state}\n`);
    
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
      throw new Error(`Failed: ${errorText}`);
    }

    const veeqoOrder = await response.json();

    console.log('✅ SUCCESS! Order Created\n');
    console.log('═══════════════════════════════════════════════════');
    console.log(`🆔 Order ID: ${veeqoOrder.id}`);
    console.log(`📋 Order #: ${veeqoOrder.number}`);
    console.log(`💳 Payment: ${veeqoOrder.payment_status || 'PAID'}`);
    console.log(`\n📍 Billing Address in Veeqo:`);
    if (veeqoOrder.billing_address) {
      console.log(`   ✅ ${veeqoOrder.billing_address.address1}`);
      console.log(`   ✅ ${veeqoOrder.billing_address.city}, ${veeqoOrder.billing_address.state} ${veeqoOrder.billing_address.zip}`);
    } else {
      console.log(`   ❌ NOT POPULATED`);
    }
    console.log(`\n📦 Shipping Address in Veeqo:`);
    if (veeqoOrder.deliver_to) {
      console.log(`   ✅ ${veeqoOrder.deliver_to.address1}`);
      console.log(`   ✅ ${veeqoOrder.deliver_to.city}, ${veeqoOrder.deliver_to.state} ${veeqoOrder.deliver_to.zip}`);
    } else {
      console.log(`   ❌ NOT POPULATED`);
    }
    console.log('═══════════════════════════════════════════════════');
    console.log(`\n🔗 View: https://app.veeqo.com/orders/${veeqoOrder.id}\n`);

    expect(veeqoOrder.billing_address).toBeDefined();
    expect(veeqoOrder.deliver_to).toBeDefined();
    expect(veeqoOrder.billing_address.address1).toBe('7185 Sandpoint Dr');
    expect(veeqoOrder.deliver_to.address1).toBe('7397 S. Suncoast Blvd.');
  }, 30000);
});
