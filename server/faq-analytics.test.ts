import { describe, it, expect, beforeAll } from "vitest";
import * as db from "./db";

describe("FAQ Analytics", () => {
  let testFaqId: number;

  beforeAll(async () => {
    // Create a test FAQ for analytics tracking
    testFaqId = await db.createFAQ({
      category: "Test",
      question: "Test question for analytics?",
      answer: "Test answer for analytics tracking.",
      displayOrder: 999,
      isPublished: true,
    });
  });

  it("should track FAQ view and increment view count", async () => {
    // Track first view
    await db.trackFAQView(testFaqId);

    // Get analytics
    const analytics = await db.getFAQAnalytics();
    const testAnalytics = analytics.find((a) => a.faqId === testFaqId);

    expect(testAnalytics).toBeDefined();
    expect(testAnalytics?.viewCount).toBe(1);
    expect(testAnalytics?.question).toBe("Test question for analytics?");

    // Track second view
    await db.trackFAQView(testFaqId);

    // Get updated analytics
    const updatedAnalytics = await db.getFAQAnalytics();
    const updatedTestAnalytics = updatedAnalytics.find(
      (a) => a.faqId === testFaqId
    );

    expect(updatedTestAnalytics?.viewCount).toBe(2);
  });

  it("should get FAQ analytics by category", async () => {
    const categoryAnalytics = await db.getFAQAnalyticsByCategory("Test");
    const testAnalytics = categoryAnalytics.find((a) => a.faqId === testFaqId);

    expect(testAnalytics).toBeDefined();
    expect(testAnalytics?.category).toBe("Test");
  });

  it("should get top viewed FAQs", async () => {
    // Track multiple views to ensure it appears in top list
    await db.trackFAQView(testFaqId);
    await db.trackFAQView(testFaqId);
    await db.trackFAQView(testFaqId);

    const topFaqs = await db.getTopViewedFAQs(10);

    expect(topFaqs.length).toBeGreaterThan(0);
    expect(topFaqs[0]).toHaveProperty("viewCount");
    expect(topFaqs[0]).toHaveProperty("question");
    expect(topFaqs[0]).toHaveProperty("category");
  });

  it("should order FAQs by view count descending", async () => {
    const analytics = await db.getFAQAnalytics();

    // Check if results are ordered by viewCount descending
    for (let i = 0; i < analytics.length - 1; i++) {
      expect(analytics[i].viewCount).toBeGreaterThanOrEqual(
        analytics[i + 1].viewCount
      );
    }
  });
});
