/**
 * Image Cleanup Scheduler
 * Automatically deletes RMA images older than the configured retention period
 * Default: 1 year (365 days)
 * 
 * Runs daily at 3:00 AM EST to minimize impact on server performance
 */

import cron, { ScheduledTask } from 'node-cron';
import { COMPANY_INFO } from '../shared/constants';

let scheduledTask: ScheduledTask | null = null;

// Default retention period in days
const DEFAULT_RETENTION_DAYS = 365;

/**
 * Get the configured retention period from database
 * Falls back to default if not configured
 */
async function getRetentionDays(): Promise<number> {
  try {
    const { getSiteSetting } = await import('./db');
    const setting = await getSiteSetting('image_retention_days');
    if (setting) {
      const days = parseInt(setting.settingValue, 10);
      if (!isNaN(days) && days > 0) {
        return days;
      }
    }
  } catch (error) {
    console.error('[Image Cleanup] Failed to get retention setting:', error);
  }
  return DEFAULT_RETENTION_DAYS;
}

/**
 * Get images older than the retention period
 */
async function getExpiredImages(retentionDays: number): Promise<Array<{ id: number; imageKey: string; createdAt: Date }>> {
  try {
    const { getDb } = await import('./db');
    const { rmaImages } = await import('../drizzle/schema');
    const { lt, sql } = await import('drizzle-orm');
    
    const db = await getDb();
    if (!db) return [];
    
    // Calculate cutoff date
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
    
    const expiredImages = await db.select({
      id: rmaImages.id,
      imageKey: rmaImages.imageKey,
      createdAt: rmaImages.createdAt,
    })
    .from(rmaImages)
    .where(lt(rmaImages.createdAt, cutoffDate));
    
    return expiredImages;
  } catch (error) {
    console.error('[Image Cleanup] Failed to get expired images:', error);
    return [];
  }
}

/**
 * Delete expired images from storage and database
 */
async function cleanupExpiredImages(): Promise<{ deleted: number; errors: number }> {
  const retentionDays = await getRetentionDays();
  console.log(`[Image Cleanup] Using retention period: ${retentionDays} days`);
  
  const expiredImages = await getExpiredImages(retentionDays);
  console.log(`[Image Cleanup] Found ${expiredImages.length} expired images`);
  
  if (expiredImages.length === 0) {
    return { deleted: 0, errors: 0 };
  }
  
  const { storageDelete } = await import('./storage');
  const { deleteRmaImage } = await import('./db');
  
  let deleted = 0;
  let errors = 0;
  
  for (const image of expiredImages) {
    try {
      // Delete from storage first
      await storageDelete(image.imageKey);
      
      // Then delete from database
      await deleteRmaImage(image.id);
      
      deleted++;
    } catch (error) {
      console.error(`[Image Cleanup] Failed to delete image ${image.id}:`, error);
      errors++;
    }
  }
  
  return { deleted, errors };
}

/**
 * Run the cleanup job
 */
export async function runImageCleanup(): Promise<{ success: boolean; deleted: number; errors: number; message: string }> {
  console.log('[Image Cleanup] Starting image cleanup job...');
  
  try {
    const result = await cleanupExpiredImages();
    
    const message = `Deleted ${result.deleted} expired images, ${result.errors} errors`;
    console.log(`[Image Cleanup] ${message}`);
    
    return {
      success: true,
      deleted: result.deleted,
      errors: result.errors,
      message,
    };
  } catch (error: any) {
    console.error('[Image Cleanup] Job failed:', error);
    return {
      success: false,
      deleted: 0,
      errors: 1,
      message: error.message || 'Unknown error',
    };
  }
}

/**
 * Start the image cleanup scheduler
 * Runs daily at 3:00 AM EST
 */
export function startImageCleanupScheduler() {
  if (scheduledTask) {
    console.log('⚠️  Image cleanup scheduler is already running');
    return;
  }
  
  // Schedule for 3:00 AM EST/EDT (America/New_York timezone)
  scheduledTask = cron.schedule(
    '0 3 * * *', // Every day at 3:00 AM
    async () => {
      console.log('🕐 [Image Cleanup Scheduler] Starting scheduled cleanup at 3:00 AM EST...');
      const { sendEmail } = await import('./smtp-email');
      
      try {
        const result = await runImageCleanup();
        
        // Only send email if images were deleted or errors occurred
        if (result.deleted > 0 || result.errors > 0) {
          await sendEmail({
            to: COMPANY_INFO.emails.admin,
            subject: result.errors > 0 
              ? `⚠️ Image Cleanup: ${result.deleted} deleted, ${result.errors} errors`
              : `✅ Image Cleanup: ${result.deleted} images deleted`,
            html: `
              <h2>${result.errors > 0 ? '⚠️' : '✅'} Image Cleanup Report</h2>
              <p>The scheduled image cleanup ran at ${new Date().toLocaleString('en-US', { timeZone: 'America/New_York' })} EST.</p>
              <ul>
                <li><strong>Images Deleted:</strong> ${result.deleted}</li>
                <li><strong>Errors:</strong> ${result.errors}</li>
              </ul>
              ${result.errors > 0 ? '<p style="color: #dc2626;">Some images could not be deleted. Check server logs for details.</p>' : ''}
              <p><small>Images older than the configured retention period are automatically deleted to save storage space.</small></p>
            `,
            emailType: 'admin',
          }).catch(err => console.error('Failed to send cleanup email:', err));
        }
      } catch (error: any) {
        console.error('❌ [Image Cleanup Scheduler] Unexpected error:', error.message);
        
        const { sendEmail } = await import('./smtp-email');
        await sendEmail({
          to: COMPANY_INFO.emails.admin,
          subject: '❌ Image Cleanup Error',
          html: `
            <h2>❌ Image Cleanup Error</h2>
            <p>An unexpected error occurred during the scheduled image cleanup at ${new Date().toLocaleString('en-US', { timeZone: 'America/New_York' })} EST.</p>
            <p><strong>Error:</strong> ${error.message}</p>
            <p style="color: #dc2626; font-weight: bold;">Action Required: Please investigate the server logs.</p>
          `,
          emailType: 'admin',
        }).catch(err => console.error('Failed to send cleanup error email:', err));
      }
    },
    {
      timezone: 'America/New_York', // EST/EDT timezone
    }
  );
  
  console.log('✅ Image cleanup scheduler started - Daily cleanup at 3:00 AM EST');
}

export function stopImageCleanupScheduler() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
    console.log('🛑 Image cleanup scheduler stopped');
  }
}

// NOTE: Scheduler is started explicitly in server/_core/index.ts
// Do not auto-start here to prevent duplicate initialization
