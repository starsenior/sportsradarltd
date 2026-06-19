/**
 * Health Check Scheduler
 * 
 * Two types of monitoring:
 * 1. Website Uptime Check (every 5 minutes) - Checks if the site is accessible to visitors
 * 2. API Health Check (every 10 minutes) - Checks critical backend services
 * 
 * Only sends email alerts when there are problems
 */

import cron, { ScheduledTask } from 'node-cron';

let websiteUptimeTask: ScheduledTask | null = null;
let apiHealthTask: ScheduledTask | null = null;

// Track last check results
let lastWebsiteCheck: {
  time: Date;
  status: 'up' | 'down' | 'slow';
  responseTime: number;
  url: string;
} | null = null;

let lastApiCheck: {
  time: Date;
  overallStatus: 'healthy' | 'unhealthy' | 'warning';
  results: Array<{ name: string; status: string; message: string }>;
} | null = null;

// Track consecutive failures to avoid spam
let consecutiveWebsiteFailures = 0;
let consecutiveApiFailures = 0;
const MAX_FAILURES_BEFORE_ALERT = 2; // Alert after 2 consecutive failures

/**
 * Get the website URL to check
 * Uses localhost for internal health checks since we're checking from the server itself
 * This is more reliable and doesn't depend on external DNS/routing
 */
function getWebsiteUrl(): string {
  // For internal health checks, use localhost to check if the server is responding
  // This avoids external network issues and is more reliable
  const port = process.env.PORT || '3000';
  return `http://localhost:${port}`;
}

/**
 * Check website uptime
 * Makes a simple HTTP request to verify the site is accessible
 */
async function checkWebsiteUptime() {
  console.log('[Uptime Monitor] Checking website availability...');
  
  const url = getWebsiteUrl();
  const startTime = Date.now();
  
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000); // 30 second timeout
    
    const response = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'User-Agent': 'SportsRadarLtd-UptimeMonitor/1.0',
      },
    });
    
    clearTimeout(timeout);
    const responseTime = Date.now() - startTime;
    
    // Check if response is successful (2xx status)
    if (response.ok) {
      // Check if response time is too slow (over 10 seconds)
      const isSlow = responseTime > 10000;
      
      lastWebsiteCheck = {
        time: new Date(),
        status: isSlow ? 'slow' : 'up',
        responseTime,
        url,
      };
      
      if (isSlow) {
        consecutiveWebsiteFailures++;
        console.log(`[Uptime Monitor] ⚠️ Website is SLOW: ${responseTime}ms (threshold: 10000ms)`);
        
        if (consecutiveWebsiteFailures >= MAX_FAILURES_BEFORE_ALERT) {
          await sendWebsiteAlert('slow', url, responseTime);
        }
      } else {
        // Reset failure counter on success
        if (consecutiveWebsiteFailures > 0) {
          console.log('[Uptime Monitor] ✅ Website recovered, sending recovery notification');
          await sendWebsiteRecoveryAlert(url, responseTime);
        }
        consecutiveWebsiteFailures = 0;
        console.log(`[Uptime Monitor] ✅ Website is UP: ${responseTime}ms`);
      }
    } else {
      consecutiveWebsiteFailures++;
      lastWebsiteCheck = {
        time: new Date(),
        status: 'down',
        responseTime,
        url,
      };
      
      console.log(`[Uptime Monitor] 🔴 Website returned error: HTTP ${response.status}`);
      
      if (consecutiveWebsiteFailures >= MAX_FAILURES_BEFORE_ALERT) {
        await sendWebsiteAlert('down', url, responseTime, `HTTP ${response.status}`);
      }
    }
  } catch (error: any) {
    consecutiveWebsiteFailures++;
    const responseTime = Date.now() - startTime;
    
    lastWebsiteCheck = {
      time: new Date(),
      status: 'down',
      responseTime,
      url,
    };
    
    const errorMessage = error.name === 'AbortError' 
      ? 'Request timed out (30s)' 
      : error.message || 'Unknown error';
    
    console.log(`[Uptime Monitor] 🔴 Website is DOWN: ${errorMessage}`);
    
    if (consecutiveWebsiteFailures >= MAX_FAILURES_BEFORE_ALERT) {
      await sendWebsiteAlert('down', url, responseTime, errorMessage);
    }
  }
}

/**
 * Check critical APIs (lightweight check)
 */
async function checkCriticalApis() {
  console.log('[API Monitor] Checking critical APIs...');
  
  const results: Array<{
    name: string;
    status: 'healthy' | 'unhealthy' | 'warning';
    responseTime?: number;
    message: string;
  }> = [];
  
  // 1. Check Database
  try {
    const { getDb } = await import('./db');
    const dbStart = Date.now();
    const db = await getDb();
    
    if (db) {
      await db.execute('SELECT 1');
      const dbTime = Date.now() - dbStart;
      results.push({
        name: 'Database',
        status: dbTime > 5000 ? 'warning' : 'healthy',
        responseTime: dbTime,
        message: dbTime > 5000 ? `Slow: ${dbTime}ms` : `OK: ${dbTime}ms`,
      });
    } else {
      results.push({
        name: 'Database',
        status: 'unhealthy',
        message: 'Connection not available',
      });
    }
  } catch (error: any) {
    results.push({
      name: 'Database',
      status: 'unhealthy',
      message: error.message || 'Check failed',
    });
  }
  
  // 2. Check Stripe
  try {
    const { ENV } = await import('./_core/env');
    if (ENV.STRIPE_SECRET_KEY) {
      const stripeStart = Date.now();
      const response = await fetch('https://api.stripe.com/v1/balance', {
        headers: { 'Authorization': `Bearer ${ENV.STRIPE_SECRET_KEY}` },
      });
      const stripeTime = Date.now() - stripeStart;
      
      if (response.ok) {
        results.push({
          name: 'Stripe',
          status: stripeTime > 5000 ? 'warning' : 'healthy',
          responseTime: stripeTime,
          message: stripeTime > 5000 ? `Slow: ${stripeTime}ms` : `OK: ${stripeTime}ms`,
        });
      } else {
        results.push({
          name: 'Stripe',
          status: 'unhealthy',
          message: `HTTP ${response.status}`,
        });
      }
    } else {
      results.push({
        name: 'Stripe',
        status: 'warning',
        message: 'Not configured',
      });
    }
  } catch (error: any) {
    results.push({
      name: 'Stripe',
      status: 'unhealthy',
      message: error.message || 'Check failed',
    });
  }
  
  // 3. Check SMTP
  try {
    const { ENV } = await import('./_core/env');
    if (ENV.SMTP_PASSWORD) {
      const smtpStart = Date.now();
      const nodemailer = await import('nodemailer');
      const transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
        auth: {
          user: 'sportsradarltd@gmail.com',
          pass: ENV.SMTP_PASSWORD,
        },
      });
      await transporter.verify();
      const smtpTime = Date.now() - smtpStart;
      
      results.push({
        name: 'SMTP',
        status: smtpTime > 5000 ? 'warning' : 'healthy',
        responseTime: smtpTime,
        message: smtpTime > 5000 ? `Slow: ${smtpTime}ms` : `OK: ${smtpTime}ms`,
      });
    } else {
      results.push({
        name: 'SMTP',
        status: 'warning',
        message: 'Not configured',
      });
    }
  } catch (error: any) {
    results.push({
      name: 'SMTP',
      status: 'unhealthy',
      message: error.message || 'Check failed',
    });
  }
  
  // Calculate overall status
  const unhealthyCount = results.filter(r => r.status === 'unhealthy').length;
  const warningCount = results.filter(r => r.status === 'warning').length;
  
  let overallStatus: 'healthy' | 'unhealthy' | 'warning' = 'healthy';
  if (unhealthyCount > 0) {
    overallStatus = 'unhealthy';
  } else if (warningCount > 0) {
    overallStatus = 'warning';
  }
  
  lastApiCheck = {
    time: new Date(),
    overallStatus,
    results: results.map(r => ({ name: r.name, status: r.status, message: r.message })),
  };
  
  if (overallStatus === 'unhealthy') {
    consecutiveApiFailures++;
    console.log(`[API Monitor] 🔴 API issues detected: ${unhealthyCount} unhealthy`);
    
    if (consecutiveApiFailures >= MAX_FAILURES_BEFORE_ALERT) {
      await sendApiAlert(results, overallStatus);
    }
  } else if (overallStatus === 'warning') {
    console.log(`[API Monitor] ⚠️ API warnings: ${warningCount} warnings`);
    // Don't increment failure counter for warnings, but still log
  } else {
    if (consecutiveApiFailures > 0) {
      console.log('[API Monitor] ✅ APIs recovered');
      // Could send recovery notification here if desired
    }
    consecutiveApiFailures = 0;
    console.log('[API Monitor] ✅ All critical APIs healthy');
  }
}

/**
 * Send website downtime alert
 */
async function sendWebsiteAlert(
  status: 'down' | 'slow',
  url: string,
  responseTime: number,
  errorMessage?: string
) {
  try {
    const { sendEmail } = await import('./smtp-email');
    const { COMPANY_INFO } = await import('../shared/constants');
    
    const emoji = status === 'down' ? '🔴' : '🟡';
    const statusText = status === 'down' ? 'DOWN' : 'SLOW';
    const subject = `${emoji} URGENT: Website is ${statusText} - ${COMPANY_INFO.name}`;
    
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: ${status === 'down' ? '#dc2626' : '#f59e0b'};">
          ${emoji} Website ${statusText} Alert
        </h2>
        
        <p><strong>Status:</strong> ${statusText}</p>
        <p><strong>URL:</strong> ${url}</p>
        <p><strong>Response Time:</strong> ${responseTime}ms</p>
        ${errorMessage ? `<p><strong>Error:</strong> ${errorMessage}</p>` : ''}
        <p><strong>Time:</strong> ${new Date().toLocaleString('en-US', { timeZone: 'America/New_York' })} EST</p>
        <p><strong>Consecutive Failures:</strong> ${consecutiveWebsiteFailures}</p>
        
        <hr style="margin: 20px 0; border: none; border-top: 1px solid #e5e7eb;">
        
        <h3>Recommended Actions:</h3>
        <ul>
          <li>Check if the server is running</li>
          <li>Verify DNS settings</li>
          <li>Check server logs for errors</li>
          <li>Verify SSL certificate is valid</li>
        </ul>
        
        <p style="color: #6b7280; font-size: 12px;">
          This alert was triggered after ${MAX_FAILURES_BEFORE_ALERT} consecutive failures.<br>
          Website uptime is checked every 5 minutes.
        </p>
      </div>
    `;
    
    await sendEmail({
      to: COMPANY_INFO.email,
      subject,
      html,
    });
    
    console.log('[Uptime Monitor] Alert email sent');
  } catch (error) {
    console.error('[Uptime Monitor] Failed to send alert email:', error);
  }
}

/**
 * Send website recovery notification
 */
async function sendWebsiteRecoveryAlert(url: string, responseTime: number) {
  try {
    const { sendEmail } = await import('./smtp-email');
    const { COMPANY_INFO } = await import('../shared/constants');
    
    const subject = `✅ Website Recovered - ${COMPANY_INFO.name}`;
    
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #16a34a;">✅ Website Recovered</h2>
        
        <p>Good news! The website is back online and responding normally.</p>
        
        <p><strong>URL:</strong> ${url}</p>
        <p><strong>Response Time:</strong> ${responseTime}ms</p>
        <p><strong>Recovery Time:</strong> ${new Date().toLocaleString('en-US', { timeZone: 'America/New_York' })} EST</p>
        
        <p style="color: #6b7280; font-size: 12px;">
          This is an automated recovery notification from ${COMPANY_INFO.name}.
        </p>
      </div>
    `;
    
    await sendEmail({
      to: COMPANY_INFO.email,
      subject,
      html,
    });
    
    console.log('[Uptime Monitor] Recovery email sent');
  } catch (error) {
    console.error('[Uptime Monitor] Failed to send recovery email:', error);
  }
}

/**
 * Send API health alert
 */
async function sendApiAlert(
  results: Array<{ name: string; status: string; message: string }>,
  overallStatus: string
) {
  try {
    const { sendEmail } = await import('./smtp-email');
    const { COMPANY_INFO } = await import('../shared/constants');
    
    const unhealthyServices = results.filter(r => r.status === 'unhealthy');
    
    const subject = `🔴 API Health Alert - ${COMPANY_INFO.name}`;
    
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #dc2626;">🔴 API Health Alert</h2>
        
        <p>Critical API issues detected at ${new Date().toLocaleString('en-US', { timeZone: 'America/New_York' })} EST</p>
        
        <h3>Unhealthy Services:</h3>
        <ul>
          ${unhealthyServices.map(s => `<li><strong>${s.name}</strong>: ${s.message}</li>`).join('')}
        </ul>
        
        <h3>All Services:</h3>
        <table style="width: 100%; border-collapse: collapse;">
          <tr style="background: #f3f4f6;">
            <th style="padding: 8px; text-align: left; border: 1px solid #e5e7eb;">Service</th>
            <th style="padding: 8px; text-align: left; border: 1px solid #e5e7eb;">Status</th>
            <th style="padding: 8px; text-align: left; border: 1px solid #e5e7eb;">Details</th>
          </tr>
          ${results.map(r => `
            <tr>
              <td style="padding: 8px; border: 1px solid #e5e7eb;">${r.name}</td>
              <td style="padding: 8px; border: 1px solid #e5e7eb;">
                ${r.status === 'healthy' ? '🟢' : r.status === 'warning' ? '🟡' : '🔴'} ${r.status}
              </td>
              <td style="padding: 8px; border: 1px solid #e5e7eb;">${r.message}</td>
            </tr>
          `).join('')}
        </table>
        
        <p style="color: #6b7280; font-size: 12px; margin-top: 20px;">
          This alert was triggered after ${MAX_FAILURES_BEFORE_ALERT} consecutive failures.<br>
          API health is checked every 10 minutes.
        </p>
      </div>
    `;
    
    await sendEmail({
      to: COMPANY_INFO.email,
      subject,
      html,
    });
    
    console.log('[API Monitor] Alert email sent');
  } catch (error) {
    console.error('[API Monitor] Failed to send alert email:', error);
  }
}

/**
 * Initialize the health check scheduler
 */
export function initHealthCheckScheduler() {
  if (websiteUptimeTask || apiHealthTask) {
    console.log('[Health Check Scheduler] Already initialized, skipping...');
    return;
  }
  
  console.log('[Health Check Scheduler] Initializing...');
  
  // Website uptime check - every 5 minutes
  websiteUptimeTask = cron.schedule(
    '*/5 * * * *', // Every 5 minutes
    async () => {
      await checkWebsiteUptime();
    },
    { timezone: 'America/New_York' }
  );
  console.log('[Health Check Scheduler] Website uptime check scheduled (every 5 minutes)');
  
  // API health check - every 10 minutes
  apiHealthTask = cron.schedule(
    '*/10 * * * *', // Every 10 minutes
    async () => {
      await checkCriticalApis();
    },
    { timezone: 'America/New_York' }
  );
  console.log('[Health Check Scheduler] API health check scheduled (every 10 minutes)');
  
  // Run initial checks after 30 seconds
  setTimeout(async () => {
    console.log('[Health Check Scheduler] Running initial checks...');
    await checkWebsiteUptime();
    await checkCriticalApis();
  }, 30000);
}

/**
 * Stop the health check scheduler
 */
export function stopHealthCheckScheduler() {
  if (websiteUptimeTask) {
    websiteUptimeTask.stop();
    websiteUptimeTask = null;
  }
  if (apiHealthTask) {
    apiHealthTask.stop();
    apiHealthTask = null;
  }
  console.log('[Health Check Scheduler] Stopped');
}

/**
 * Get the last health check status
 */
export function getHealthCheckStatus() {
  return {
    website: lastWebsiteCheck,
    api: lastApiCheck,
    consecutiveWebsiteFailures,
    consecutiveApiFailures,
  };
}

/**
 * Manually trigger checks
 */
export async function triggerWebsiteCheck() {
  await checkWebsiteUptime();
  return lastWebsiteCheck;
}

export async function triggerApiCheck() {
  await checkCriticalApis();
  return lastApiCheck;
}
