import { describe, it, expect } from 'vitest';

describe('Veeqo Simple Product Creation', () => {
  it('should create product without variants_attributes', async () => {
    const apiKey = process.env.VEEQO_API_KEY;
    expect(apiKey).toBeDefined();

    console.log('\n🧪 Testing simple product creation...');

    // Create product WITHOUT variants_attributes
    const response = await fetch('https://api.veeqo.com/products', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey!,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        product: {
          title: 'TEST PRODUCT - DELETE ME',
          sku_code: 'TEST-SKU-123',
          price: 99.99,
          weight: 16, // 1 lb in ounces
          weight_unit: 'oz',
        },
      }),
    });

    expect(response.ok).toBe(true);

    const product = await response.json();
    console.log(`✅ Product created with ID: ${product.id}`);
    console.log(`   Title: ${product.title}`);
    console.log(`   Sellables count: ${product.sellables?.length || 0}`);

    if (product.sellables && product.sellables.length > 0) {
      product.sellables.forEach((sellable: any) => {
        console.log(`   → Sellable ID: ${sellable.id} | SKU: ${sellable.sku_code}`);
      });
    }

    // Wait and refetch
    await new Promise(resolve => setTimeout(resolve, 2000));

    const fetchResponse = await fetch(`https://api.veeqo.com/products/${product.id}`, {
      method: 'GET',
      headers: {
        'x-api-key': apiKey!,
        'Content-Type': 'application/json',
      },
    });

    const refetchedProduct = await fetchResponse.json();
    console.log(`\n📦 After refetch:`);
    console.log(`   Sellables count: ${refetchedProduct.sellables?.length || 0}`);

    if (refetchedProduct.sellables && refetchedProduct.sellables.length > 0) {
      refetchedProduct.sellables.forEach((sellable: any) => {
        console.log(`   → Sellable ID: ${sellable.id} | SKU: ${sellable.sku_code}`);
      });
    }

    expect(product).toBeDefined();
  }, 15000);
});
