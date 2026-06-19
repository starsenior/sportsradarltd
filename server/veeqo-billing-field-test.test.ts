import { describe, it } from 'vitest';
import { createVeeqoCustomer } from './veeqo';

describe('Veeqo Billing Address Field Name Test', () => {
  it('should test different billing address field names', async () => {
    const apiKey = process.env.VEEQO_API_KEY;
    
    // Create customer first
    const customer = await createVeeqoCustomer({
      email: 'billing-test@example.com',
      first_name: 'Test',
      last_name: 'Customer',
      phone: '555-0000',
    });
    
    const customerId = typeof customer === 'object' ? customer.id : customer;
    console.log(`\n✅ Customer created: ${customerId}\n`);
    
    // Test 1: Try billing_address_attributes
    console.log('🧪 Test 1: Using billing_address_attributes...');
    const test1Data = {
      order: {
        channel_id: 869666,
        customer_id: customerId,
        number: `TEST-BILL-1-${Date.now()}`,
        deliver_to_attributes: {
          first_name: 'Ship',
          last_name: 'Address',
          address1: '123 Ship St',
          city: 'ShipCity',
          state: 'CA',
          zip: '90001',
          country: 'US',
          customer_id: customerId,
        },
        billing_address_attributes: {
          first_name: 'Bill',
          last_name: 'Address',
          address1: '456 Bill Ave',
          city: 'BillCity',
          state: 'NY',
          zip: '10001',
          country: 'US',
          customer_id: customerId,
        },
        line_items_attributes: [
          {
            sellable_id: 514247381,
            quantity: 1,
            price_per_unit: 10.00,
          },
        ],
        delivery_cost: 0,
        subtotal: 10.00,
        total: 10.00,
      },
    };
    
    const response1 = await fetch('https://api.veeqo.com/orders', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey!,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(test1Data),
    });
    
    if (response1.ok) {
      const order1 = await response1.json();
      console.log(`   ✅ Order created: ${order1.number}`);
      console.log(`   Billing address first_name: ${order1.billing_address?.first_name || 'NULL'}`);
      console.log(`   Billing address address1: ${order1.billing_address?.address1 || 'NULL'}`);
    } else {
      const error1 = await response1.text();
      console.log(`   ❌ Failed: ${response1.status} - ${error1}`);
    }
    console.log('');
    
    // Test 2: Try customer.billing_address_attributes at customer level
    console.log('🧪 Test 2: Setting billing address at customer level first...');
    
    const updateCustomerResponse = await fetch(`https://api.veeqo.com/customers/${customerId}`, {
      method: 'PUT',
      headers: {
        'x-api-key': apiKey!,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        customer: {
          billing_address_attributes: {
            first_name: 'Bill',
            last_name: 'Customer',
            address1: '789 Customer Bill St',
            city: 'BillTown',
            state: 'TX',
            zip: '75001',
            country: 'US',
          },
        },
      }),
    });
    
    if (updateCustomerResponse.ok) {
      const updatedCustomer = await updateCustomerResponse.json();
      console.log(`   ✅ Customer updated`);
      console.log(`   Customer billing_address: ${updatedCustomer.billing_address ? 'EXISTS' : 'NULL'}`);
      
      // Now create order without billing_address_attributes
      const test2Data = {
        order: {
          channel_id: 869666,
          customer_id: customerId,
          number: `TEST-BILL-2-${Date.now()}`,
          deliver_to_attributes: {
            first_name: 'Ship',
            last_name: 'Address',
            address1: '123 Ship St',
            city: 'ShipCity',
            state: 'CA',
            zip: '90001',
            country: 'US',
            customer_id: customerId,
          },
          line_items_attributes: [
            {
              sellable_id: 514247381,
              quantity: 1,
              price_per_unit: 10.00,
            },
          ],
          delivery_cost: 0,
          subtotal: 10.00,
          total: 10.00,
        },
      };
      
      const response2 = await fetch('https://api.veeqo.com/orders', {
        method: 'POST',
        headers: {
          'x-api-key': apiKey!,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(test2Data),
      });
      
      if (response2.ok) {
        const order2 = await response2.json();
        console.log(`   ✅ Order created: ${order2.number}`);
        console.log(`   Billing address first_name: ${order2.billing_address?.first_name || 'NULL'}`);
        console.log(`   Billing address address1: ${order2.billing_address?.address1 || 'NULL'}`);
      }
    } else {
      const error2 = await updateCustomerResponse.text();
      console.log(`   ❌ Customer update failed: ${updateCustomerResponse.status} - ${error2}`);
    }
    
  }, 60000);
});
