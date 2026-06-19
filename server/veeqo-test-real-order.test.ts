import { describe, it, expect } from 'vitest';
import { createVeeqoCustomer, createVeeqoOrder, createVeeqoPayment } from './veeqo';

describe('Create Test Order with Real Product', () => {
  it('should create complete order using existing SR4000 product', async () => {
    const apiKey = process.env.VEEQO_API_KEY;
    expect(apiKey).toBeDefined();

    console.log('\n🧪 Creating test order with real SR4000 product...\n');

    // Step 1: Create customer
    console.log('Step 1: Creating customer...');
    const customerId = await createVeeqoCustomer({
      email: 'test@example.com',
      first_name: 'John',
      last_name: 'Doe',
      phone: '555-1234',
    });

    expect(customerId).not.toBeNull();
    console.log(`✅ Customer created: ${customerId}\n`);

    // Step 2: Get the SR4000 sellable ID (this product already exists)
    console.log('Step 2: Finding SR4000 product...');
    const searchResponse = await fetch('https://api.veeqo.com/products?sku_code=SR4000', {
      method: 'GET',
      headers: {
        'x-api-key': apiKey!,
        'Content-Type': 'application/json',
      },
    });

    const products = await searchResponse.json();
    expect(products.length).toBeGreaterThan(0);

    const sr4000 = products[0];
    expect(sr4000.sellables).toBeDefined();
    expect(sr4000.sellables.length).toBeGreaterThan(0);

    const sellableId = sr4000.sellables[0].id;
    const productPrice = sr4000.sellables[0].price;

    console.log(`✅ Found SR4000:`);
    console.log(`   Product ID: ${sr4000.id}`);
    console.log(`   Sellable ID: ${sellableId}`);
    console.log(`   Price: $${productPrice}\n`);

    // Step 3: Create order
    console.log('Step 3: Creating order...');
    const orderData = {
      channel_id: 869666, // Sports Radar Ltd website
      customer_id: customerId!,
      number: `TEST-${Date.now()}`,
      deliver_to_attributes: {
        first_name: 'John',
        last_name: 'Doe',
        address1: '123 Test Street',
        city: 'Test City',
        state: 'CA',
        zip: '90210',
        country: 'US',
        phone: '555-1234',
        customer_id: customerId!,
      },
      line_items_attributes: [
        {
          sellable_id: sellableId,
          quantity: 1,
          price_per_unit: productPrice,
        },
      ],
      notes: 'Test order created via API',
      delivery_cost: 10.00,
      subtotal: productPrice,
      total: productPrice + 10.00,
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
        reference_number: `PAY-${Date.now()}`,
        card_number: '****1234',
      },
      amount: productPrice + 10.00,
    };

    const payment = await createVeeqoPayment(paymentData);
    expect(payment).not.toBeNull();
    console.log(`✅ Payment created\n`);

    console.log('🎉 Complete order flow successful!');
    console.log(`   Order ID: ${veeqoOrder?.id}`);
    console.log(`   Order Number: ${veeqoOrder?.number}`);
    console.log(`   Customer: John Doe`);
    console.log(`   Product: SR4000 Sports Radar Gun`);
    console.log(`   Total: $${(productPrice + 10.00).toFixed(2)}`);
    console.log(`\n✅ Check your Veeqo dashboard for order ${veeqoOrder?.number}`);
  }, 30000);
});
