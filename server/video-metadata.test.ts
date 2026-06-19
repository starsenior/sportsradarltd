import { describe, it, expect, beforeAll } from 'vitest';
import { appRouter } from './routers';
import * as db from './db';

describe('Video Metadata Router', () => {
  let adminContext: any;
  let testVideoId: number;

  beforeAll(async () => {
    // Create admin context for testing
    adminContext = {
      user: {
        id: 1,
        email: 'admin@test.com',
        role: 'admin' as const,
      },
    };
  });

  it('should create video metadata', async () => {
    const caller = appRouter.createCaller(adminContext);
    
    const result = await caller.videoMetadata.create({
      productId: 1,
      videoUrl: 'https://example.com/test-video.mp4',
      videoType: 'direct',
      fileSizeMb: 150.5,
      fileName: 'test-video.mp4',
      uploadedBy: 1,
    });
    
    expect(result).toBeDefined();
    expect(result.insertId).toBeGreaterThan(0);
    testVideoId = result.insertId;
  });

  it('should get all video metadata', async () => {
    const caller = appRouter.createCaller(adminContext);
    
    const result = await caller.videoMetadata.getAll();
    
    expect(result).toBeDefined();
    expect(Array.isArray(result)).toBe(true);
  });

  it('should get videos exceeding limit', async () => {
    const caller = appRouter.createCaller(adminContext);
    
    // Test with 100MB limit (should find our 150MB video)
    const result = await caller.videoMetadata.getExceedingLimit({ limitMb: 100 });
    
    expect(result).toBeDefined();
    expect(Array.isArray(result)).toBe(true);
    
    // Our test video (150MB) should be in the results
    const hasTestVideo = result.some((v: any) => v.fileSizeMb && Number(v.fileSizeMb) > 100);
    expect(hasTestVideo).toBe(true);
  });

  it('should get videos by product', async () => {
    const caller = appRouter.createCaller(adminContext);
    
    const result = await caller.videoMetadata.getByProduct({ productId: 1 });
    
    expect(result).toBeDefined();
    expect(Array.isArray(result)).toBe(true);
  });

  it('should delete video metadata', async () => {
    const caller = appRouter.createCaller(adminContext);
    
    if (testVideoId) {
      const result = await caller.videoMetadata.delete({ id: testVideoId });
      expect(result.success).toBe(true);
    }
  });

  it('should reject non-admin access to video metadata', async () => {
    const userContext = {
      user: {
        id: 2,
        email: 'user@test.com',
        role: 'user' as const,
      },
    };
    
    const caller = appRouter.createCaller(userContext);
    
    await expect(
      caller.videoMetadata.getAll()
    ).rejects.toThrow();
  });
});
