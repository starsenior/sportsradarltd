import { describe, it, expect, beforeAll } from "vitest";
import { appRouter } from "./routers";
import * as db from "./db";

describe("Product Bundles Feature", () => {
  let adminContext: any;
  let testMainProductId: number;
  let testBundleProductId: number;

  beforeAll(async () => {
    // Create admin context for testing
    adminContext = {
      user: {
        id: 1,
        openId: "test-admin",
        name: "Test Admin",
        email: "admin@test.com",
        role: "admin" as const,
      },
    };

    // Get existing products for testing
    const products = await db.getAllProducts();
    if (products.length >= 2) {
      testMainProductId = products[0].id;
      testBundleProductId = products[1].id;
    }
  });

  it("should create a product bundle", async () => {
    if (!testMainProductId || !testBundleProductId) {
      console.log("Skipping test: Not enough products in database");
      return;
    }

    const caller = appRouter.createCaller(adminContext);
    const result = await caller.bundles.create({
      mainProductId: testMainProductId,
      bundleProductId: testBundleProductId,
      displayOrder: 1,
    });

    expect(result.success).toBe(true);
  });

  it("should retrieve all product bundles", async () => {
    const caller = appRouter.createCaller(adminContext);
    const bundles = await caller.bundles.getAll();

    expect(Array.isArray(bundles)).toBe(true);
    if (bundles.length > 0) {
      expect(bundles[0]).toHaveProperty("mainProduct");
      expect(bundles[0]).toHaveProperty("bundleProduct");
      expect(bundles[0]).toHaveProperty("displayOrder");
      expect(bundles[0]).toHaveProperty("active");
    }
  });

  it("should retrieve bundles for a specific product", async () => {
    if (!testMainProductId) {
      console.log("Skipping test: No main product ID");
      return;
    }

    const caller = appRouter.createCaller(adminContext);
    const bundles = await caller.bundles.getByProduct({
      productId: testMainProductId,
    });

    expect(Array.isArray(bundles)).toBe(true);
  });

  it("should delete a product bundle", async () => {
    const caller = appRouter.createCaller(adminContext);
    const allBundles = await caller.bundles.getAll();

    if (allBundles.length > 0) {
      const bundleToDelete = allBundles[0];
      const result = await caller.bundles.delete({ id: bundleToDelete.id });
      expect(result.success).toBe(true);
    } else {
      console.log("Skipping delete test: No bundles to delete");
    }
  });
});
