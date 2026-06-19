import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { appRouter } from './routers';
import * as db from './db';

// Mock admin context
const adminContext = {
  user: {
    id: 1,
    email: 'admin@test.com',
    role: 'admin' as const,
  },
};

// Mock public context
const publicContext = {
  user: null,
};

describe('Package Bundle Application Linking', () => {
  let testBundleId: number;
  let testApplicationId: number;
  let testProductId: number;

  beforeAll(async () => {
    // Get an existing product for testing
    const products = await db.getAllProducts();
    if (products.length > 0) {
      testProductId = products[0].id;
    }

    // Get an existing application for testing
    const applications = await db.getAllApplicationNotes();
    if (applications.length > 0) {
      testApplicationId = applications[0].id;
    }
  });

  afterAll(async () => {
    // Clean up test bundle
    if (testBundleId) {
      try {
        await db.deletePackageBundle(testBundleId);
      } catch (e) {
        // Ignore if already deleted
      }
    }
  });

  describe('Bundle Creation with Applications', () => {
    it('should create a bundle with applicationIds', async () => {
      if (!testApplicationId) {
        console.log('Skipping test - no applications found');
        return;
      }

      const caller = appRouter.createCaller(adminContext as any);
      const uniqueBundleId = `test-app-bundle-${Date.now()}`;
      
      const result = await caller.packageBundles.create({
        bundleId: uniqueBundleId,
        name: 'Test Application Bundle',
        description: 'A bundle linked to an application',
        category: 'complete-kits',
        pricingType: 'percentage',
        discountPercent: 10,
        applicationIds: [testApplicationId],
      });

      expect(result.id).toBeDefined();
      testBundleId = result.id;

      // Verify the bundle was created with applicationIds
      const bundle = await db.getPackageBundleById(testBundleId);
      expect(bundle).toBeDefined();
      expect(bundle?.applicationIds).toBeDefined();
      
      const parsedIds = JSON.parse(bundle?.applicationIds || '[]');
      expect(parsedIds).toContain(testApplicationId);
    });

    it('should update bundle applicationIds', async () => {
      if (!testBundleId || !testApplicationId) {
        console.log('Skipping test - no test bundle or application');
        return;
      }

      const caller = appRouter.createCaller(adminContext as any);
      
      // Update with empty applicationIds
      await caller.packageBundles.update({
        id: testBundleId,
        applicationIds: [],
      });

      let bundle = await db.getPackageBundleById(testBundleId);
      let parsedIds = JSON.parse(bundle?.applicationIds || '[]');
      expect(parsedIds).toEqual([]);

      // Update with applicationIds again
      await caller.packageBundles.update({
        id: testBundleId,
        applicationIds: [testApplicationId],
      });

      bundle = await db.getPackageBundleById(testBundleId);
      parsedIds = JSON.parse(bundle?.applicationIds || '[]');
      expect(parsedIds).toContain(testApplicationId);
    });
  });

  describe('Fetch Bundles by Application', () => {
    it('should retrieve bundles for a specific application', async () => {
      if (!testBundleId || !testApplicationId) {
        console.log('Skipping test - no test bundle or application');
        return;
      }

      const caller = appRouter.createCaller(publicContext as any);
      
      const bundles = await caller.packageBundles.getByApplicationId({
        applicationId: testApplicationId,
      });

      expect(Array.isArray(bundles)).toBe(true);
      
      // Our test bundle should be in the results
      const foundBundle = bundles.find((b: any) => b.id === testBundleId);
      expect(foundBundle).toBeDefined();
      expect(foundBundle?.name).toBe('Test Application Bundle');
    });

    it('should return empty array for application with no bundles', async () => {
      const caller = appRouter.createCaller(publicContext as any);
      
      // Use a non-existent application ID
      const bundles = await caller.packageBundles.getByApplicationId({
        applicationId: 999999,
      });

      expect(Array.isArray(bundles)).toBe(true);
      expect(bundles.length).toBe(0);
    });
  });

  describe('Database Helper Functions', () => {
    it('should correctly filter bundles by applicationId', async () => {
      if (!testApplicationId) {
        console.log('Skipping test - no applications found');
        return;
      }

      const bundles = await db.getPackageBundlesByApplicationId(testApplicationId);
      
      expect(Array.isArray(bundles)).toBe(true);
      
      // All returned bundles should have this applicationId in their applicationIds
      bundles.forEach((bundle: any) => {
        const ids = JSON.parse(bundle.applicationIds || '[]');
        expect(ids).toContain(testApplicationId);
      });
    });

    it('should include bundle items with products', async () => {
      if (!testBundleId || !testProductId) {
        console.log('Skipping test - no test bundle or product');
        return;
      }

      // Add a product to the bundle
      const caller = appRouter.createCaller(adminContext as any);
      await caller.packageBundles.addItem({
        bundleId: testBundleId,
        productId: testProductId,
        quantity: 1,
      });

      // Fetch bundles by application
      const bundles = await db.getPackageBundlesByApplicationId(testApplicationId);
      const testBundle = bundles.find((b: any) => b.id === testBundleId);
      
      expect(testBundle).toBeDefined();
      expect(testBundle?.items).toBeDefined();
      expect(Array.isArray(testBundle?.items)).toBe(true);
      
      if (testBundle?.items.length > 0) {
        expect(testBundle.items[0].product).toBeDefined();
        expect(testBundle.items[0].product.id).toBe(testProductId);
      }
    });
  });
});
