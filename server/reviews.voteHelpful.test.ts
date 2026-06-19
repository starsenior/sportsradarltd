import { describe, it, expect, beforeAll } from 'vitest';
import { appRouter } from './routers';
import * as reviewsDb from './reviews-db';
import * as db from './db';

describe('reviews.voteHelpful', () => {
  let testReviewId: number;

  beforeAll(async () => {
    // Create a test product
    const products = await db.getAllProducts();
    const testProduct = products[0];
    
    if (!testProduct) {
      throw new Error('No products found in database for testing');
    }

    // Create a test review
    const result = await reviewsDb.createReview({
      productId: testProduct.id,
      rating: 5,
      title: 'Test Review for Helpful Voting',
      comment: 'This is a test review to verify helpful voting works correctly.',
      reviewerName: 'Test Voter',
      reviewerEmail: 'testvote@example.com',
      media: null,
      approved: true,
      verifiedPurchase: false,
      helpful: 0,
      captionCertification: null,
      audienceSetting: null,
      ageRestriction: 'none',
    });

    testReviewId = result[0].insertId;
  });

  it('should increment helpful count when voting helpful', async () => {
    const caller = appRouter.createCaller({ user: null });

    // Get initial review state
    const initialReview = await reviewsDb.getReviewById(testReviewId);
    expect(initialReview).toBeDefined();
    const initialHelpfulCount = initialReview!.helpful || 0;

    // Vote as helpful
    const voteResult = await caller.reviews.voteHelpful({
      reviewId: testReviewId,
      isHelpful: true,
    });

    expect(voteResult.success).toBe(true);

    // Verify helpful count increased
    const updatedReview = await reviewsDb.getReviewById(testReviewId);
    expect(updatedReview).toBeDefined();
    expect(updatedReview!.helpful).toBe(initialHelpfulCount + 1);
  });

  it('should increment notHelpful count when voting not helpful', async () => {
    const caller = appRouter.createCaller({ user: null });

    // Get initial review state
    const initialReview = await reviewsDb.getReviewById(testReviewId);
    expect(initialReview).toBeDefined();
    const initialNotHelpfulCount = initialReview!.notHelpful || 0;

    // Vote as not helpful
    const voteResult = await caller.reviews.voteHelpful({
      reviewId: testReviewId,
      isHelpful: false,
    });

    expect(voteResult.success).toBe(true);

    // Verify notHelpful count increased
    const updatedReview = await reviewsDb.getReviewById(testReviewId);
    expect(updatedReview).toBeDefined();
    expect(updatedReview!.notHelpful).toBe(initialNotHelpfulCount + 1);
  });

  it('should handle multiple votes correctly', async () => {
    const caller = appRouter.createCaller({ user: null });

    // Get initial state
    const initialReview = await reviewsDb.getReviewById(testReviewId);
    const initialHelpful = initialReview!.helpful || 0;

    // Vote helpful 3 times
    await caller.reviews.voteHelpful({ reviewId: testReviewId, isHelpful: true });
    await caller.reviews.voteHelpful({ reviewId: testReviewId, isHelpful: true });
    await caller.reviews.voteHelpful({ reviewId: testReviewId, isHelpful: true });

    // Verify count increased by 3
    const updatedReview = await reviewsDb.getReviewById(testReviewId);
    expect(updatedReview!.helpful).toBe(initialHelpful + 3);
  });
});
