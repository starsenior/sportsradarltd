import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import * as db from './db';
import * as sportDescriptionsDb from './sport-descriptions-db';

describe('Sports Filtering System', () => {
  let testProductId: number;

  beforeAll(async () => {
    // Create a test product with sports
    const result = await db.createProduct({
      productId: 'test-sports-001',
      name: 'Test Sports Radar',
      category: 'Radar Guns',
      subcategory: null,
      price: '299.99',
      inStock: true,
      featured: false,
      freeShipping: false,
      shortDescription: 'Test radar',
      fullDescription: 'Test radar gun',
      features: JSON.stringify(['Feature 1']),
      specifications: JSON.stringify({ range: '100 ft' }),
      images: JSON.stringify(['https://example.com/image.jpg']),
      shippingWeight: 2.5,
      boxSize: '10x8x6',
      sports: JSON.stringify(['Baseball', 'Softball', 'Tennis'])
    });
    testProductId = result.insertId;
  });

  afterAll(async () => {
    // Clean up
    if (testProductId) {
      await db.deleteProduct(testProductId);
    }
    try {
      await sportDescriptionsDb.deleteSportDescription('Baseball');
    } catch (e) {
      // Ignore if not exists
    }
  });

  describe('Product Sports Field', () => {
    it('should store and retrieve product with sports', async () => {
      const product = await db.getProductById(testProductId);
      
      expect(product).toBeDefined();
      expect(product?.sports).toBeDefined();
      
      const parsedSports = JSON.parse(product!.sports as string);
      expect(Array.isArray(parsedSports)).toBe(true);
      expect(parsedSports).toContain('Baseball');
      expect(parsedSports).toContain('Softball');
      expect(parsedSports).toContain('Tennis');
    });

    it('should filter products by sport', async () => {
      const allProducts = await db.getAllProducts();
      const baseballProducts = allProducts.filter((p) => {
        if (!p.sports) return false;
        try {
          const sports = JSON.parse(p.sports as string);
          return Array.isArray(sports) && sports.includes('Baseball');
        } catch (e) {
          return false;
        }
      });

      expect(baseballProducts.length).toBeGreaterThan(0);
      const testProduct = baseballProducts.find(p => p.id === testProductId);
      expect(testProduct).toBeDefined();
    });

    it('should get unique sports list from products', async () => {
      const allProducts = await db.getAllProducts();
      const sportsSet = new Set<string>();
      
      allProducts.forEach((p) => {
        if (p.sports) {
          try {
            const sports = JSON.parse(p.sports as string);
            if (Array.isArray(sports)) {
              sports.forEach((sport) => sportsSet.add(sport));
            }
          } catch (e) {
            // Skip invalid JSON
          }
        }
      });

      const uniqueSports = Array.from(sportsSet);
      expect(uniqueSports.length).toBeGreaterThan(0);
      expect(uniqueSports).toContain('Baseball');
    });
  });

  describe('Sport Descriptions', () => {
    it('should create a sport description', async () => {
      const result = await sportDescriptionsDb.createSportDescription({
        sportName: 'Baseball',
        description: 'Professional radar guns for baseball'
      });

      expect(result).toBeDefined();
    });

    it('should retrieve a sport description', async () => {
      const description = await sportDescriptionsDb.getSportDescription('Baseball');
      
      expect(description).toBeDefined();
      expect(description?.sportName).toBe('Baseball');
      expect(description?.description).toContain('baseball');
    });

    it('should update a sport description', async () => {
      const newDescription = 'Updated: Baseball radar systems';
      await sportDescriptionsDb.updateSportDescription('Baseball', newDescription);

      const updated = await sportDescriptionsDb.getSportDescription('Baseball');
      expect(updated?.description).toBe(newDescription);
    });

    it('should get all sport descriptions', async () => {
      const allDescriptions = await sportDescriptionsDb.getAllSportDescriptions();
      
      expect(Array.isArray(allDescriptions)).toBe(true);
      const baseballDesc = allDescriptions.find(d => d.sportName === 'Baseball');
      expect(baseballDesc).toBeDefined();
    });

    it('should return null for non-existent sport', async () => {
      const description = await sportDescriptionsDb.getSportDescription('NonExistentSport12345');
      expect(description).toBeNull();
    });

    it('should delete a sport description', async () => {
      await sportDescriptionsDb.deleteSportDescription('Baseball');
      
      const deleted = await sportDescriptionsDb.getSportDescription('Baseball');
      expect(deleted).toBeNull();
    });
  });
});
