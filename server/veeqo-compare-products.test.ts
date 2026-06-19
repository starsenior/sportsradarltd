import { describe, it, expect } from 'vitest';

describe('Compare Product Structures', () => {
  it('should compare working product vs API-created product', async () => {
    const apiKey = process.env.VEEQO_API_KEY;
    expect(apiKey).toBeDefined();

    console.log('\n🔍 Comparing product structures...\n');

    // Get a working product (with sellables)
    const workingResponse = await fetch('https://api.veeqo.com/products/258765916', {
      method: 'GET',
      headers: {
        'x-api-key': apiKey!,
        'Content-Type': 'application/json',
      },
    });

    const workingProduct = await workingResponse.json();

    // Get a non-working product (without sellables)
    const brokenResponse = await fetch('https://api.veeqo.com/products/258796691', {
      method: 'GET',
      headers: {
        'x-api-key': apiKey!,
        'Content-Type': 'application/json',
      },
    });

    const brokenProduct = await brokenResponse.json();

    console.log('✅ WORKING PRODUCT (has sellables):');
    console.log(`   Title: ${workingProduct.title}`);
    console.log(`   ID: ${workingProduct.id}`);
    console.log(`   Created by: ${workingProduct.created_by_id}`);
    console.log(`   Sellables count: ${workingProduct.sellables?.length || 0}`);
    console.log(`   Weight: ${workingProduct.weight} oz`);
    console.log(`   Brand: ${workingProduct.brand?.name || 'none'}`);
    
    if (workingProduct.sellables && workingProduct.sellables.length > 0) {
      const sellable = workingProduct.sellables[0];
      console.log(`   Sellable structure:`);
      console.log(`     - ID: ${sellable.id}`);
      console.log(`     - Type: ${sellable.type}`);
      console.log(`     - SKU: ${sellable.sku_code}`);
      console.log(`     - Price: ${sellable.price}`);
      console.log(`     - Has stock_entries: ${sellable.stock_entries?.length > 0}`);
      console.log(`     - Has measurement_attributes: ${!!sellable.measurement_attributes}`);
    }

    console.log('\n❌ BROKEN PRODUCT (no sellables):');
    console.log(`   Title: ${brokenProduct.title}`);
    console.log(`   ID: ${brokenProduct.id}`);
    console.log(`   Created by: ${brokenProduct.created_by_id}`);
    console.log(`   Sellables count: ${brokenProduct.sellables?.length || 0}`);
    console.log(`   Weight: ${brokenProduct.weight} oz`);
    console.log(`   Brand: ${brokenProduct.brand?.name || 'none'}`);

    console.log('\n📊 KEY DIFFERENCES:');
    console.log(`   Created by ID: ${workingProduct.created_by_id} vs ${brokenProduct.created_by_id}`);
    console.log(`   Weight: ${workingProduct.weight} vs ${brokenProduct.weight}`);
    console.log(`   Brand: ${workingProduct.brand?.name || 'none'} vs ${brokenProduct.brand?.name || 'none'}`);

    // Now let's try to create a product using the EXACT same structure as the working one
    console.log('\n🧪 Attempting to create product with working structure...');
    
    const createResponse = await fetch('https://api.veeqo.com/products', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey!,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        product: {
          title: 'TEST - Replicate Working Structure',
          weight: 16,
          origin_country: 'US',
          brand_id: workingProduct.brand?.id, // Use same brand
          variants_attributes: [
            {
              sku_code: 'TEST-WORKING-SKU',
              price: 99.99,
              weight: 16,
              weight_unit: 'oz',
              measurement_attributes: {
                width: 10,
                height: 10,
                depth: 10,
                dimensions_unit: 'inches',
              },
            },
          ],
        },
      }),
    });

    if (createResponse.ok) {
      const newProduct = await createResponse.json();
      console.log(`✅ Created product ID: ${newProduct.id}`);
      
      // Wait and check if it has sellables
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      const checkResponse = await fetch(`https://api.veeqo.com/products/${newProduct.id}`, {
        method: 'GET',
        headers: {
          'x-api-key': apiKey!,
          'Content-Type': 'application/json',
        },
      });
      
      const checkedProduct = await checkResponse.json();
      console.log(`   Sellables after creation: ${checkedProduct.sellables?.length || 0}`);
      
      if (checkedProduct.sellables && checkedProduct.sellables.length > 0) {
        console.log('   🎉 SUCCESS! Sellable was created!');
      } else {
        console.log('   ❌ Still no sellables...');
      }
    } else {
      const error = await createResponse.text();
      console.log(`❌ Failed to create: ${error}`);
    }

    expect(workingProduct).toBeDefined();
  }, 30000);
});
