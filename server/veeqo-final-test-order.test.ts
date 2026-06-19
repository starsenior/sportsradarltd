import { describe, it, expect } from 'vitest';
import { createVeeqoCustomer, createVeeqoOrder, createVeeqoPayment } from './veeqo';

describe('Final Test Order with Real SR4000', () => {
  it('should create complete order with user-created SR4000 product', async () => {
    console.log('\n🧪 Creating test order with REAL SR4000 (Sellable ID: 514247381)...\n');

    // Step 1: Create customer
    console.log('Step 1: Creating customer...');
    const customerId = await createVeeqoCustomer({
      email: 'testcustomer@example.com',
      first_name: 'Jane',
      last_name: 'Smith',
      phone: '555-9999',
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

    // Step 3: Create order
    console.log('Step 3: Creating order...');
    const orderData = {
      channel_id: 869666, // Sports Radar Ltd website
      customer_id: actualCustomerId,
      number: `WEB-${Date.now()}`,
      deliver_to_attributes: {
        first_name: 'Jane',
        last_name: 'Smith',
        address1: '456 Main Street',
        city: 'Los Angeles',
        state: 'CA',
        zip: '90001',
        country: 'US',
        phone: '555-9999',
        customer_id: actualCustomerId,
      },
      bill_to_attributes: {
        first_name: 'Jane',
        last_name: 'Smith',
        address1: '789 Billing Ave',
        city: 'San Francisco',
        state: 'CA',
        zip: '94102',
        country: 'US',
        phone: '555-9999',
        customer_id: actualCustomerId,
      },
      line_items_attributes: [
        {
          sellable_id: sellableId,
          quantity: 2, // Order 2 units
          price_per_unit: productPrice,
        },
      ],
      notes: 'Test order from Sports Radar Ltd website',
      delivery_cost: 15.00,
      subtotal: productPrice * 2,
      total: (productPrice * 2) + 15.00,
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
        card_number: '****5678',
      },
      amount: (productPrice * 2) + 15.00,
    };

    const payment = await createVeeqoPayment(paymentData);
    expect(payment).not.toBeNull();
    console.log(`✅ Payment created\n`);

    console.log('🎉 Complete order flow successful!');
    console.log(`\n📋 Order Summary:`);
    console.log(`   Order ID: ${veeqoOrder?.id}`);
    console.log(`   Order Number: ${veeqoOrder?.number}`);
    console.log(`   Channel: Sports Radar Ltd website (ID: 869666)`);
    console.log(`   Customer: Jane Smith`);
    console.log(`   Product: SR4000 Sports Radar Gun x2`);
    console.log(`   Subtotal: $${(productPrice * 2).toFixed(2)}`);
    console.log(`   Shipping: $15.00`);
    console.log(`   Total: $${((productPrice * 2) + 15.00).toFixed(2)}`);
    console.log(`\n✅ Check your Veeqo dashboard for order ${veeqoOrder?.number}`);
  }, 30000);
});
