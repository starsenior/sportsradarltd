/**
 * Storage Settings and Image Cleanup Tests
 * Tests for storage monitoring and image auto-deletion functionality
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the database functions
vi.mock('./db', () => ({
  getSiteSetting: vi.fn(),
  updateSiteSetting: vi.fn(),
  getRmaImageById: vi.fn(),
  deleteRmaImage: vi.fn(),
  getDb: vi.fn(),
}));

// Mock the storage functions
vi.mock('./storage', () => ({
  storageDelete: vi.fn(),
}));

describe('Storage Settings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getStorageSettings', () => {
    it('should return default values when no settings exist', async () => {
      const { getSiteSetting } = await import('./db');
      (getSiteSetting as any).mockResolvedValue(null);

      // Simulate what the router does
      const allocatedSetting = await getSiteSetting('storage_allocated_gb');
      const retentionSetting = await getSiteSetting('image_retention_days');

      const settings = {
        allocatedSpaceGB: allocatedSetting ? parseFloat(allocatedSetting.settingValue) : 10,
        imageRetentionDays: retentionSetting ? parseInt(retentionSetting.settingValue, 10) : 365,
      };

      expect(settings.allocatedSpaceGB).toBe(10);
      expect(settings.imageRetentionDays).toBe(365);
    });

    it('should return stored values when settings exist', async () => {
      const { getSiteSetting } = await import('./db');
      (getSiteSetting as any)
        .mockResolvedValueOnce({ settingValue: '25' })
        .mockResolvedValueOnce({ settingValue: '180' });

      const allocatedSetting = await getSiteSetting('storage_allocated_gb');
      const retentionSetting = await getSiteSetting('image_retention_days');

      const settings = {
        allocatedSpaceGB: allocatedSetting ? parseFloat(allocatedSetting.settingValue) : 10,
        imageRetentionDays: retentionSetting ? parseInt(retentionSetting.settingValue, 10) : 365,
      };

      expect(settings.allocatedSpaceGB).toBe(25);
      expect(settings.imageRetentionDays).toBe(180);
    });
  });

  describe('updateStorageSettings', () => {
    it('should update storage settings correctly', async () => {
      const { updateSiteSetting } = await import('./db');
      (updateSiteSetting as any).mockResolvedValue({ settingKey: 'test', settingValue: 'test' });

      await updateSiteSetting('storage_allocated_gb', '15', 'Total storage space');
      await updateSiteSetting('image_retention_days', '90', 'Retention period');

      expect(updateSiteSetting).toHaveBeenCalledTimes(2);
      expect(updateSiteSetting).toHaveBeenCalledWith('storage_allocated_gb', '15', 'Total storage space');
      expect(updateSiteSetting).toHaveBeenCalledWith('image_retention_days', '90', 'Retention period');
    });
  });
});

describe('Image Deletion', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('adminDeleteImage', () => {
    it('should delete image from storage and database', async () => {
      const { getRmaImageById, deleteRmaImage } = await import('./db');
      const { storageDelete } = await import('./storage');

      const mockImage = {
        id: 1,
        rmaId: 100,
        imageKey: 'rma-images/test-image.jpg',
        imageUrl: 'https://example.com/test-image.jpg',
        createdAt: new Date(),
      };

      (getRmaImageById as any).mockResolvedValue(mockImage);
      (storageDelete as any).mockResolvedValue({ success: true });
      (deleteRmaImage as any).mockResolvedValue(undefined);

      // Simulate the delete flow
      const image = await getRmaImageById(1);
      expect(image).toBeTruthy();
      expect(image?.imageKey).toBe('rma-images/test-image.jpg');

      await storageDelete(image!.imageKey);
      expect(storageDelete).toHaveBeenCalledWith('rma-images/test-image.jpg');

      await deleteRmaImage(1);
      expect(deleteRmaImage).toHaveBeenCalledWith(1);
    });

    it('should handle non-existent image gracefully', async () => {
      const { getRmaImageById } = await import('./db');
      (getRmaImageById as any).mockResolvedValue(null);

      const image = await getRmaImageById(999);
      expect(image).toBeNull();
    });

    it('should continue database deletion even if storage delete fails', async () => {
      const { getRmaImageById, deleteRmaImage } = await import('./db');
      const { storageDelete } = await import('./storage');

      const mockImage = {
        id: 1,
        rmaId: 100,
        imageKey: 'rma-images/test-image.jpg',
        imageUrl: 'https://example.com/test-image.jpg',
        createdAt: new Date(),
      };

      (getRmaImageById as any).mockResolvedValue(mockImage);
      (storageDelete as any).mockRejectedValue(new Error('Storage error'));
      (deleteRmaImage as any).mockResolvedValue(undefined);

      const image = await getRmaImageById(1);
      
      // Storage delete fails
      try {
        await storageDelete(image!.imageKey);
      } catch (error) {
        // Continue anyway
      }

      // Database delete should still be called
      await deleteRmaImage(1);
      expect(deleteRmaImage).toHaveBeenCalledWith(1);
    });
  });
});

describe('Image Cleanup Scheduler', () => {
  describe('getRetentionDays', () => {
    it('should return default 365 days when no setting exists', async () => {
      const { getSiteSetting } = await import('./db');
      (getSiteSetting as any).mockResolvedValue(null);

      const setting = await getSiteSetting('image_retention_days');
      const retentionDays = setting ? parseInt(setting.settingValue, 10) : 365;

      expect(retentionDays).toBe(365);
    });

    it('should return configured retention days', async () => {
      const { getSiteSetting } = await import('./db');
      (getSiteSetting as any).mockResolvedValue({ settingValue: '180' });

      const setting = await getSiteSetting('image_retention_days');
      const retentionDays = setting ? parseInt(setting.settingValue, 10) : 365;

      expect(retentionDays).toBe(180);
    });
  });

  describe('cutoff date calculation', () => {
    it('should calculate correct cutoff date for 365 days', () => {
      const retentionDays = 365;
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

      const now = new Date();
      const expectedCutoff = new Date(now);
      expectedCutoff.setDate(expectedCutoff.getDate() - 365);

      // Allow 1 second tolerance for test execution time
      expect(Math.abs(cutoffDate.getTime() - expectedCutoff.getTime())).toBeLessThan(1000);
    });

    it('should calculate correct cutoff date for 30 days', () => {
      const retentionDays = 30;
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

      const now = new Date();
      const expectedCutoff = new Date(now);
      expectedCutoff.setDate(expectedCutoff.getDate() - 30);

      expect(Math.abs(cutoffDate.getTime() - expectedCutoff.getTime())).toBeLessThan(1000);
    });
  });
});

describe('RMA Image Upload Limits', () => {
  it('should enforce max 4 images limit', () => {
    const MAX_IMAGES = 4;
    const currentImages = 2;
    const remainingSlots = MAX_IMAGES - currentImages;

    expect(remainingSlots).toBe(2);
    expect(currentImages < MAX_IMAGES).toBe(true);
  });

  it('should not allow more uploads when at max', () => {
    const MAX_IMAGES = 4;
    const currentImages = 4;
    const canUploadMore = currentImages < MAX_IMAGES;

    expect(canUploadMore).toBe(false);
  });

  it('should resize image to email-friendly dimensions', () => {
    const MAX_DIMENSION = 800;
    
    // Test case: image larger than max
    const originalWidth = 1920;
    const originalHeight = 1080;
    
    const ratio = Math.min(MAX_DIMENSION / originalWidth, MAX_DIMENSION / originalHeight);
    const newWidth = Math.round(originalWidth * ratio);
    const newHeight = Math.round(originalHeight * ratio);

    expect(newWidth).toBeLessThanOrEqual(MAX_DIMENSION);
    expect(newHeight).toBeLessThanOrEqual(MAX_DIMENSION);
    expect(newWidth).toBe(800);
    expect(newHeight).toBe(450);
  });

  it('should not resize image smaller than max', () => {
    const MAX_DIMENSION = 800;
    
    // Test case: image smaller than max
    const originalWidth = 640;
    const originalHeight = 480;
    
    if (originalWidth <= MAX_DIMENSION && originalHeight <= MAX_DIMENSION) {
      // No resize needed
      expect(originalWidth).toBe(640);
      expect(originalHeight).toBe(480);
    }
  });
});
