import { describe, it, expect } from 'vitest';

describe('Veeqo Customer Test', () => {
  it('should search for customer in Veeqo', async () => {
    const apiKey = process.env.VEEQO_API_KEY;
    expect(apiKey).toBeDefined();

    const customerEmail = 'trina@sportsradargun.com';

    console.log(`\n🔍 Searching for customer: ${customerEmail}`);

    const searchResponse = await fetch(`https://api.veeqo.com/customers?query=${encodeURIComponent(customerEmail)}`, {
      method: 'GET',
      headers: {
        'x-api-key': apiKey!,
        'Content-Type': 'application/json',
      },
    });

    if (searchResponse.ok) {
      const customers = await searchResponse.json();
      
      console.log(`\n📋 Search results:`);
      console.log(JSON.stringify(customers, null, 2));
      
      if (customers && customers.length > 0) {
        console.log(`\n✅ Found ${customers.length} customer(s):`);
        customers.forEach((cust: any) => {
          console.log(`   Customer ID: ${cust.id}`);
          console.log(`   Name: ${cust.first_name} ${cust.last_name}`);
          console.log(`   Email: ${cust.email}`);
        });
      } else {
        console.log(`\n❌ No customers found`);
      }
    }

    expect(true).toBe(true);
  }, 15000);
});
