import { describe, it, expect, beforeAll } from 'vitest';
import * as db from './db';

describe('Products Sports Field', () => {
  let testProductId: number;

  beforeAll(async () => {
    // Get an existing product to test with
    const products = await db.getAllProducts();
    if (products.length === 0) {
      throw new Error('No products found in database. Please add at least one product to run tests.');
    }
    testProductId = products[0].id;
  });

  it('should update product with sports array', async () => {
    const sportsData = ['Baseball', 'Softball', 'Cricket'];
    
    await db.updateProduct(testProductId, {
      sports: JSON.stringify(sportsData)
    });

    const product = await db.getProductById(testProductId);
    expect(product).toBeDefined();
    
    // Parse sports field
    const sports = product?.sports ? JSON.parse(product.sports as string) : [];
    expect(sports).toEqual(sportsData);
  });

  it('should handle empty sports array', async () => {
    await db.updateProduct(testProductId, {
      sports: JSON.stringify([])
    });

    const product = await db.getProductById(testProductId);
    const sports = product?.sports ? JSON.parse(product.sports as string) : [];
    expect(sports).toEqual([]);
  });

  it('should handle multiple sports categories', async () => {
    const multiCategorySports = [
      'Baseball',
      'Tennis',
      'Law Enforcement Traffic Control',
      'Construction Vehicle Speed',
      'Carnivals, Events & Fan Zones'
    ];
    
    await db.updateProduct(testProductId, {
      sports: JSON.stringify(multiCategorySports)
    });

    const product = await db.getProductById(testProductId);
    const sports = product?.sports ? JSON.parse(product.sports as string) : [];
    expect(sports).toEqual(multiCategorySports);
    expect(sports.length).toBe(5);
  });

  it('should preserve sports data when updating other fields', async () => {
    const sportsData = ['Soccer/Football', 'Rugby'];
    
    // First set sports
    await db.updateProduct(testProductId, {
      sports: JSON.stringify(sportsData)
    });

    // Then update another field
    await db.updateProduct(testProductId, {
      shortDescription: 'Updated description'
    });

    // Sports should still be there
    const product = await db.getProductById(testProductId);
    const sports = product?.sports ? JSON.parse(product.sports as string) : [];
    expect(sports).toEqual(sportsData);
  });

  it('should handle null sports field gracefully', async () => {
    await db.updateProduct(testProductId, {
      sports: null as any
    });

    const product = await db.getProductById(testProductId);
    expect(product?.sports).toBeNull();
  });
});
