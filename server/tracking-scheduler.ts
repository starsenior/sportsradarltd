/**
 * Tracking Sync Scheduler
 * 
 * Initializes cron job for automated tracking sync from Veeqo
 * Runs every 15 minutes, Monday-Friday, 7:00 AM - 8:00 PM EST
 */

import cron from "node-cron";
import { runTrackingSync, isBusinessHours } from "./tracking-sync-cron";

let isSchedulerRunning = false;

/**
 * Initialize the tracking sync scheduler
 */
export function initializeTrackingScheduler() {
  if (isSchedulerRunning) {
    console.log("⚠️  Tracking scheduler is already running");
    return;
  }

  // Cron expression: every 15 minutes
  // Format: second minute hour day month dayOfWeek
  // */15 * * * * = every 15 minutes
  const cronExpression = "*/15 * * * *";

  console.log("🚀 Initializing tracking sync scheduler...");
  console.log("📅 Schedule: Every 15 minutes, Monday-Friday, 7:00 AM - 8:00 PM EST");

  // Schedule the job
  cron.schedule(cronExpression, async () => {
    // Check if we're in business hours
    if (!isBusinessHours()) {
      // Silently skip outside business hours
      return;
    }

    // Run the sync
    await runTrackingSync();
  }, {
    timezone: "America/New_York" // EST/EDT timezone
  });

  isSchedulerRunning = true;
  console.log("✅ Tracking sync scheduler initialized successfully");
  
  // Log next run time
  const now = new Date();
  const estTime = new Date(now.toLocaleString("en-US", { timeZone: "America/New_York" }));
  const nextRun = new Date(estTime);
  nextRun.setMinutes(Math.ceil(nextRun.getMinutes() / 15) * 15, 0, 0);
  
  console.log(`⏰ Next sync check: ${nextRun.toLocaleString("en-US", { timeZone: "America/New_York" })} EST`);
}

/**
 * Stop the tracking sync scheduler
 */
export function stopTrackingScheduler() {
  if (!isSchedulerRunning) {
    console.log("⚠️  Tracking scheduler is not running");
    return;
  }

  isSchedulerRunning = false;
  console.log("🛑 Tracking sync scheduler stopped");
}

/**
 * Get scheduler status
 */
export function getSchedulerStatus() {
  return {
    running: isSchedulerRunning,
    businessHours: isBusinessHours(),
    schedule: "Every 15 minutes, Monday-Friday, 7:00 AM - 8:00 PM EST",
  };
}
