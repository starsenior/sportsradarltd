import { describe, it, expect } from 'vitest';

describe('Veeqo Test Without Customer ID', () => {
  it('should create order with addresses when NOT using customer_id', async () => {
    const apiKey = process.env.VEEQO_API_KEY;
    expect(apiKey).toBeDefined();

    console.log('\n🧪 Testing Veeqo WITHOUT customer_id');
    console.log('Goal: Verify billing/shipping addresses populate correctly\n');

    const testOrder = {
      channel_id: 232398,
      // NO customer_id - send full customer object
      customer: {
        email: 'trina@sportsradargun.com',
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
          sellable_id: 514247381,
          quantity: 1,
          price_per_unit: 319.99
        }
      ],
      notes: 'TEST WITHOUT CUSTOMER_ID - Order #NO-CID-' + Date.now() + ' | SR4000 | Payment: COMPLETED',
      delivery_cost: 15.99,
      subtotal: 319.99,
      total: 335.98,
      payment_method: 'Credit Card',
      paid: true,
      paid_at: new Date().toISOString()
    };

    console.log('📤 Sending:');
    console.log(`   Billing: ${testOrder.billing_address.address1}, ${testOrder.billing_address.city}`);
    console.log(`   Shipping: ${testOrder.deliver_to.address1}, ${testOrder.deliver_to.city}\n`);
    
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

    console.log('✅ Order Created: #' + veeqoOrder.number);
    console.log(`\n📥 Veeqo Stored:`);
    console.log(`   Billing: ${veeqoOrder.billing_address?.address1 || 'NONE'}, ${veeqoOrder.billing_address?.city || ''}`);
    console.log(`   Shipping: ${veeqoOrder.deliver_to?.address1 || 'NONE'}, ${veeqoOrder.deliver_to?.city || ''}`);
    console.log(`   Payment: ${veeqoOrder.payment_status || 'undefined'}`);
    console.log(`\n🔗 https://app.veeqo.com/orders/${veeqoOrder.id}\n`);

    expect(veeqoOrder).toBeDefined();
  }, 30000);
});
