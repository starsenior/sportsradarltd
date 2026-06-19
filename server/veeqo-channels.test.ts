import { describe, it, expect } from 'vitest';

describe('Veeqo Channels Test', () => {
  it('should fetch available Veeqo channels', async () => {
    const apiKey = process.env.VEEQO_API_KEY;
    expect(apiKey).toBeDefined();

    console.log('\n🔍 Fetching Veeqo channels...');

    const response = await fetch('https://api.veeqo.com/channels', {
      method: 'GET',
      headers: {
        'x-api-key': apiKey!,
        'Content-Type': 'application/json',
      },
    });

    expect(response.ok).toBe(true);

    const channels = await response.json();
    
    console.log('\n📋 Available Veeqo Channels:');
    console.log(JSON.stringify(channels, null, 2));
    
    if (Array.isArray(channels) && channels.length > 0) {
      console.log('\n✅ Found channels:');
      channels.forEach((channel: any) => {
        console.log(`   - ID: ${channel.id} | Name: ${channel.name} | Type: ${channel.type || 'N/A'}`);
      });
      console.log(`\n💡 Use channel_id: ${channels[0].id} for test orders`);
    }

    expect(channels).toBeDefined();
  }, 10000);
});
