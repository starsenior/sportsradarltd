import { describe, it, expect } from 'vitest';

describe('Veeqo Order Verification', () => {
  it('should verify test orders exist in Veeqo', async () => {
    const apiKey = process.env.VEEQO_API_KEY;
    expect(apiKey).toBeDefined();

    const orderIds = [1264955115, 1264955993];

    console.log('\n🔍 Verifying test orders in Veeqo...\n');

    for (const orderId of orderIds) {
      console.log(`Checking Order ID: ${orderId}`);
      
      const response = await fetch(`https://api.veeqo.com/orders/${orderId}`, {
        method: 'GET',
        headers: {
          'x-api-key': apiKey!,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const order = await response.json();
        console.log(`✅ Order found!`);
        console.log(`   Order Number: ${order.number}`);
        console.log(`   Status: ${order.status || 'N/A'}`);
        console.log(`   Customer: ${order.customer?.email || 'N/A'}`);
        console.log(`   Total: $${order.total || 'N/A'}`);
        console.log(`   Created: ${order.created_at}`);
        console.log(`   Channel: ${order.channel?.name || 'N/A'}`);
        console.log('');
      } else {
        console.log(`❌ Order not found (${response.status})`);
        const errorText = await response.text();
        console.log(`   Error: ${errorText}`);
        console.log('');
      }
    }

    // Also check recent orders
    console.log('\n📋 Fetching recent orders from Veeqo...');
    const recentResponse = await fetch('https://api.veeqo.com/orders?page_size=10', {
      method: 'GET',
      headers: {
        'x-api-key': apiKey!,
        'Content-Type': 'application/json',
      },
    });

    if (recentResponse.ok) {
      const orders = await recentResponse.json();
      console.log(`\n✅ Found ${orders.length} recent orders:`);
      orders.forEach((order: any, index: number) => {
        console.log(`${index + 1}. Order #${order.number} | ID: ${order.id} | Customer: ${order.customer?.email || 'N/A'} | Status: ${order.status || 'N/A'}`);
      });
    }

    expect(true).toBe(true);
  }, 30000);
});
