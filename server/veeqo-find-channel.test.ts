import { describe, it, expect } from 'vitest';

describe('Find Sports Radar Ltd Website Channel', () => {
  it('should find the correct channel ID', async () => {
    const apiKey = process.env.VEEQO_API_KEY;
    expect(apiKey).toBeDefined();

    console.log('\n🔍 Searching for "Sports Radar Ltd website" channel...\n');

    const response = await fetch('https://api.veeqo.com/channels', {
      method: 'GET',
      headers: {
        'x-api-key': apiKey!,
        'Content-Type': 'application/json',
      },
    });

    const channels = await response.json();
    
    console.log('📋 All available channels:\n');
    channels.forEach((channel: any) => {
      console.log(`   - "${channel.name}" (ID: ${channel.id}, Type: ${channel.type || 'N/A'})`);
    });

    // Find the Sports Radar Ltd website channel
    const websiteChannel = channels.find((c: any) => 
      c.name.toLowerCase().includes('sports radar ltd')
    );

    if (websiteChannel) {
      console.log(`\n✅ Found channel: "${websiteChannel.name}"`);
      console.log(`   Channel ID: ${websiteChannel.id}`);
      console.log(`   Type: ${websiteChannel.type || 'N/A'}`);
      console.log(`\n📝 Full channel details:`);
      console.log(JSON.stringify(websiteChannel, null, 2));
    } else {
      console.log('\n❌ Could not find "Sports Radar Ltd website" channel');
    }

    expect(channels).toBeDefined();
  }, 15000);
});
