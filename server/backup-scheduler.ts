import cron, { ScheduledTask } from 'node-cron';
import { performBackup } from './backup';
import { COMPANY_INFO } from '../shared/constants';

/**
 * Schedule daily database backups at 9:00 PM EST
 * Cron expression: '0 21 * * *' (minute hour day month weekday)
 * 
 * Note: The server runs in UTC, so we need to convert 9 PM EST to UTC:
 * - EST (UTC-5): 9 PM EST = 2 AM UTC next day
 * - EDT (UTC-4): 9 PM EDT = 1 AM UTC next day
 * 
 * To handle both EST and EDT automatically, we use 9 PM in America/New_York timezone
 */

let scheduledTask: ScheduledTask | null = null;

export function startBackupScheduler() {
  if (scheduledTask) {
    console.log('⚠️  Backup scheduler is already running');
    return;
  }

  // Schedule for 9:00 PM EST/EDT (America/New_York timezone)
  // Cron will automatically handle DST transitions
  scheduledTask = cron.schedule(
    '0 21 * * *', // Every day at 9:00 PM
    async () => {
      console.log('🕐 [Backup Scheduler] Starting scheduled backup at 9:00 PM EST...');
      const { sendEmail } = await import('./smtp-email');
      
      try {
        const result = await performBackup();
        if (result.success) {
          console.log('✅ [Backup Scheduler] Scheduled backup completed successfully');
          
          // Send success notification
          await sendEmail({
            to: COMPANY_INFO.emails.admin,
            subject: '✅ Database Backup Successful',
            html: `
              <h2>✅ Database Backup Completed</h2>
              <p>The scheduled database backup completed successfully at ${new Date().toLocaleString('en-US', { timeZone: 'America/New_York' })} EST.</p>
              <p><strong>Backup File:</strong> ${result.filename || 'N/A'}</p>
              <p><strong>Size:</strong> ${(result as any).filesize || 'N/A'}</p>
              <p>Your database has been safely backed up.</p>
            `,
          }).catch(err => console.error('Failed to send backup success email:', err));
        } else {
          console.error('❌ [Backup Scheduler] Scheduled backup failed:', result.error);
          
          // Send failure notification
          await sendEmail({
            to: COMPANY_INFO.emails.admin,
            subject: '❌ Database Backup Failed',
            html: `
              <h2>❌ Database Backup Failed</h2>
              <p>The scheduled database backup failed at ${new Date().toLocaleString('en-US', { timeZone: 'America/New_York' })} EST.</p>
              <p><strong>Error:</strong> ${result.error}</p>
              <p style="color: #dc2626; font-weight: bold;">Action Required: Please check the server logs and database connection.</p>
            `,
          }).catch(err => console.error('Failed to send backup failure email:', err));
        }
      } catch (error: any) {
        console.error('❌ [Backup Scheduler] Unexpected error during scheduled backup:', error.message);
        
        // Send error notification
        const { sendEmail } = await import('./smtp-email');
        await sendEmail({
          to: COMPANY_INFO.emails.admin,
          subject: '❌ Database Backup Error',
          html: `
            <h2>❌ Database Backup Error</h2>
            <p>An unexpected error occurred during the scheduled database backup at ${new Date().toLocaleString('en-US', { timeZone: 'America/New_York' })} EST.</p>
            <p><strong>Error:</strong> ${error.message}</p>
            <p><strong>Stack:</strong></p>
            <pre style="background: #f3f4f6; padding: 10px; border-radius: 5px; overflow-x: auto;">${error.stack || 'N/A'}</pre>
            <p style="color: #dc2626; font-weight: bold;">Action Required: Please investigate the server immediately.</p>
          `,
        }).catch(err => console.error('Failed to send backup error email:', err));
      }
    },
    {
      timezone: 'America/New_York', // EST/EDT timezone
    }
  );

  console.log('✅ Backup scheduler started - Daily backups at 9:00 PM EST');
}

export function stopBackupScheduler() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
    console.log('🛑 Backup scheduler stopped');
  }
}

// NOTE: Scheduler is started explicitly in server/_core/index.ts
// Do not auto-start here to prevent duplicate initialization
