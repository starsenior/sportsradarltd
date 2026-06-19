import { describe, it, expect } from 'vitest';

describe('Veeqo Account Verification', () => {
  it('should show current Veeqo account details', async () => {
    const apiKey = process.env.VEEQO_API_KEY;
    expect(apiKey).toBeDefined();

    console.log('\n🔍 Checking Veeqo account connection...');
    console.log(`API Key (first 10 chars): ${apiKey!.substring(0, 10)}...`);

    // Get current user info
    const userResponse = await fetch('https://api.veeqo.com/current_user', {
      method: 'GET',
      headers: {
        'x-api-key': apiKey!,
        'Content-Type': 'application/json',
      },
    });

    expect(userResponse.ok).toBe(true);

    const user = await userResponse.json();
    console.log('\n👤 Current User:');
    console.log(`   Name: ${user.user?.first_name} ${user.user?.last_name}`);
    console.log(`   Email: ${user.user?.email}`);
    console.log(`   Company: ${user.company?.name}`);
    console.log(`   Company ID: ${user.company?.id}`);

    // Get warehouses
    const warehousesResponse = await fetch('https://api.veeqo.com/warehouses', {
      method: 'GET',
      headers: {
        'x-api-key': apiKey!,
        'Content-Type': 'application/json',
      },
    });

    const warehouses = await warehousesResponse.json();
    console.log('\n🏭 Warehouses:');
    warehouses.forEach((warehouse: any) => {
      console.log(`   - ${warehouse.name} (ID: ${warehouse.id})`);
    });

    // Count products
    const productsResponse = await fetch('https://api.veeqo.com/products?page_size=1', {
      method: 'GET',
      headers: {
        'x-api-key': apiKey!,
        'Content-Type': 'application/json',
      },
    });

    const products = await productsResponse.json();
    console.log(`\n📦 Total products in this account: ${products.length}`);

    // Get channels/stores
    const channelsResponse = await fetch('https://api.veeqo.com/channels', {
      method: 'GET',
      headers: {
        'x-api-key': apiKey!,
        'Content-Type': 'application/json',
      },
    });

    const channels = await channelsResponse.json();
    console.log('\n🏪 Connected Channels/Stores:');
    channels.forEach((channel: any) => {
      console.log(`   - ${channel.name} (Type: ${channel.type}, ID: ${channel.id})`);
    });

    expect(user).toBeDefined();
  }, 15000);
});
