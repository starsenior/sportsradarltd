import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { getDb } from './db';
import { reviews } from '../drizzle/schema';
import { eq } from 'drizzle-orm';

describe('YouTube Metadata for Reviews', () => {
  let testReviewId: number;

  beforeAll(async () => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');

    // Create a test review with YouTube metadata
    const result = await db.insert(reviews).values({
      productId: 1,
      rating: 5,
      title: 'Test Review with YouTube Metadata',
      comment: 'This is a test review with video',
      reviewerName: 'Test Reviewer',
      reviewerEmail: 'test@example.com',
      media: JSON.stringify(['https://youtube.com/watch?v=test123']),
      approved: false,
      verifiedPurchase: false,
      helpful: 0,
      captionCertification: true,
      audienceSetting: 'not_made_for_kids',
      ageRestriction: 'none',
    });

    testReviewId = Number(result[0].insertId);
  });

  afterAll(async () => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');

    // Clean up test review
    await db.delete(reviews).where(eq(reviews.id, testReviewId));
  });

  it('should store YouTube metadata fields in database', async () => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');

    const review = await db
      .select()
      .from(reviews)
      .where(eq(reviews.id, testReviewId))
      .limit(1);

    expect(review).toHaveLength(1);
    expect(review[0].captionCertification).toBe(true);
    expect(review[0].audienceSetting).toBe('not_made_for_kids');
    expect(review[0].ageRestriction).toBe('none');
  });

  it('should accept null values for YouTube metadata', async () => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');

    const result = await db.insert(reviews).values({
      productId: 1,
      rating: 4,
      title: 'Review without YouTube metadata',
      comment: 'This review has no video',
      reviewerName: 'Another Tester',
      reviewerEmail: 'another@example.com',
      approved: false,
      verifiedPurchase: false,
      helpful: 0,
      captionCertification: null,
      audienceSetting: null,
      ageRestriction: 'none',
    });

    const reviewId = Number(result[0].insertId);

    const review = await db
      .select()
      .from(reviews)
      .where(eq(reviews.id, reviewId))
      .limit(1);

    expect(review).toHaveLength(1);
    expect(review[0].captionCertification).toBeNull();
    expect(review[0].audienceSetting).toBeNull();
    expect(review[0].ageRestriction).toBe('none');

    // Clean up
    await db.delete(reviews).where(eq(reviews.id, reviewId));
  });

  it('should accept made_for_kids audience setting', async () => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');

    const result = await db.insert(reviews).values({
      productId: 1,
      rating: 5,
      title: 'Kids content review',
      comment: 'This is made for kids',
      reviewerName: 'Kids Reviewer',
      reviewerEmail: 'kids@example.com',
      approved: false,
      verifiedPurchase: false,
      helpful: 0,
      captionCertification: false,
      audienceSetting: 'made_for_kids',
      ageRestriction: 'none',
    });

    const reviewId = Number(result[0].insertId);

    const review = await db
      .select()
      .from(reviews)
      .where(eq(reviews.id, reviewId))
      .limit(1);

    expect(review).toHaveLength(1);
    expect(review[0].audienceSetting).toBe('made_for_kids');

    // Clean up
    await db.delete(reviews).where(eq(reviews.id, reviewId));
  });

  it('should accept age_18_plus restriction', async () => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');

    const result = await db.insert(reviews).values({
      productId: 1,
      rating: 5,
      title: 'Adult content review',
      comment: 'This is for adults only',
      reviewerName: 'Adult Reviewer',
      reviewerEmail: 'adult@example.com',
      approved: false,
      verifiedPurchase: false,
      helpful: 0,
      captionCertification: true,
      audienceSetting: 'not_made_for_kids',
      ageRestriction: 'age_18_plus',
    });

    const reviewId = Number(result[0].insertId);

    const review = await db
      .select()
      .from(reviews)
      .where(eq(reviews.id, reviewId))
      .limit(1);

    expect(review).toHaveLength(1);
    expect(review[0].ageRestriction).toBe('age_18_plus');

    // Clean up
    await db.delete(reviews).where(eq(reviews.id, reviewId));
  });
});
