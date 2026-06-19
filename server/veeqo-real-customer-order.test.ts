import { describe, it, expect } from 'vitest';
import { createVeeqoCustomer, createVeeqoOrder, createVeeqoPayment } from './veeqo';

describe('Test Order with Real Customer Info', () => {
  it('should create order with Katrina Hamby information and free shipping', async () => {
    console.log('\n🧪 Creating test order with real customer information...\n');

    // Step 1: Create customer
    console.log('Step 1: Creating customer...');
    const customerId = await createVeeqoCustomer({
      email: 'trina@sportsradargun.com',
      first_name: 'Katrina',
      last_name: 'Hamby',
      phone: '+1 352-503-6825',
    });

    expect(customerId).not.toBeNull();
    const actualCustomerId = typeof customerId === 'object' ? customerId.id : customerId;
    console.log(`✅ Customer created: ${actualCustomerId}\n`);

    // Step 2: Use the real SR4000 sellable
    const sellableId = 514247381; // Real SR4000 created by user
    const productPrice = 319.99;

    console.log(`✅ Using SR4000:`);
    console.log(`   Product ID: 258765521`);
    console.log(`   Sellable ID: ${sellableId}`);
    console.log(`   Price: $${productPrice}\n`);

    // Step 3: Create order with real addresses
    console.log('Step 3: Creating order...');
    const orderData = {
      channel_id: 869666, // Sports Radar Ltd website
      customer_id: actualCustomerId,
      number: `WEB-${Date.now()}`,
      deliver_to_attributes: {
        first_name: 'Katrina',
        last_name: 'Hamby',
        company: 'Sports Radar Ltd',
        address1: '7397 S Suncoast Blvd',
        city: 'Homosassa',
        state: 'FL',
        zip: '34446',
        country: 'US',
        phone: '+1 352-503-6825',
        customer_id: actualCustomerId,
      },
      bill_to_attributes: {
        first_name: 'Katrina',
        last_name: 'Hamby',
        address1: '7185 Sandpoint Dr',
        city: 'Brooksville',
        state: 'FL',
        zip: '34601',
        country: 'US',
        phone: '+1 352-503-6825',
        customer_id: actualCustomerId,
      },
      line_items_attributes: [
        {
          sellable_id: sellableId,
          quantity: 1,
          price_per_unit: productPrice,
        },
      ],
      notes: 'Test order for email notification verification',
      delivery_cost: 0.00,
      subtotal: productPrice,
      total: productPrice,
    };

    const veeqoOrder = await createVeeqoOrder(orderData);
    expect(veeqoOrder).not.toBeNull();
    console.log(`✅ Order created: ${veeqoOrder?.id} (Number: ${veeqoOrder?.number})\n`);

    // Step 4: Create payment
    console.log('Step 4: Creating payment...');
    const paymentData = {
      payment_attributes: {
        payment_type: 'credit_card',
        order_id: veeqoOrder!.id,
        reference_number: `CARD-${Date.now()}`,
        card_number: '****1234',
      },
      amount: productPrice,
    };

    const payment = await createVeeqoPayment(paymentData);
    expect(payment).not.toBeNull();
    console.log(`✅ Payment created\n`);

    console.log('🎉 Complete order flow successful!');
    console.log(`\n📋 Order Summary:`);
    console.log(`   Order ID: ${veeqoOrder?.id}`);
    console.log(`   Order Number: ${veeqoOrder?.number}`);
    console.log(`   Channel: Sports Radar Ltd website (ID: 869666)`);
    console.log(`   Customer: Katrina Hamby (trina@sportsradargun.com)`);
    console.log(`   Product: SR4000 Sports Radar Gun x1`);
    console.log(`   Subtotal: $${productPrice.toFixed(2)}`);
    console.log(`   Shipping: $0.00 (FREE)`);
    console.log(`   Total: $${productPrice.toFixed(2)}`);
    console.log(`\n   Shipping: Sports Radar Ltd, 7397 S Suncoast Blvd, Homosassa, FL 34446`);
    console.log(`   Billing: 7185 Sandpoint Dr, Brooksville, FL 34601`);
    console.log(`\n✅ Check your Veeqo dashboard for order ${veeqoOrder?.number}`);
    console.log(`📧 Check trina@sportsradargun.com for email notifications`);
  }, 30000);
});
