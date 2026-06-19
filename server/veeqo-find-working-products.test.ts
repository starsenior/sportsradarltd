import { describe, it, expect } from 'vitest';

describe('Find Working Veeqo Products', () => {
  it('should find products that have sellables', async () => {
    const apiKey = process.env.VEEQO_API_KEY;
    expect(apiKey).toBeDefined();

    console.log('\n🔍 Searching for products WITH sellables...');

    // Fetch all products
    const response = await fetch('https://api.veeqo.com/products?page_size=100', {
      method: 'GET',
      headers: {
        'x-api-key': apiKey!,
        'Content-Type': 'application/json',
      },
    });

    const allProducts = await response.json();
    
    // Filter products that have sellables
    const productsWithSellables = allProducts.filter((p: any) => 
      p.sellables && p.sellables.length > 0
    );

    console.log(`\n📊 Total products: ${allProducts.length}`);
    console.log(`✅ Products WITH sellables: ${productsWithSellables.length}`);
    console.log(`❌ Products WITHOUT sellables: ${allProducts.length - productsWithSellables.length}\n`);

    if (productsWithSellables.length > 0) {
      console.log('🎯 Products with sellables (these are the working ones):\n');
      
      productsWithSellables.forEach((product: any, index: number) => {
        console.log(`${index + 1}. ${product.title} (Product ID: ${product.id})`);
        console.log(`   Created: ${product.created_at}`);
        console.log(`   Active Channels: ${product.active_channels?.length || 0}`);
        console.log(`   Total Stock: ${product.total_stock_level || 0}`);
        
        product.sellables.forEach((sellable: any) => {
          console.log(`   ✅ Sellable ID: ${sellable.id}`);
          console.log(`      SKU: "${sellable.sku_code}"`);
          console.log(`      Price: $${sellable.price || 'N/A'}`);
          console.log(`      Full Title: ${sellable.full_title}`);
        });
        console.log('');
      });

      // Show the raw structure of the first working product
      if (productsWithSellables.length > 0) {
        console.log('\n📋 Full structure of first working product:');
        console.log(JSON.stringify(productsWithSellables[0], null, 2));
      }
    } else {
      console.log('❌ No products with sellables found!');
    }

    expect(allProducts).toBeDefined();
  }, 30000);
});
