/**
 * Cron Job for Tracking Sync
 * 
 * Runs every 15 minutes, Monday-Friday, 7:00 AM - 8:00 PM EST
 * Syncs tracking information from Veeqo to website
 */

import { syncTrackingFromVeeqo } from "./tracking-sync-service";

/**
 * Main cron job function
 * This will be called by the scheduler every 15 minutes during business hours
 */
export async function runTrackingSync() {
  const now = new Date();
  const estTime = new Date(now.toLocaleString("en-US", { timeZone: "America/New_York" }));
  
  console.log(`\n🕐 [${estTime.toISOString()}] Running scheduled tracking sync...`);
  
  try {
    // Sync orders updated in the last 60 minutes
    // (We check 60 min to catch any orders that might have been missed)
    const updatedCount = await syncTrackingFromVeeqo(60);
    
    if (updatedCount > 0) {
      console.log(`✅ [${estTime.toISOString()}] Tracking sync completed: ${updatedCount} orders updated`);
    } else {
      console.log(`✅ [${estTime.toISOString()}] Tracking sync completed: No updates needed`);
    }
  } catch (error) {
    console.error(`❌ [${estTime.toISOString()}] Tracking sync failed:`, error);
  }
}

/**
 * Check if current time is within business hours (7 AM - 8 PM EST, Mon-Fri)
 */
export function isBusinessHours(): boolean {
  const now = new Date();
  const estTime = new Date(now.toLocaleString("en-US", { timeZone: "America/New_York" }));
  
  const day = estTime.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  const hour = estTime.getHours(); // 0-23
  
  // Check if Monday-Friday (1-5)
  const isWeekday = day >= 1 && day <= 5;
  
  // Check if 7 AM - 8 PM (7-19, since 8 PM = 20:00 and we want to stop before that)
  const isDuringHours = hour >= 7 && hour < 20;
  
  return isWeekday && isDuringHours;
}
