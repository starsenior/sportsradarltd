import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { appRouter } from './routers';
import * as db from './db';

describe('Package Bundles System', () => {
  let testBundleId: number;
  let testProductId: number;

  // Mock admin context
  const adminContext = {
    user: {
      id: 1,
      email: 'admin@test.com',
      role: 'admin' as const,
      name: 'Test Admin',
    },
  };

  // Mock public context
  const publicContext = {
    user: null,
  };

  beforeAll(async () => {
    // Create a test product first with unique ID
    const uniqueId = `test-bundle-product-${Date.now()}`;
    const productResult = await db.createProduct({
      productId: uniqueId,
      name: 'Test Bundle Product',
      category: 'radar-guns',
      price: '100.00',
      inStock: true,
      stockStatus: 'in_stock',
      shippingWeight: 5,
      handlingDays: 2,
    });
    testProductId = productResult.insertId;
  });

  afterAll(async () => {
    // Cleanup: delete test bundle and product
    if (testBundleId) {
      try {
        await db.deletePackageBundle(testBundleId);
      } catch (e) {
        // Ignore if already deleted
      }
    }
    if (testProductId) {
      try {
        await db.deleteProduct(testProductId);
      } catch (e) {
        // Ignore if already deleted
      }
    }
  });

  describe('Admin Bundle Management', () => {
    it('should create a new package bundle', async () => {
      const caller = appRouter.createCaller(adminContext as any);

      const uniqueBundleId = `test-complete-kit-${Date.now()}`;
      const result = await caller.packageBundles.create({
        bundleId: uniqueBundleId,
        name: 'Test Complete Kit',
        description: 'A complete testing kit with everything you need',
        shortDescription: 'Complete testing kit',
        category: 'complete-kits',
        pricingType: 'fixed',
        bundlePrice: 250.00,
        featured: true,
        active: true,
      });

      expect(result).toHaveProperty('id');
      expect(result.id).toBeGreaterThan(0);
      testBundleId = result.id;
    });

    it('should retrieve all bundles (admin)', async () => {
      const caller = appRouter.createCaller(adminContext as any);
      const bundles = await caller.packageBundles.getAll();

      expect(Array.isArray(bundles)).toBe(true);
      expect(bundles.length).toBeGreaterThan(0);
      
      const testBundle = bundles.find(b => b.id === testBundleId);
      expect(testBundle).toBeDefined();
      expect(testBundle?.name).toBe('Test Complete Kit');
    });

    it('should add products to bundle', async () => {
      const caller = appRouter.createCaller(adminContext as any);

      const result = await caller.packageBundles.addItem({
        bundleId: testBundleId,
        productId: testProductId,
        quantity: 2,
        displayOrder: 1,
      });

      expect(result).toHaveProperty('id');
      expect(result.id).toBeGreaterThan(0);
    });

    it('should update bundle information', async () => {
      const caller = appRouter.createCaller(adminContext as any);

      const result = await caller.packageBundles.update({
        id: testBundleId,
        name: 'Updated Test Kit',
        bundlePrice: 275.00,
      });

      expect(result.success).toBe(true);

      // Verify update
      const bundle = await db.getPackageBundleById(testBundleId);
      expect(bundle?.name).toBe('Updated Test Kit');
      expect(bundle?.bundlePrice).toBe('275.00');
    });

    it('should get bundle with products', async () => {
      const caller = appRouter.createCaller(adminContext as any);

      const bundle = await caller.packageBundles.getById({
        id: testBundleId,
      });

      expect(bundle).toBeDefined();
      expect(bundle?.name).toBe('Updated Test Kit');
      expect(bundle?.items).toBeDefined();
      expect(Array.isArray(bundle?.items)).toBe(true);
      expect(bundle?.items?.length).toBeGreaterThan(0);
    });
  });

  describe('Public Bundle Access', () => {
    it('should retrieve active bundles (public)', async () => {
      const caller = appRouter.createCaller(publicContext as any);
      const bundles = await caller.packageBundles.getActive();

      expect(Array.isArray(bundles)).toBe(true);
      
      // All returned bundles should be active
      bundles.forEach(bundle => {
        expect(bundle.active).toBe(true);
      });
    });

    it('should get bundle by bundleId (public)', async () => {
      const caller = appRouter.createCaller(publicContext as any);

      // Get the actual bundle to find its bundleId
      const testBundle = await db.getPackageBundleById(testBundleId);
      if (!testBundle) {
        throw new Error('Test bundle not found');
      }

      const bundle = await caller.packageBundles.getByBundleId({
        bundleId: testBundle.bundleId,
      });

      expect(bundle).toBeDefined();
      expect(bundle?.bundleId).toBe(testBundle.bundleId);
      expect(bundle?.items).toBeDefined();
    });

    it('should not allow public users to create bundles', async () => {
      const caller = appRouter.createCaller(publicContext as any);

      await expect(
        caller.packageBundles.create({
          bundleId: 'unauthorized-bundle',
          name: 'Unauthorized Bundle',
          description: 'This should fail',
          category: 'test',
          pricingType: 'fixed',
          bundlePrice: 100.00,
        })
      ).rejects.toThrow();
    });

    it('should not allow public users to delete bundles', async () => {
      const caller = appRouter.createCaller(publicContext as any);

      await expect(
        caller.packageBundles.delete({ id: testBundleId })
      ).rejects.toThrow();
    });
  });

  describe('Bundle Pricing', () => {
    it('should support fixed pricing', async () => {
      const bundle = await db.getPackageBundleById(testBundleId);
      
      expect(bundle?.pricingType).toBe('fixed');
      expect(bundle?.bundlePrice).toBeDefined();
      expect(parseFloat(bundle?.bundlePrice || '0')).toBeGreaterThan(0);
    });

    it('should support percentage discount pricing', async () => {
      const caller = appRouter.createCaller(adminContext as any);

      // Create a percentage-based bundle
      const uniqueBundleId = `test-percentage-bundle-${Date.now()}`;
      const result = await caller.packageBundles.create({
        bundleId: uniqueBundleId,
        name: 'Test Percentage Bundle',
        description: 'Bundle with percentage discount',
        category: 'test',
        pricingType: 'percentage',
        discountPercent: 15,
        active: true,
      });

      const bundle = await db.getPackageBundleById(result.id);
      expect(bundle?.pricingType).toBe('percentage');
      expect(bundle?.discountPercent).toBe(15);

      // Cleanup
      await db.deletePackageBundle(result.id);
    });
  });

  describe('Database Helpers', () => {
    it('should get package bundle items', async () => {
      const items = await db.getPackageBundleItems(testBundleId);

      expect(Array.isArray(items)).toBe(true);
      expect(items.length).toBeGreaterThan(0);
      expect(items[0]).toHaveProperty('productId');
      expect(items[0]).toHaveProperty('quantity');
    });

    it('should get bundle with products using helper', async () => {
      const bundle = await db.getPackageBundleWithProducts(testBundleId);

      expect(bundle).toBeDefined();
      expect(bundle?.items).toBeDefined();
      expect(Array.isArray(bundle?.items)).toBe(true);
      
      if (bundle?.items && bundle.items.length > 0) {
        expect(bundle.items[0]).toHaveProperty('product');
        expect(bundle.items[0].product).toHaveProperty('name');
      }
    });
  });
});
