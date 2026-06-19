import { describe, it, expect, beforeAll } from 'vitest';
import { appRouter } from './routers';
import * as db from './db';

describe('Settings Router', () => {
  let adminContext: any;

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

  it('should get video upload limit setting', async () => {
    const caller = appRouter.createCaller(adminContext);
    
    const result = await caller.settings.get({ key: 'video_upload_limit_mb' });
    
    expect(result).toBeDefined();
    expect(result?.settingKey).toBe('video_upload_limit_mb');
    expect(result?.settingValue).toBeDefined();
  });

  it('should update video upload limit setting', async () => {
    const caller = appRouter.createCaller(adminContext);
    
    // Update to 500 MB
    const result = await caller.settings.update({
      key: 'video_upload_limit_mb',
      value: '500',
      description: 'Maximum file size for video uploads in megabytes'
    });
    
    expect(result).toBeDefined();
    expect(result?.settingValue).toBe('500');
    
    // Verify the update
    const updated = await caller.settings.get({ key: 'video_upload_limit_mb' });
    expect(updated?.settingValue).toBe('500');
    
    // Reset to default
    await caller.settings.update({
      key: 'video_upload_limit_mb',
      value: '250',
      description: 'Maximum file size for video uploads in megabytes'
    });
  });

  it('should reject non-admin access to settings', async () => {
    const userContext = {
      user: {
        id: 2,
        email: 'user@test.com',
        role: 'user' as const,
      },
    };
    
    const caller = appRouter.createCaller(userContext);
    
    await expect(
      caller.settings.get({ key: 'video_upload_limit_mb' })
    ).rejects.toThrow();
  });
});
