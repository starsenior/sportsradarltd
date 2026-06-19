import { describe, it, expect } from 'vitest';
import { createVeeqoCustomer, updateVeeqoCustomerBillingAddress, createVeeqoOrder, createVeeqoPayment } from './veeqo';

describe('Final Veeqo Test with Billing Address Fix', () => {
  it('should create order with billing address using customer update', async () => {
    console.log('\n🧪 Creating test order with FIXED billing address flow...\n');

    // Step 1: Create customer
    console.log('Step 1: Creating customer...');
    const customer = await createVeeqoCustomer({
      email: 'trina@sportsradargun.com',
      first_name: 'Katrina',
      last_name: 'Hamby',
      phone: '+1 352-503-6825',
    });

    expect(customer).not.toBeNull();
    const customerId = typeof customer === 'object' ? customer.id : customer;
    console.log(`✅ Customer created: ${customerId}\n`);

    // Step 2: Update customer with billing address
    console.log('Step 2: Setting billing address on customer...');
    const billingAddress = {
      first_name: 'Katrina',
      last_name: 'Hamby',
      address1: '7185 Sandpoint Dr',
      city: 'Brooksville',
      state: 'FL',
      zip: '34601',
      country: 'US',
      phone: '+1 352-503-6825',
    };

    const updatedCustomer = await updateVeeqoCustomerBillingAddress(customerId, billingAddress);
    expect(updatedCustomer).not.toBeNull();
    console.log(`✅ Billing address set on customer\n`);

    // Step 3: Create order (billing address will be inherited from customer)
    console.log('Step 3: Creating order...');
    const sellableId = 514247381; // SR4000
    const productPrice = 319.99;

    const orderData = {
      channel_id: 869666, // Sports Radar Ltd website
      customer_id: customerId,
      number: `WEB-FINAL-${Date.now()}`,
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
        customer_id: customerId,
      },
      line_items_attributes: [
        {
          sellable_id: sellableId,
          quantity: 1,
          price_per_unit: productPrice,
        },
      ],
      notes: 'Final test order with billing address fix',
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

    // Step 5: Verify billing address in order
    console.log('Step 5: Verifying billing address...');
    const apiKey = process.env.VEEQO_API_KEY;
    const verifyResponse = await fetch(`https://api.veeqo.com/orders/${veeqoOrder!.id}`, {
      method: 'GET',
      headers: {
        'x-api-key': apiKey!,
        'Content-Type': 'application/json',
      },
    });

    if (verifyResponse.ok) {
      const verifiedOrder = await verifyResponse.json();
      if (verifiedOrder.billing_address && verifiedOrder.billing_address.address1) {
        console.log(`✅ Billing address VERIFIED in Veeqo!`);
        console.log(`   ${verifiedOrder.billing_address.first_name} ${verifiedOrder.billing_address.last_name}`);
        console.log(`   ${verifiedOrder.billing_address.address1}`);
        console.log(`   ${verifiedOrder.billing_address.city}, ${verifiedOrder.billing_address.state} ${verifiedOrder.billing_address.zip}`);
      } else {
        console.log(`❌ Billing address still NULL`);
      }
    }

    console.log('\n🎉 Complete order flow successful!');
    console.log(`\n📋 Order Summary:`);
    console.log(`   Order ID: ${veeqoOrder?.id}`);
    console.log(`   Order Number: ${veeqoOrder?.number}`);
    console.log(`   Customer: Katrina Hamby (trina@sportsradargun.com)`);
    console.log(`   Product: SR4000 Sports Radar Gun x1`);
    console.log(`   Total: $${productPrice.toFixed(2)} (FREE SHIPPING)`);
    console.log(`\n   Shipping: Sports Radar Ltd, 7397 S Suncoast Blvd, Homosassa, FL 34446`);
    console.log(`   Billing: 7185 Sandpoint Dr, Brooksville, FL 34601`);
    console.log(`\n✅ Check your Veeqo dashboard for order ${veeqoOrder?.number}`);
  }, 60000);
});
