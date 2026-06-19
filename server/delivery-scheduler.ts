/**
 * Delivery Check Scheduler
 * 
 * Runs hourly to check tracking status for shipped orders
 * and send delivery notifications when packages are delivered
 */

import cron, { ScheduledTask } from 'node-cron';
import { checkDeliveries } from './cron/checkDeliveries';

let scheduledTask: ScheduledTask | null = null;

/**
 * Start the hourly delivery check scheduler
 * Runs at the top of every hour
 */
export function startDeliveryScheduler() {
  if (scheduledTask) {
    console.log('⚠️  [Delivery Scheduler] Already running');
    return;
  }

  // Schedule for every hour at :00
  // Cron expression: '0 * * * *' (minute hour day month weekday)
  scheduledTask = cron.schedule(
    '0 * * * *', // Every hour at :00
    async () => {
      console.log('🕐 [Delivery Scheduler] Starting hourly delivery check...');
      
      try {
        const results = await checkDeliveries();
        
        const delivered = results.filter(r => r.status === "delivered").length;
        const inTransit = results.filter(r => r.status === "in_transit").length;
        const errors = results.filter(r => r.status === "error").length;
        
        console.log(`✅ [Delivery Scheduler] Completed: ${delivered} delivered, ${inTransit} in transit, ${errors} errors`);
        
        // Log any delivered orders
        results
          .filter(r => r.status === "delivered")
          .forEach(r => {
            console.log(`  📦 Order ${r.orderNumber}: ${r.message} ${r.emailSent ? '(email sent)' : '(email failed)'}`);
          });
      } catch (error) {
        console.error('❌ [Delivery Scheduler] Error:', error);
      }
    },
    {
      scheduled: true,
      timezone: "America/New_York" // EST/EDT
    }
  );

  console.log('✅ [Delivery Scheduler] Started - runs every hour at :00');
  console.log('📅 Timezone: America/New_York (EST/EDT)');
}

/**
 * Stop the delivery check scheduler
 */
export function stopDeliveryScheduler() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
    console.log('🛑 [Delivery Scheduler] Stopped');
  }
}

/**
 * Check if scheduler is running
 */
export function isDeliverySchedulerRunning(): boolean {
  return scheduledTask !== null;
}

// Auto-start scheduler when module is imported (for production)
if (process.env.NODE_ENV === 'production' || process.env.ENABLE_DELIVERY_SCHEDULER === 'true') {
  startDeliveryScheduler();
}
