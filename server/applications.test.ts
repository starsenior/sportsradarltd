import { describe, it, expect, beforeAll } from "vitest";
import * as db from "./db";

describe("Applications CMS", () => {
  let testApplicationId: number;

  beforeAll(async () => {
    // Ensure database connection is available
    const database = await db.getDb();
    expect(database).toBeTruthy();
  });

  it("should create a new application", async () => {
    const result = await db.createApplicationNote({
      title: "Baseball Speed Training",
      slug: "baseball-speed-training",
      excerpt: "Learn how radar guns help baseball players improve their pitching speed",
      content: "# Baseball Speed Training\n\nRadar guns are essential tools for baseball training...",
      featuredImage: "https://example.com/baseball.jpg",
      status: "published",
      metaTitle: "Baseball Speed Training with Radar Guns",
      metaDescription: "Professional baseball training using radar speed measurement",
      metaKeywords: "baseball, radar, speed, training, pitching",
      publishedAt: new Date(),
      createdBy: 1,
    });

    expect(result).toBeTruthy();
    testApplicationId = (result as any).insertId || (result as any)[0]?.insertId;
    expect(testApplicationId).toBeGreaterThan(0);
  });

  it("should retrieve application by ID", async () => {
    const application = await db.getApplicationNoteById(testApplicationId);
    expect(application).toBeTruthy();
    expect(application?.title).toBe("Baseball Speed Training");
    expect(application?.slug).toBe("baseball-speed-training");
    expect(application?.status).toBe("published");
  });

  it("should retrieve application by slug", async () => {
    const application = await db.getApplicationNoteBySlug("baseball-speed-training");
    expect(application).toBeTruthy();
    expect(application?.id).toBe(testApplicationId);
    expect(application?.title).toBe("Baseball Speed Training");
  });

  it("should get all applications", async () => {
    const applications = await db.getAllApplicationNotes();
    expect(applications).toBeTruthy();
    expect(Array.isArray(applications)).toBe(true);
    expect(applications.length).toBeGreaterThan(0);
  });

  it("should get only published applications", async () => {
    const published = await db.getPublishedApplicationNotes();
    expect(published).toBeTruthy();
    expect(Array.isArray(published)).toBe(true);
    // All should have status 'published'
    published.forEach((app: any) => {
      expect(app.status).toBe("published");
    });
  });

  it("should update an application", async () => {
    await db.updateApplicationNote(testApplicationId, {
      title: "Baseball Speed Training - Updated",
      excerpt: "Updated excerpt about baseball training",
    });

    const updated = await db.getApplicationNoteById(testApplicationId);
    expect(updated?.title).toBe("Baseball Speed Training - Updated");
    expect(updated?.excerpt).toBe("Updated excerpt about baseball training");
  });

  it("should link products to application", async () => {
    // Assuming product IDs 1 and 2 exist
    await db.setApplicationNoteProducts(testApplicationId, [1, 2]);

    const products = await db.getApplicationNoteProducts(testApplicationId);
    expect(products).toBeTruthy();
    expect(Array.isArray(products)).toBe(true);
    expect(products.length).toBe(2);
  });

  it("should update product links", async () => {
    // Change to different products
    await db.setApplicationNoteProducts(testApplicationId, [1, 3, 4]);

    const products = await db.getApplicationNoteProducts(testApplicationId);
    expect(products.length).toBe(3);
  });

  it("should delete an application", async () => {
    await db.deleteApplicationNote(testApplicationId);

    const deleted = await db.getApplicationNoteById(testApplicationId);
    expect(deleted).toBeNull();
  });

  it("should handle non-existent application", async () => {
    const nonExistent = await db.getApplicationNoteById(999999);
    expect(nonExistent).toBeNull();
  });

  it("should handle non-existent slug", async () => {
    const nonExistent = await db.getApplicationNoteBySlug("non-existent-slug-12345");
    expect(nonExistent).toBeNull();
  });
});
