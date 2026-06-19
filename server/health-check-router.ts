/**
 * Health Check Router
 * Provides endpoints for scheduled health checks with email notifications
 */

import { router, publicProcedure, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import { ENV } from "./_core/env";
import { sendEmail } from './smtp-email';
import { COMPANY_INFO } from '../shared/constants';
import { storeHealthCheckResult } from './health-dashboard-router';

// Admin-only procedure
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'admin') {
    throw new Error('Unauthorized: Admin access required');
  }
  return next({ ctx });
});

interface HealthCheckResult {
  name: string;
  status: 'healthy' | 'unhealthy' | 'warning';
  message: string;
  responseTime?: number;
  details?: Record<string, any>;
}

interface HealthCheckReport {
  timestamp: string;
  overallStatus: 'healthy' | 'unhealthy' | 'warning';
  results: HealthCheckResult[];
  summary: {
    total: number;
    healthy: number;
    unhealthy: number;
    warning: number;
  };
}

/**
 * Run all health checks
 */
async function runAllHealthChecks(): Promise<HealthCheckReport> {
  const results: HealthCheckResult[] = [];
  
  // Run all checks in parallel
  const checks = await Promise.allSettled([
    checkDatabase(),
    checkUPS(),
    checkUSPS(),
    checkFedEx(),
    checkDHL(),
    checkSquare(),
    checkStripe(),
    checkSMTP(),
    checkVeeqo(),
    checkS3Storage(),
  ]);
  
  // Collect results
  for (const check of checks) {
    if (check.status === 'fulfilled') {
      results.push(check.value);
    } else {
      results.push({
        name: 'Unknown',
        status: 'unhealthy',
        message: check.reason?.message || 'Check failed',
      });
    }
  }
  
  // Calculate summary
  const summary = {
    total: results.length,
    healthy: results.filter(r => r.status === 'healthy').length,
    unhealthy: results.filter(r => r.status === 'unhealthy').length,
    warning: results.filter(r => r.status === 'warning').length,
  };
  
  // Determine overall status
  let overallStatus: 'healthy' | 'unhealthy' | 'warning' = 'healthy';
  if (summary.unhealthy > 0) {
    overallStatus = 'unhealthy';
  } else if (summary.warning > 0) {
    overallStatus = 'warning';
  }
  
  const report = {
    timestamp: new Date().toISOString(),
    overallStatus,
    results,
    summary,
  };

  // Store the health check result in the database for history tracking
  try {
    await storeHealthCheckResult(report);
  } catch (error) {
    console.error('Failed to store health check result:', error);
  }

  return report;
}

/**
 * Send health check report email
 */
async function sendHealthCheckEmail(report: HealthCheckReport): Promise<boolean> {
  const statusEmoji = {
    healthy: '✅',
    unhealthy: '🚨',
    warning: '⚠️',
  };
  
  const statusColors = {
    healthy: '#22c55e',
    unhealthy: '#ef4444',
    warning: '#f59e0b',
  };
  
  const timestamp = new Date(report.timestamp).toLocaleString('en-US', { 
    timeZone: 'America/New_York',
    dateStyle: 'full',
    timeStyle: 'long',
  });
  
  const resultsHTML = report.results.map(r => `
    <tr>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
        ${statusEmoji[r.status]} ${r.name}
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
        <span style="color: ${statusColors[r.status]}; font-weight: 600;">
          ${r.status.toUpperCase()}
        </span>
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
        ${r.message}
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
        ${r.responseTime ? `${r.responseTime}ms` : '-'}
      </td>
    </tr>
  `).join('');
  
  const subject = report.overallStatus === 'healthy'
    ? `✅ Daily Health Check - All Systems Operational`
    : report.overallStatus === 'warning'
    ? `⚠️ Daily Health Check - Warnings Detected (${report.summary.warning})`
    : `🚨 ALERT: Daily Health Check - ${report.summary.unhealthy} Service(s) Down`;
  
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 800px; margin: 0 auto;">
      <div style="background: ${statusColors[report.overallStatus]}; color: white; padding: 20px; border-radius: 8px 8px 0 0;">
        <h1 style="margin: 0; font-size: 24px;">
          ${statusEmoji[report.overallStatus]} Sports Radar Ltd - Health Check Report
        </h1>
        <p style="margin: 10px 0 0 0; opacity: 0.9;">${timestamp}</p>
      </div>
      
      <div style="background: #f9fafb; padding: 20px; border: 1px solid #e5e7eb; border-top: none;">
        <div style="display: flex; gap: 20px; flex-wrap: wrap;">
          <div style="background: white; padding: 15px 20px; border-radius: 8px; flex: 1; min-width: 120px; text-align: center;">
            <div style="font-size: 32px; font-weight: bold; color: #22c55e;">${report.summary.healthy}</div>
            <div style="color: #6b7280; font-size: 14px;">Healthy</div>
          </div>
          <div style="background: white; padding: 15px 20px; border-radius: 8px; flex: 1; min-width: 120px; text-align: center;">
            <div style="font-size: 32px; font-weight: bold; color: #f59e0b;">${report.summary.warning}</div>
            <div style="color: #6b7280; font-size: 14px;">Warnings</div>
          </div>
          <div style="background: white; padding: 15px 20px; border-radius: 8px; flex: 1; min-width: 120px; text-align: center;">
            <div style="font-size: 32px; font-weight: bold; color: #ef4444;">${report.summary.unhealthy}</div>
            <div style="color: #6b7280; font-size: 14px;">Unhealthy</div>
          </div>
        </div>
      </div>
      
      <div style="background: white; padding: 20px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
        <h2 style="margin-top: 0; color: #1f2937;">Service Status Details</h2>
        <table style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr style="background: #f3f4f6;">
              <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e5e7eb;">Service</th>
              <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e5e7eb;">Status</th>
              <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e5e7eb;">Message</th>
              <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e5e7eb;">Response Time</th>
            </tr>
          </thead>
          <tbody>
            ${resultsHTML}
          </tbody>
        </table>
        
        ${report.overallStatus !== 'healthy' ? `
          <div style="margin-top: 20px; padding: 15px; background: #fef3c7; border-left: 4px solid #f59e0b; border-radius: 4px;">
            <strong>⚠️ Action Required:</strong> Please investigate the unhealthy or warning services immediately.
          </div>
        ` : ''}
        
        <p style="margin-top: 20px; color: #6b7280; font-size: 14px;">
          This is an automated health check report from ${COMPANY_INFO.name}.<br>
          Website: <a href="${COMPANY_INFO.website}">${COMPANY_INFO.website}</a>
        </p>
      </div>
    </div>
  `;
  
  try {
    return await sendEmail({
      to: COMPANY_INFO.emails.admin,
      subject,
      html,
      emailType: 'admin',
    });
  } catch (error: any) {
    console.error('Failed to send health check email:', error.message);
    return false;
  }
}

// Individual health check functions

async function checkDatabase(): Promise<HealthCheckResult> {
  const startTime = Date.now();
  try {
    const { getDb } = await import('./db');
    const { sql } = await import('drizzle-orm');
    
    const db = await getDb();
    if (!db) {
      return {
        name: 'Database',
        status: 'unhealthy',
        message: 'Database connection not available',
        responseTime: Date.now() - startTime,
      };
    }

    await db.execute(sql`SELECT 1 as test`);
    return {
      name: 'Database',
      status: 'healthy',
      message: 'Connection successful',
      responseTime: Date.now() - startTime,
    };
  } catch (error: any) {
    return {
      name: 'Database',
      status: 'unhealthy',
      message: error.message || 'Connection failed',
      responseTime: Date.now() - startTime,
    };
  }
}

async function checkUPS(): Promise<HealthCheckResult> {
  const startTime = Date.now();
  try {
    if (!ENV.upsClientId || !ENV.upsClientSecret) {
      return {
        name: 'UPS Shipping',
        status: 'warning',
        message: 'API credentials not configured',
      };
    }

    const credentials = Buffer.from(`${ENV.upsClientId}:${ENV.upsClientSecret}`).toString('base64');
    const response = await fetch('https://onlinetools.ups.com/security/v1/oauth/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${credentials}`,
      },
      body: 'grant_type=client_credentials',
    });

    const responseTime = Date.now() - startTime;

    if (response.ok) {
      return {
        name: 'UPS Shipping',
        status: 'healthy',
        message: 'API connection successful',
        responseTime,
      };
    } else {
      return {
        name: 'UPS Shipping',
        status: 'unhealthy',
        message: `API returned ${response.status}`,
        responseTime,
      };
    }
  } catch (error: any) {
    return {
      name: 'UPS Shipping',
      status: 'unhealthy',
      message: error.message || 'Connection failed',
      responseTime: Date.now() - startTime,
    };
  }
}

async function checkUSPS(): Promise<HealthCheckResult> {
  const startTime = Date.now();
  try {
    if (!ENV.uspsConsumerKey || !ENV.uspsConsumerSecret) {
      return {
        name: 'USPS Shipping',
        status: 'warning',
        message: 'API credentials not configured',
      };
    }

    const response = await fetch('https://apis.usps.com/oauth2/v3/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: ENV.uspsConsumerKey,
        client_secret: ENV.uspsConsumerSecret,
        grant_type: 'client_credentials',
      }),
    });

    const responseTime = Date.now() - startTime;

    if (response.ok) {
      return {
        name: 'USPS Shipping',
        status: 'healthy',
        message: 'API connection successful',
        responseTime,
      };
    } else {
      return {
        name: 'USPS Shipping',
        status: 'unhealthy',
        message: `API returned ${response.status}`,
        responseTime,
      };
    }
  } catch (error: any) {
    return {
      name: 'USPS Shipping',
      status: 'unhealthy',
      message: error.message || 'Connection failed',
      responseTime: Date.now() - startTime,
    };
  }
}

async function checkFedEx(): Promise<HealthCheckResult> {
  const startTime = Date.now();
  try {
    if (!ENV.fedexApiKey || !ENV.fedexSecretKey) {
      return {
        name: 'FedEx Shipping',
        status: 'warning',
        message: 'API credentials not configured',
      };
    }

    const apiUrl = ENV.fedexApiUrl || 'https://apis-sandbox.fedex.com';
    const response = await fetch(`${apiUrl}/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: ENV.fedexApiKey,
        client_secret: ENV.fedexSecretKey,
      }),
    });

    const responseTime = Date.now() - startTime;

    if (response.ok) {
      return {
        name: 'FedEx Shipping',
        status: 'healthy',
        message: 'API connection successful',
        responseTime,
      };
    } else {
      return {
        name: 'FedEx Shipping',
        status: 'unhealthy',
        message: `API returned ${response.status}`,
        responseTime,
      };
    }
  } catch (error: any) {
    return {
      name: 'FedEx Shipping',
      status: 'unhealthy',
      message: error.message || 'Connection failed',
      responseTime: Date.now() - startTime,
    };
  }
}

async function checkDHL(): Promise<HealthCheckResult> {
  const startTime = Date.now();
  try {
    const dhlApiKey = process.env.DHL_API_KEY;
    
    if (!dhlApiKey) {
      return {
        name: 'DHL Shipping',
        status: 'warning',
        message: 'API key not configured',
      };
    }

    const response = await fetch(
      'https://api-eu.dhl.com/track/shipments?trackingNumber=1234567890',
      {
        method: 'GET',
        headers: {
          'DHL-API-Key': dhlApiKey,
          'Accept': 'application/json',
        },
      }
    );

    const responseTime = Date.now() - startTime;

    if (response.status === 401) {
      return {
        name: 'DHL Shipping',
        status: 'unhealthy',
        message: 'API key invalid or not activated',
        responseTime,
      };
    } else if (response.status === 404 || response.ok) {
      return {
        name: 'DHL Shipping',
        status: 'healthy',
        message: 'API connection successful',
        responseTime,
      };
    } else {
      return {
        name: 'DHL Shipping',
        status: 'unhealthy',
        message: `API returned ${response.status}`,
        responseTime,
      };
    }
  } catch (error: any) {
    return {
      name: 'DHL Shipping',
      status: 'unhealthy',
      message: error.message || 'Connection failed',
      responseTime: Date.now() - startTime,
    };
  }
}

async function checkSquare(): Promise<HealthCheckResult> {
  const startTime = Date.now();
  try {
    const accessToken = process.env.SQUARE_ACCESS_TOKEN;
    
    if (!accessToken) {
      return {
        name: 'Square Payments',
        status: 'warning',
        message: 'Access token not configured',
      };
    }

    const response = await fetch('https://connect.squareup.com/v2/merchants/me', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    const responseTime = Date.now() - startTime;

    if (response.ok) {
      return {
        name: 'Square Payments',
        status: 'healthy',
        message: 'API connection successful',
        responseTime,
      };
    } else {
      return {
        name: 'Square Payments',
        status: 'unhealthy',
        message: `API returned ${response.status}`,
        responseTime,
      };
    }
  } catch (error: any) {
    return {
      name: 'Square Payments',
      status: 'unhealthy',
      message: error.message || 'Connection failed',
      responseTime: Date.now() - startTime,
    };
  }
}

async function checkStripe(): Promise<HealthCheckResult> {
  const startTime = Date.now();
  try {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    
    if (!secretKey) {
      return {
        name: 'Stripe Payments',
        status: 'warning',
        message: 'Secret key not configured',
      };
    }

    const response = await fetch('https://api.stripe.com/v1/account', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${secretKey}`,
      },
    });

    const responseTime = Date.now() - startTime;

    if (response.ok) {
      return {
        name: 'Stripe Payments',
        status: 'healthy',
        message: 'API connection successful',
        responseTime,
      };
    } else {
      return {
        name: 'Stripe Payments',
        status: 'unhealthy',
        message: `API returned ${response.status}`,
        responseTime,
      };
    }
  } catch (error: any) {
    return {
      name: 'Stripe Payments',
      status: 'unhealthy',
      message: error.message || 'Connection failed',
      responseTime: Date.now() - startTime,
    };
  }
}

async function checkSMTP(): Promise<HealthCheckResult> {
  const startTime = Date.now();
  try {
    const { testSMTPConnection } = await import('./smtp-email');
    const isConnected = await testSMTPConnection();
    const responseTime = Date.now() - startTime;

    if (isConnected) {
      return {
        name: 'SMTP Email',
        status: 'healthy',
        message: 'SMTP connection verified',
        responseTime,
      };
    } else {
      return {
        name: 'SMTP Email',
        status: 'unhealthy',
        message: 'SMTP connection failed',
        responseTime,
      };
    }
  } catch (error: any) {
    return {
      name: 'SMTP Email',
      status: 'unhealthy',
      message: error.message || 'Connection failed',
      responseTime: Date.now() - startTime,
    };
  }
}

async function checkVeeqo(): Promise<HealthCheckResult> {
  const startTime = Date.now();
  try {
    const apiKey = process.env.VEEQO_API_KEY;
    
    if (!apiKey) {
      return {
        name: 'Veeqo Inventory',
        status: 'warning',
        message: 'API key not configured',
      };
    }

    const response = await fetch('https://api.veeqo.com/current_user', {
      method: 'GET',
      headers: {
        'x-api-key': apiKey,
        'Content-Type': 'application/json',
      },
    });

    const responseTime = Date.now() - startTime;

    if (response.ok) {
      return {
        name: 'Veeqo Inventory',
        status: 'healthy',
        message: 'API connection successful',
        responseTime,
      };
    } else {
      return {
        name: 'Veeqo Inventory',
        status: 'unhealthy',
        message: `API returned ${response.status}`,
        responseTime,
      };
    }
  } catch (error: any) {
    return {
      name: 'Veeqo Inventory',
      status: 'unhealthy',
      message: error.message || 'Connection failed',
      responseTime: Date.now() - startTime,
    };
  }
}

async function checkS3Storage(): Promise<HealthCheckResult> {
  const startTime = Date.now();
  try {
    const { storageGet } = await import('./storage');
    
    // Try to get a presigned URL for a test path (doesn't need to exist)
    const result = await storageGet('health-check-test', 60);
    const responseTime = Date.now() - startTime;

    if (result && result.url) {
      return {
        name: 'S3 Storage',
        status: 'healthy',
        message: 'Storage connection successful',
        responseTime,
      };
    } else {
      return {
        name: 'S3 Storage',
        status: 'unhealthy',
        message: 'Failed to generate presigned URL',
        responseTime,
      };
    }
  } catch (error: any) {
    return {
      name: 'S3 Storage',
      status: 'unhealthy',
      message: error.message || 'Connection failed',
      responseTime: Date.now() - startTime,
    };
  }
}

// Default response time threshold for slow service warning (in milliseconds)
const DEFAULT_SLOW_RESPONSE_THRESHOLD = 5000; // 5 seconds

// Get configurable threshold from database
async function getSlowResponseThreshold(): Promise<number> {
  try {
    const { getDb } = await import('./db');
    const { eq } = await import('drizzle-orm');
    const { siteSettings } = await import('../drizzle/schema');
    
    const db = await getDb();
    if (!db) return DEFAULT_SLOW_RESPONSE_THRESHOLD;
    
    const results = await db.select()
      .from(siteSettings)
      .where(eq(siteSettings.settingKey, 'health_check_slow_threshold_ms'))
      .limit(1);
    
    const setting = results[0];
    if (setting?.settingValue) {
      const value = parseInt(setting.settingValue, 10);
      if (!isNaN(value) && value > 0) {
        return value;
      }
    }
    return DEFAULT_SLOW_RESPONSE_THRESHOLD;
  } catch (error) {
    console.error('Failed to get slow response threshold:', error);
    return DEFAULT_SLOW_RESPONSE_THRESHOLD;
  }
}

/**
 * Check if any service has slow response time
 */
function hasSlowResponses(report: HealthCheckReport, threshold: number): boolean {
  return report.results.some(r => r.responseTime && r.responseTime > threshold);
}

/**
 * Check if email should be sent based on report status
 * Only sends email if there's a problem (unhealthy/warning) or slow responses
 */
function shouldSendEmail(report: HealthCheckReport, threshold: number): boolean {
  // Send if any service is unhealthy or has warnings
  if (report.overallStatus !== 'healthy') {
    return true;
  }
  
  // Send if any service has slow response time
  if (hasSlowResponses(report, threshold)) {
    return true;
  }
  
  return false;
}

/**
 * Send health check report email (updated to include slow response info)
 */
async function sendHealthCheckEmailWithSlowWarning(report: HealthCheckReport, threshold: number): Promise<boolean> {
  const slowServices = report.results.filter(r => r.responseTime && r.responseTime > threshold);
  const hasSlowServices = slowServices.length > 0;
  
  const statusEmoji = {
    healthy: hasSlowServices ? '🐢' : '✅',
    unhealthy: '🚨',
    warning: '⚠️',
  };
  
  const statusColors = {
    healthy: hasSlowServices ? '#f59e0b' : '#22c55e', // Orange if slow, green if healthy
    unhealthy: '#ef4444',
    warning: '#f59e0b',
  };
  
  const timestamp = new Date(report.timestamp).toLocaleString('en-US', { 
    timeZone: 'America/New_York',
    dateStyle: 'full',
    timeStyle: 'long',
  });
  
  const resultsHTML = report.results.map(r => {
    const isSlow = r.responseTime && r.responseTime > threshold;
    const rowStyle = isSlow ? 'background: #fef3c7;' : '';
    return `
    <tr style="${rowStyle}">
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
        ${statusEmoji[r.status]} ${r.name}
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
        <span style="color: ${statusColors[r.status]}; font-weight: 600;">
          ${r.status.toUpperCase()}
        </span>
        ${isSlow ? '<span style="color: #f59e0b; font-weight: 600;"> (SLOW)</span>' : ''}
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
        ${r.message}
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
        ${r.responseTime ? `<span style="${isSlow ? 'color: #f59e0b; font-weight: bold;' : ''}">${r.responseTime}ms</span>` : '-'}
      </td>
    </tr>
  `;
  }).join('');
  
  // Determine subject based on status and slow responses
  let subject: string;
  if (report.overallStatus === 'unhealthy') {
    subject = `🚨 ALERT: Health Check - ${report.summary.unhealthy} Service(s) Down`;
  } else if (report.overallStatus === 'warning') {
    subject = `⚠️ Health Check - Warnings Detected (${report.summary.warning})`;
  } else if (hasSlowServices) {
    subject = `🐢 Health Check - ${slowServices.length} Service(s) Responding Slowly`;
  } else {
    subject = `✅ Health Check - All Systems Operational`;
  }
  
  const headerColor = report.overallStatus !== 'healthy' 
    ? statusColors[report.overallStatus] 
    : (hasSlowServices ? '#f59e0b' : '#22c55e');
  
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 800px; margin: 0 auto;">
      <div style="background: ${headerColor}; color: white; padding: 20px; border-radius: 8px 8px 0 0;">
        <h1 style="margin: 0; font-size: 24px;">
          ${report.overallStatus !== 'healthy' ? statusEmoji[report.overallStatus] : (hasSlowServices ? '🐢' : '✅')} Sports Radar Ltd - Health Check Report
        </h1>
        <p style="margin: 10px 0 0 0; opacity: 0.9;">${timestamp}</p>
      </div>
      
      <div style="background: #f9fafb; padding: 20px; border: 1px solid #e5e7eb; border-top: none;">
        <div style="display: flex; gap: 20px; flex-wrap: wrap;">
          <div style="background: white; padding: 15px 20px; border-radius: 8px; flex: 1; min-width: 100px; text-align: center;">
            <div style="font-size: 32px; font-weight: bold; color: #22c55e;">${report.summary.healthy}</div>
            <div style="color: #6b7280; font-size: 14px;">Healthy</div>
          </div>
          <div style="background: white; padding: 15px 20px; border-radius: 8px; flex: 1; min-width: 100px; text-align: center;">
            <div style="font-size: 32px; font-weight: bold; color: #f59e0b;">${report.summary.warning}</div>
            <div style="color: #6b7280; font-size: 14px;">Warnings</div>
          </div>
          <div style="background: white; padding: 15px 20px; border-radius: 8px; flex: 1; min-width: 100px; text-align: center;">
            <div style="font-size: 32px; font-weight: bold; color: #ef4444;">${report.summary.unhealthy}</div>
            <div style="color: #6b7280; font-size: 14px;">Unhealthy</div>
          </div>
          ${hasSlowServices ? `
          <div style="background: white; padding: 15px 20px; border-radius: 8px; flex: 1; min-width: 100px; text-align: center;">
            <div style="font-size: 32px; font-weight: bold; color: #f59e0b;">${slowServices.length}</div>
            <div style="color: #6b7280; font-size: 14px;">Slow</div>
          </div>
          ` : ''}
        </div>
      </div>
      
      <div style="background: white; padding: 20px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
        <h2 style="margin-top: 0; color: #1f2937;">Service Status Details</h2>
        <p style="color: #6b7280; font-size: 14px; margin-bottom: 15px;">Slow response threshold: ${threshold}ms</p>
        <table style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr style="background: #f3f4f6;">
              <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e5e7eb;">Service</th>
              <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e5e7eb;">Status</th>
              <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e5e7eb;">Message</th>
              <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e5e7eb;">Response Time</th>
            </tr>
          </thead>
          <tbody>
            ${resultsHTML}
          </tbody>
        </table>
        
        ${report.overallStatus !== 'healthy' || hasSlowServices ? `
          <div style="margin-top: 20px; padding: 15px; background: #fef3c7; border-left: 4px solid #f59e0b; border-radius: 4px;">
            <strong>⚠️ Action Required:</strong> 
            ${report.overallStatus !== 'healthy' ? 'Please investigate the unhealthy or warning services immediately.' : ''}
            ${hasSlowServices ? `The following services are responding slowly: ${slowServices.map(s => s.name).join(', ')}.` : ''}
          </div>
        ` : ''}
        
        <p style="margin-top: 20px; color: #6b7280; font-size: 14px;">
          This is an automated health check report from ${COMPANY_INFO.name}.<br>
          <em>Note: Emails are only sent when there are problems or slow responses.</em><br>
          Website: <a href="${COMPANY_INFO.website}">${COMPANY_INFO.website}</a>
        </p>
      </div>
    </div>
  `;
  
  try {
    return await sendEmail({
      to: COMPANY_INFO.emails.admin,
      subject,
      html,
      emailType: 'admin',
    });
  } catch (error: any) {
    console.error('Failed to send health check email:', error.message);
    return false;
  }
}

export const healthCheckRouter = router({
  /**
   * Public endpoint for scheduled health checks
   * This can be called by external schedulers without authentication
   * Uses a simple secret key for basic protection
   * 
   * IMPORTANT: Only sends email if there's a problem (unhealthy/warning) or slow responses
   */
  scheduled: publicProcedure
    .input(z.object({ 
      secret: z.string().optional(),
      sendEmail: z.boolean().default(true),
      forceEmail: z.boolean().default(false), // Force send email even if healthy
    }))
    .mutation(async ({ input }) => {
      // Optional: validate a secret key for scheduled calls
      const expectedSecret = process.env.HEALTH_CHECK_SECRET;
      if (expectedSecret && input.secret !== expectedSecret) {
        throw new Error('Invalid health check secret');
      }
      
      // Get configurable threshold
      const threshold = await getSlowResponseThreshold();
      
      // Run all health checks
      const report = await runAllHealthChecks();
      
      // Determine if email should be sent
      // Only send if there's a problem OR slow responses OR force flag is set
      let emailSent = false;
      let emailSkipped = false;
      const shouldSend = shouldSendEmail(report, threshold);
      
      if (input.sendEmail) {
        if (shouldSend || input.forceEmail) {
          emailSent = await sendHealthCheckEmailWithSlowWarning(report, threshold);
        } else {
          emailSkipped = true;
          console.log(`[Health Check] All systems healthy with good response times - email skipped`);
        }
      }
      
      return {
        ...report,
        emailSent,
        emailSkipped,
        slowResponseThreshold: threshold,
        hasSlowResponses: hasSlowResponses(report, threshold),
      };
    }),

  /**
   * Admin endpoint to manually trigger health check
   * When sendEmail is true, it will force send regardless of status (admin requested)
   */
  runNow: adminProcedure
    .input(z.object({ 
      sendEmail: z.boolean().default(false),
      onlyOnProblems: z.boolean().default(false), // If true, only send email if problems detected
    }))
    .mutation(async ({ input }) => {
      // Get configurable threshold
      const threshold = await getSlowResponseThreshold();
      
      const report = await runAllHealthChecks();
      
      let emailSent = false;
      let emailSkipped = false;
      
      if (input.sendEmail) {
        // If onlyOnProblems is true, check if we should send
        if (input.onlyOnProblems) {
          if (shouldSendEmail(report, threshold)) {
            emailSent = await sendHealthCheckEmailWithSlowWarning(report, threshold);
          } else {
            emailSkipped = true;
          }
        } else {
          // Admin requested email, always send
          emailSent = await sendHealthCheckEmailWithSlowWarning(report, threshold);
        }
      }
      
      return {
        ...report,
        emailSent,
        emailSkipped,
        slowResponseThreshold: threshold,
        hasSlowResponses: hasSlowResponses(report, threshold),
      };
    }),

  /**
   * Get the last health check report (from memory - for demo purposes)
   * In production, you'd store this in the database
   */
  getStatus: adminProcedure.query(async () => {
    // Get configurable threshold
    const threshold = await getSlowResponseThreshold();
    
    // Run a quick health check
    const report = await runAllHealthChecks();
    return {
      ...report,
      slowResponseThreshold: threshold,
      hasSlowResponses: hasSlowResponses(report, threshold),
    };
  }),

  /**
   * Get the current slow response threshold setting
   */
  getThreshold: adminProcedure.query(async () => {
    const threshold = await getSlowResponseThreshold();
    return {
      threshold,
      defaultThreshold: DEFAULT_SLOW_RESPONSE_THRESHOLD,
    };
  }),

  /**
   * Update the slow response threshold setting
   */
  setThreshold: adminProcedure
    .input(z.object({
      threshold: z.number().min(100).max(60000), // 100ms to 60 seconds
    }))
    .mutation(async ({ input }) => {
      const { getDb } = await import('./db');
      const { eq } = await import('drizzle-orm');
      const { siteSettings } = await import('../drizzle/schema');
      
      const db = await getDb();
      if (!db) {
        throw new Error('Database connection not available');
      }
      
      // Check if setting exists
      const existingResults = await db.select()
        .from(siteSettings)
        .where(eq(siteSettings.settingKey, 'health_check_slow_threshold_ms'))
        .limit(1);
      
      if (existingResults.length > 0) {
        // Update existing
        await db.update(siteSettings)
          .set({ settingValue: String(input.threshold) })
          .where(eq(siteSettings.settingKey, 'health_check_slow_threshold_ms'));
      } else {
        // Insert new
        await db.insert(siteSettings).values({
          settingKey: 'health_check_slow_threshold_ms',
          settingValue: String(input.threshold),
          description: 'Response time threshold (ms) for flagging slow services in health checks',
        });
      }
      
      return {
        success: true,
        threshold: input.threshold,
      };
    }),
});
