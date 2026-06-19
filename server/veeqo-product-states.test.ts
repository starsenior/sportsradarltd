import { describe, it, expect } from 'vitest';

describe('Veeqo Product States Check', () => {
  it('should show product states and why they might be hidden', async () => {
    const apiKey = process.env.VEEQO_API_KEY;
    expect(apiKey).toBeDefined();

    console.log('\n🔍 Checking product states...');

    const response = await fetch('https://api.veeqo.com/products?page_size=10', {
      method: 'GET',
      headers: {
        'x-api-key': apiKey!,
        'Content-Type': 'application/json',
      },
    });

    const products = await response.json();
    
    console.log(`\n📦 Found ${products.length} products via API\n`);
    
    products.forEach((product: any, index: number) => {
      console.log(`${index + 1}. ${product.title} (ID: ${product.id})`);
      console.log(`   Deleted: ${product.deleted_at ? 'YES' : 'NO'}`);
      console.log(`   Requires Review: ${product.requires_review ? 'YES' : 'NO'}`);
      console.log(`   Sellables: ${product.sellables?.length || 0}`);
      console.log(`   Active Channels: ${product.active_channels?.length || 0}`);
      console.log(`   Total Stock: ${product.total_stock_level || 0}`);
      console.log(`   Created: ${product.created_at}`);
      
      if (product.sellables && product.sellables.length > 0) {
        product.sellables.forEach((sellable: any) => {
          console.log(`     → Sellable ${sellable.id}: SKU="${sellable.sku_code}", Active=${!sellable.deleted_at}`);
        });
      }
      console.log('');
    });

    expect(products).toBeDefined();
  }, 30000);
});
