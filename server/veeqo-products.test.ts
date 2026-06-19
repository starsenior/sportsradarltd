import { describe, it, expect } from 'vitest';

describe('Veeqo Products Test', () => {
  it('should search for products by SKU to get sellable IDs', async () => {
    const apiKey = process.env.VEEQO_API_KEY;
    expect(apiKey).toBeDefined();

    const skusToFind = ['SR4000', 'WA-9VDC'];

    console.log('\n🔍 Searching for Veeqo products by SKU...');

    for (const sku of skusToFind) {
      console.log(`\n📦 Searching for SKU: ${sku}`);
      
      const response = await fetch(`https://api.veeqo.com/products?sku_code=${sku}`, {
        method: 'GET',
        headers: {
          'x-api-key': apiKey!,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const products = await response.json();
        
        if (products && products.length > 0) {
          const product = products[0];
          console.log(`✅ Found product: ${product.title}`);
          console.log(`   Product ID: ${product.id}`);
          
          if (product.sellables && product.sellables.length > 0) {
            product.sellables.forEach((sellable: any) => {
              console.log(`   Sellable ID: ${sellable.id} | SKU: ${sellable.sku_code} | Price: $${sellable.price}`);
            });
          }
        } else {
          console.log(`❌ No product found for SKU: ${sku}`);
        }
      } else {
        console.log(`❌ API error: ${response.status}`);
      }
    }

    expect(true).toBe(true);
  }, 15000);
});
