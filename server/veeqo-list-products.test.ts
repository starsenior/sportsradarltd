import { describe, it, expect } from 'vitest';

describe('Veeqo Product Catalog Test', () => {
  it('should list all products in Veeqo catalog', async () => {
    const apiKey = process.env.VEEQO_API_KEY;
    expect(apiKey).toBeDefined();

    console.log('\n📦 Fetching all products from Veeqo...');

    const response = await fetch('https://api.veeqo.com/products?page_size=50', {
      method: 'GET',
      headers: {
        'x-api-key': apiKey!,
        'Content-Type': 'application/json',
      },
    });

    expect(response.ok).toBe(true);

    const products = await response.json();
    
    console.log(`\n✅ Found ${products.length} products\n`);
    
    products.forEach((product: any, index: number) => {
      console.log(`${index + 1}. ${product.title}`);
      console.log(`   Product ID: ${product.id}`);
      
      if (product.sellables && product.sellables.length > 0) {
        product.sellables.forEach((sellable: any) => {
          console.log(`   → Sellable ID: ${sellable.id} | SKU: "${sellable.sku_code}" | Price: $${sellable.price || 'N/A'}`);
        });
      } else {
        console.log(`   → No sellables found`);
      }
      console.log('');
    });

    expect(products).toBeDefined();
    expect(Array.isArray(products)).toBe(true);
  }, 30000);
});
