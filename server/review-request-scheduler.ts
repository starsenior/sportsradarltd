/**
 * Review Request Scheduler
 * 
 * Runs daily at 9:00 AM EST to check for orders delivered 14 days ago
 * and send review request emails with discount codes
 */

import cron, { ScheduledTask } from 'node-cron';
import { checkReviewRequests } from './cron/checkReviewRequests';

let scheduledTask: ScheduledTask | null = null;

/**
 * Start the daily review request scheduler
 * Runs at 9:00 AM EST every day
 */
export function startReviewRequestScheduler() {
  if (scheduledTask) {
    console.log('⚠️  [Review Request Scheduler] Already running');
    return;
  }

  // Schedule for 9:00 AM EST every day
  // Cron expression: '0 9 * * *' (minute hour day month weekday)
  scheduledTask = cron.schedule(
    '0 9 * * *', // Every day at 9:00 AM
    async () => {
      console.log('🕐 [Review Request Scheduler] Starting daily review request check at 9:00 AM EST...');
      
      try {
        const results = await checkReviewRequests();
        
        const sent = results.filter(r => r.status === "sent").length;
        const skipped = results.filter(r => r.status === "skipped").length;
        const errors = results.filter(r => r.status === "error").length;
        
        console.log(`✅ [Review Request Scheduler] Completed: ${sent} sent, ${skipped} skipped, ${errors} errors`);
        
        // Log sent requests
        results
          .filter(r => r.status === "sent")
          .forEach(r => {
            console.log(`  📧 Review request sent to ${r.customerEmail} for order ${r.orderNumber}`);
          });
      } catch (error) {
        console.error('❌ [Review Request Scheduler] Error:', error);
      }
    },
    {
      scheduled: true,
      timezone: "America/New_York" // EST/EDT
    }
  );

  console.log('✅ [Review Request Scheduler] Started - runs daily at 9:00 AM EST');
  console.log('📅 Timezone: America/New_York (EST/EDT)');
}

/**
 * Stop the review request scheduler
 */
export function stopReviewRequestScheduler() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
    console.log('🛑 [Review Request Scheduler] Stopped');
  }
}

/**
 * Check if scheduler is running
 */
export function isReviewRequestSchedulerRunning(): boolean {
  return scheduledTask !== null;
}

// Auto-start scheduler when module is imported (for production)
if (process.env.NODE_ENV === 'production' || process.env.ENABLE_REVIEW_REQUEST_SCHEDULER === 'true') {
  startReviewRequestScheduler();
}
