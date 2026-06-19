import { eq, desc, and, gte } from 'drizzle-orm';
import { getDb } from './db';
import { reviews } from '../drizzle/schema';

// Get approved reviews for a specific product (by productId string in displayLocations)
export async function getApprovedReviewsByProduct(productId: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  // Get the product to find its productId string
  const { products } = await import('../drizzle/schema');
  const productResult = await db
    .select()
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);
  
  if (!productResult[0]) return [];
  
  const productIdString = productResult[0].productId;
  
  // Get all approved reviews
  const allReviews = await db
    .select()
    .from(reviews)
    .where(eq(reviews.approved, true))
    .orderBy(desc(reviews.createdAt));
  
  // Filter reviews where displayLocations contains this product's productId
  const filteredReviews = allReviews.filter(review => {
    if (!review.displayLocations) return false;
    try {
      const locations = JSON.parse(review.displayLocations);
      if (!Array.isArray(locations)) return false;
      
      // Check if any location matches the productIdString (case-insensitive)
      return locations.some(loc => {
        const locStr = String(loc).trim().toUpperCase();
        const prodStr = String(productIdString).trim().toUpperCase();
        return locStr === prodStr;
      });
    } catch {
      return false;
    }
  });
  
  // Sort: featured reviews (with 'home' in displayLocations) first, then by date
  return filteredReviews.sort((a, b) => {
    try {
      const aLocations = JSON.parse(a.displayLocations || '[]');
      const bLocations = JSON.parse(b.displayLocations || '[]');
      const aIsFeatured = Array.isArray(aLocations) && aLocations.includes('home');
      const bIsFeatured = Array.isArray(bLocations) && bLocations.includes('home');
      
      if (aIsFeatured && !bIsFeatured) return -1;
      if (!aIsFeatured && bIsFeatured) return 1;
      
      // If both featured or both not featured, sort by date (newest first)
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    } catch {
      return 0;
    }
  });
}

export async function getAllReviewsByProduct(productId: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  return await db
    .select()
    .from(reviews)
    .where(eq(reviews.productId, productId))
    .orderBy(desc(reviews.createdAt));
}

export async function getReviewById(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  const result = await db
    .select()
    .from(reviews)
    .where(eq(reviews.id, id))
    .limit(1);
  return result[0] || null;
}

export async function createReview(data: {
  productId: number;
  reviewerName: string;
  reviewerEmail?: string | null;
  rating: number;
  title: string;
  comment: string;
  media?: string | null;
  approved?: boolean;
  verifiedPurchase?: boolean;
  helpful?: number;
  captionCertification?: boolean | null;
  audienceSetting?: string | null;
  ageRestriction?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  const result = await db.insert(reviews).values({
    productId: data.productId,
    reviewerName: data.reviewerName,
    reviewerEmail: data.reviewerEmail || null,
    rating: data.rating,
    title: data.title,
    comment: data.comment,
    media: data.media || null,
    approved: data.approved ?? false,
    verifiedPurchase: data.verifiedPurchase ?? false,
    helpful: data.helpful ?? 0,
    captionCertification: data.captionCertification ?? null,
    audienceSetting: data.audienceSetting ?? null,
    ageRestriction: data.ageRestriction ?? 'none',
    displayLocations: null,
    createdAt: new Date(),
  });
  return result;
}

export async function updateReview(id: number, data: Partial<{
  approved: boolean;
  displayLocations: string | null;
  rating: number;
  title: string;
  comment: string;
  reviewerName: string;
  reviewerEmail: string | null;
  media: string | null;
}>) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  return await db
    .update(reviews)
    .set(data)
    .where(eq(reviews.id, id));
}

export async function deleteReview(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  return await db
    .delete(reviews)
    .where(eq(reviews.id, id));
}

export async function getAllReviews() {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  return await db
    .select()
    .from(reviews)
    .orderBy(desc(reviews.createdAt));
}

export async function getRecentReviews(limit: number = 5) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  return await db
    .select()
    .from(reviews)
    .where(eq(reviews.approved, true))
    .orderBy(desc(reviews.createdAt))
    .limit(limit);
}

export async function getPendingReviews() {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  return await db
    .select()
    .from(reviews)
    .where(eq(reviews.approved, false))
    .orderBy(desc(reviews.createdAt));
}

export async function getReviewStats(productId: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const productReviews = await db
    .select()
    .from(reviews)
    .where(and(
      eq(reviews.productId, productId),
      eq(reviews.approved, true)
    ));
  
  if (productReviews.length === 0) {
    return {
      total: 0,
      average: 0,
      distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
    };
  }
  
  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  
  productReviews.forEach(review => {
    sum += review.rating;
    distribution[review.rating as keyof typeof distribution]++;
  });
  
  return {
    total: productReviews.length,
    average: sum / productReviews.length,
    distribution
  };
}

export async function getReviewsByRating(rating: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  return await db
    .select()
    .from(reviews)
    .where(and(
      eq(reviews.rating, rating),
      eq(reviews.approved, true)
    ))
    .orderBy(desc(reviews.createdAt));
}

export async function getReviewsByDateRange(startDate: Date, endDate: Date) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  return await db
    .select()
    .from(reviews)
    .where(and(
      gte(reviews.createdAt, startDate),
      eq(reviews.approved, true)
    ))
    .orderBy(desc(reviews.createdAt));
}

export async function getAllApprovedReviews() {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  const allReviews = await db
    .select()
    .from(reviews)
    .where(eq(reviews.approved, true))
    .orderBy(desc(reviews.createdAt));
  
  // Sort: featured reviews (with 'home' in displayLocations) first, then by date
  return allReviews.sort((a, b) => {
    try {
      const aLocations = JSON.parse(a.displayLocations || '[]');
      const bLocations = JSON.parse(b.displayLocations || '[]');
      const aIsFeatured = Array.isArray(aLocations) && aLocations.includes('home');
      const bIsFeatured = Array.isArray(bLocations) && bLocations.includes('home');
      
      if (aIsFeatured && !bIsFeatured) return -1;
      if (!aIsFeatured && bIsFeatured) return 1;
      
      // If both featured or both not featured, sort by date (newest first)
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    } catch {
      return 0;
    }
  });
}

export async function getReviewsForHome() {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  const allReviews = await db
    .select()
    .from(reviews)
    .where(eq(reviews.approved, true))
    .orderBy(desc(reviews.createdAt));
  
  // Filter reviews where displayLocations contains 'home'
  const featuredReviews = allReviews.filter(review => {
    if (!review.displayLocations) return false;
    try {
      const locations = JSON.parse(review.displayLocations);
      return Array.isArray(locations) && locations.includes('home');
    } catch {
      return false;
    }
  });
  
  // Sort by date (newest first) - all are already featured
  return featuredReviews.sort((a, b) => {
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export async function getAverageRating(productId: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const productReviews = await db
    .select()
    .from(reviews)
    .where(and(
      eq(reviews.productId, productId),
      eq(reviews.approved, true)
    ));
  
  if (productReviews.length === 0) {
    return { average: 0, count: 0 };
  }
  
  const sum = productReviews.reduce((acc, review) => acc + review.rating, 0);
  return {
    average: sum / productReviews.length,
    count: productReviews.length
  };
}

// Update review featured status and display order
export async function updateReviewSettings(id: number, data: Partial<{
  displayLocations: string | null;
  displayOrder: number;
  adminResponse: string | null;
  adminResponseAt: Date | null;
  adminResponderId: number | null;
  isMostHelpful: boolean;
}>) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  return await db
    .update(reviews)
    .set(data)
    .where(eq(reviews.id, id));
}

// Vote review as helpful
export async function voteHelpful(id: number, isHelpful: boolean) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const review = await getReviewById(id);
  if (!review) throw new Error('Review not found');
  
  if (isHelpful) {
    return await db
      .update(reviews)
      .set({ helpful: (review.helpful || 0) + 1 })
      .where(eq(reviews.id, id));
  } else {
    return await db
      .update(reviews)
      .set({ notHelpful: (review.notHelpful || 0) + 1 })
      .where(eq(reviews.id, id));
  }
}

// Get all approved reviews with sorting options
export async function getApprovedReviewsWithFilters(filters?: {
  rating?: number;
  productId?: string;
  sortBy?: 'date' | 'helpful' | 'rating';
}) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  let allReviews = await db
    .select()
    .from(reviews)
    .where(eq(reviews.approved, true))
    .orderBy(desc(reviews.displayOrder), desc(reviews.createdAt));
  
  // Filter by rating if specified
  if (filters?.rating) {
    allReviews = allReviews.filter(r => r.rating === filters.rating);
  }
  
  // Filter by product if specified
  if (filters?.productId) {
    allReviews = allReviews.filter(review => {
      if (!review.displayLocations) return false;
      try {
        const locations = JSON.parse(review.displayLocations);
        if (!Array.isArray(locations)) return false;
        return locations.some(loc => 
          String(loc).trim().toUpperCase() === filters.productId!.trim().toUpperCase()
        );
      } catch {
        return false;
      }
    });
  }
  
  // Sort based on sortBy option
  if (filters?.sortBy === 'helpful') {
    allReviews.sort((a, b) => (b.helpful || 0) - (a.helpful || 0));
  } else if (filters?.sortBy === 'rating') {
    allReviews.sort((a, b) => b.rating - a.rating);
  }
  
  return allReviews;
}
