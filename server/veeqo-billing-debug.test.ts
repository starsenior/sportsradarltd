import { describe, it, expect } from 'vitest';

describe('Veeqo Billing Address Debug', () => {
  it('should check if billing address is in API response', async () => {
    const apiKey = process.env.VEEQO_API_KEY;
    
    // Fetch the most recent test order
    const orderId = 1265793301; // WEB-1765513792039
    
    console.log(`\n🔍 Fetching order ${orderId} to check billing address...\n`);
    
    const response = await fetch(`https://api.veeqo.com/orders/${orderId}`, {
      method: 'GET',
      headers: {
        'x-api-key': apiKey!,
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      console.error('Failed to fetch order:', response.status);
      return;
    }
    
    const order = await response.json();
    
    console.log('📦 Order Details:');
    console.log(`   Order Number: ${order.number}`);
    console.log(`   Customer: ${order.deliver_to?.first_name} ${order.deliver_to?.last_name}`);
    console.log('');
    
    console.log('📍 Shipping Address (deliver_to):');
    if (order.deliver_to) {
      console.log(`   ${order.deliver_to.first_name} ${order.deliver_to.last_name}`);
      console.log(`   ${order.deliver_to.address1}`);
      console.log(`   ${order.deliver_to.city}, ${order.deliver_to.state} ${order.deliver_to.zip}`);
      console.log(`   ${order.deliver_to.country}`);
    } else {
      console.log('   ❌ No shipping address found');
    }
    console.log('');
    
    console.log('💳 Billing Address (bill_to):');
    if (order.bill_to) {
      console.log(`   ✅ Billing address EXISTS in response!`);
      console.log(`   ${order.bill_to.first_name} ${order.bill_to.last_name}`);
      console.log(`   ${order.bill_to.address1}`);
      console.log(`   ${order.bill_to.city}, ${order.bill_to.state} ${order.bill_to.zip}`);
      console.log(`   ${order.bill_to.country}`);
    } else {
      console.log('   ❌ Billing address is NULL in API response');
      console.log('   This means Veeqo did not save the bill_to_attributes we sent');
    }
    console.log('');
    
    // Check all address-related fields in the response
    console.log('🔍 All address-related fields in response:');
    const addressFields = Object.keys(order).filter(key => 
      key.includes('address') || key.includes('bill') || key.includes('deliver')
    );
    addressFields.forEach(field => {
      console.log(`   ${field}: ${order[field] ? 'EXISTS' : 'null'}`);
    });
    console.log('');
    
    // Print full order object for inspection
    console.log('📄 Full order object (for debugging):');
    console.log(JSON.stringify(order, null, 2));
  }, 30000);
});
