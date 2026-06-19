/**
 * API Status Router
 * Provides endpoints to test connectivity to all external APIs
 */

import { router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import { ENV } from "./_core/env";

// Admin-only procedure
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'admin') {
    throw new Error('Unauthorized: Admin access required');
  }
  return next({ ctx });
});

interface APITestResult {
  name: string;
  status: 'success' | 'error' | 'warning';
  message: string;
  responseTime?: number;
  details?: Record<string, any>;
}

export const apiStatusRouter = router({
  /**
   * Test all APIs at once
   */
  testAll: adminProcedure.query(async (): Promise<APITestResult[]> => {
    const results: APITestResult[] = [];
    
    // Test each API in parallel
    const tests = await Promise.allSettled([
      testUPS(),
      testUSPS(),
      testFedEx(),
      testDHL(),
      testSquare(),
      testStripe(),
      testSMTP(),
      testVeeqo(),
      testYouTube(),
      testDatabase(),
    ]);
    
    // Collect results
    for (const test of tests) {
      if (test.status === 'fulfilled') {
        results.push(test.value);
      } else {
        results.push({
          name: 'Unknown',
          status: 'error',
          message: test.reason?.message || 'Test failed',
        });
      }
    }
    
    return results;
  }),

  /**
   * Test individual API
   */
  testSingle: adminProcedure
    .input(z.object({ 
      api: z.enum(['ups', 'usps', 'fedex', 'dhl', 'square', 'stripe', 'smtp', 'veeqo', 'youtube', 'database']) 
    }))
    .mutation(async ({ input }): Promise<APITestResult> => {
      switch (input.api) {
        case 'ups': return testUPS();
        case 'usps': return testUSPS();
        case 'fedex': return testFedEx();
        case 'dhl': return testDHL();
        case 'square': return testSquare();
        case 'stripe': return testStripe();
        case 'smtp': return testSMTP();
        case 'veeqo': return testVeeqo();
        case 'youtube': return testYouTube();
        case 'database': return testDatabase();
        default:
          return { name: input.api, status: 'error', message: 'Unknown API' };
      }
    }),
});

/**
 * Test UPS API connectivity
 */
async function testUPS(): Promise<APITestResult> {
  const startTime = Date.now();
  try {
    if (!ENV.upsClientId || !ENV.upsClientSecret) {
      return {
        name: 'UPS',
        status: 'warning',
        message: 'API credentials not configured',
        details: { clientIdSet: !!ENV.upsClientId, secretSet: !!ENV.upsClientSecret },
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
      const data = await response.json();
      return {
        name: 'UPS',
        status: 'success',
        message: 'API connection successful',
        responseTime,
        details: { tokenType: data.token_type, expiresIn: data.expires_in },
      };
    } else {
      const errorText = await response.text();
      return {
        name: 'UPS',
        status: 'error',
        message: `API returned ${response.status}`,
        responseTime,
        details: { statusCode: response.status, error: errorText.substring(0, 200) },
      };
    }
  } catch (error: any) {
    return {
      name: 'UPS',
      status: 'error',
      message: error.message || 'Connection failed',
      responseTime: Date.now() - startTime,
    };
  }
}

/**
 * Test USPS API connectivity
 */
async function testUSPS(): Promise<APITestResult> {
  const startTime = Date.now();
  try {
    if (!ENV.uspsConsumerKey || !ENV.uspsConsumerSecret) {
      return {
        name: 'USPS',
        status: 'warning',
        message: 'API credentials not configured',
        details: { consumerKeySet: !!ENV.uspsConsumerKey, secretSet: !!ENV.uspsConsumerSecret },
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
      const data = await response.json();
      return {
        name: 'USPS',
        status: 'success',
        message: 'API connection successful',
        responseTime,
        details: { tokenType: data.token_type, status: data.status },
      };
    } else {
      const errorText = await response.text();
      return {
        name: 'USPS',
        status: 'error',
        message: `API returned ${response.status}`,
        responseTime,
        details: { statusCode: response.status, error: errorText.substring(0, 200) },
      };
    }
  } catch (error: any) {
    return {
      name: 'USPS',
      status: 'error',
      message: error.message || 'Connection failed',
      responseTime: Date.now() - startTime,
    };
  }
}

/**
 * Test FedEx API connectivity
 */
async function testFedEx(): Promise<APITestResult> {
  const startTime = Date.now();
  try {
    if (!ENV.fedexApiKey || !ENV.fedexSecretKey) {
      return {
        name: 'FedEx',
        status: 'warning',
        message: 'API credentials not configured',
        details: { apiKeySet: !!ENV.fedexApiKey, secretSet: !!ENV.fedexSecretKey },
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
      const data = await response.json();
      return {
        name: 'FedEx',
        status: 'success',
        message: 'API connection successful',
        responseTime,
        details: { 
          tokenType: data.token_type, 
          expiresIn: data.expires_in,
          environment: apiUrl.includes('sandbox') ? 'Sandbox' : 'Production',
        },
      };
    } else {
      const errorText = await response.text();
      return {
        name: 'FedEx',
        status: 'error',
        message: `API returned ${response.status}`,
        responseTime,
        details: { statusCode: response.status, error: errorText.substring(0, 200) },
      };
    }
  } catch (error: any) {
    return {
      name: 'FedEx',
      status: 'error',
      message: error.message || 'Connection failed',
      responseTime: Date.now() - startTime,
    };
  }
}

/**
 * Test DHL API connectivity
 */
async function testDHL(): Promise<APITestResult> {
  const startTime = Date.now();
  try {
    const dhlApiKey = process.env.DHL_API_KEY;
    
    if (!dhlApiKey) {
      return {
        name: 'DHL',
        status: 'warning',
        message: 'API key not configured',
        details: { apiKeySet: false },
      };
    }

    // Test with tracking API endpoint using a dummy tracking number
    // DHL returns 404 for invalid numbers but 401 for bad auth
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
        name: 'DHL',
        status: 'error',
        message: 'API key invalid or not activated',
        responseTime,
        details: { statusCode: 401, hint: 'Check if DHL app is activated in developer portal' },
      };
    } else if (response.status === 404 || response.ok) {
      // 404 means auth worked but tracking number not found (expected)
      return {
        name: 'DHL',
        status: 'success',
        message: 'API connection successful',
        responseTime,
        details: { statusCode: response.status, note: 'Auth verified (test tracking number not found as expected)' },
      };
    } else {
      const errorText = await response.text();
      return {
        name: 'DHL',
        status: 'error',
        message: `API returned ${response.status}`,
        responseTime,
        details: { statusCode: response.status, error: errorText.substring(0, 200) },
      };
    }
  } catch (error: any) {
    return {
      name: 'DHL',
      status: 'error',
      message: error.message || 'Connection failed',
      responseTime: Date.now() - startTime,
    };
  }
}

/**
 * Test Square API connectivity
 */
async function testSquare(): Promise<APITestResult> {
  const startTime = Date.now();
  try {
    const accessToken = process.env.SQUARE_ACCESS_TOKEN;
    
    if (!accessToken) {
      return {
        name: 'Square',
        status: 'warning',
        message: 'Access token not configured',
        details: { tokenSet: false },
      };
    }

    // Test by getting merchant info
    const response = await fetch('https://connect.squareup.com/v2/merchants/me', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    const responseTime = Date.now() - startTime;

    if (response.ok) {
      const data = await response.json();
      return {
        name: 'Square',
        status: 'success',
        message: 'API connection successful',
        responseTime,
        details: { 
          merchantId: data.merchant?.[0]?.id,
          businessName: data.merchant?.[0]?.business_name,
          country: data.merchant?.[0]?.country,
        },
      };
    } else {
      const errorData = await response.json().catch(() => ({}));
      return {
        name: 'Square',
        status: 'error',
        message: `API returned ${response.status}`,
        responseTime,
        details: { statusCode: response.status, errors: errorData.errors },
      };
    }
  } catch (error: any) {
    return {
      name: 'Square',
      status: 'error',
      message: error.message || 'Connection failed',
      responseTime: Date.now() - startTime,
    };
  }
}

/**
 * Test Stripe API connectivity
 */
async function testStripe(): Promise<APITestResult> {
  const startTime = Date.now();
  try {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    
    if (!secretKey) {
      return {
        name: 'Stripe',
        status: 'warning',
        message: 'Secret key not configured',
        details: { keySet: false },
      };
    }

    // Test by getting account info
    const response = await fetch('https://api.stripe.com/v1/account', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${secretKey}`,
      },
    });

    const responseTime = Date.now() - startTime;

    if (response.ok) {
      const data = await response.json();
      return {
        name: 'Stripe',
        status: 'success',
        message: 'API connection successful',
        responseTime,
        details: { 
          accountId: data.id,
          businessName: data.business_profile?.name,
          country: data.country,
          livemode: !secretKey.startsWith('sk_test'),
        },
      };
    } else {
      const errorData = await response.json().catch(() => ({}));
      return {
        name: 'Stripe',
        status: 'error',
        message: `API returned ${response.status}`,
        responseTime,
        details: { statusCode: response.status, error: errorData.error?.message },
      };
    }
  } catch (error: any) {
    return {
      name: 'Stripe',
      status: 'error',
      message: error.message || 'Connection failed',
      responseTime: Date.now() - startTime,
    };
  }
}

/**
 * Test SMTP connectivity
 */
async function testSMTP(): Promise<APITestResult> {
  const startTime = Date.now();
  try {
    const { testSMTPConnection } = await import('./smtp-email');
    const isConnected = await testSMTPConnection();
    const responseTime = Date.now() - startTime;

    if (isConnected) {
      return {
        name: 'SMTP (Email)',
        status: 'success',
        message: 'SMTP connection verified',
        responseTime,
        details: { 
          host: 'mail.sportsradarltd.com',
          port: 465,
          secure: true,
        },
      };
    } else {
      return {
        name: 'SMTP (Email)',
        status: 'error',
        message: 'SMTP connection failed',
        responseTime,
        details: { hint: 'Check SMTP credentials and server availability' },
      };
    }
  } catch (error: any) {
    return {
      name: 'SMTP (Email)',
      status: 'error',
      message: error.message || 'Connection failed',
      responseTime: Date.now() - startTime,
    };
  }
}

/**
 * Test Veeqo API connectivity
 */
async function testVeeqo(): Promise<APITestResult> {
  const startTime = Date.now();
  try {
    const apiKey = process.env.VEEQO_API_KEY;
    
    if (!apiKey) {
      return {
        name: 'Veeqo',
        status: 'warning',
        message: 'API key not configured',
        details: { apiKeySet: false },
      };
    }

    // Test by getting current user info
    const response = await fetch('https://api.veeqo.com/current_user', {
      method: 'GET',
      headers: {
        'x-api-key': apiKey,
        'Content-Type': 'application/json',
      },
    });

    const responseTime = Date.now() - startTime;

    if (response.ok) {
      const data = await response.json();
      return {
        name: 'Veeqo',
        status: 'success',
        message: 'API connection successful',
        responseTime,
        details: { 
          email: data.email,
          companyName: data.company?.name,
        },
      };
    } else {
      const errorText = await response.text();
      return {
        name: 'Veeqo',
        status: 'error',
        message: `API returned ${response.status}`,
        responseTime,
        details: { statusCode: response.status, error: errorText.substring(0, 200) },
      };
    }
  } catch (error: any) {
    return {
      name: 'Veeqo',
      status: 'error',
      message: error.message || 'Connection failed',
      responseTime: Date.now() - startTime,
    };
  }
}

/**
 * Test YouTube API connectivity
 */
async function testYouTube(): Promise<APITestResult> {
  const startTime = Date.now();
  try {
    // Check if YouTube credentials are configured in site settings
    const { getDb } = await import('./db');
    const { siteSettings } = await import('../drizzle/schema');
    const { eq } = await import('drizzle-orm');
    
    const db = await getDb();
    if (!db) {
      return {
        name: 'YouTube',
        status: 'error',
        message: 'Database not available',
        responseTime: Date.now() - startTime,
      };
    }

    const clientIdSetting = await db.select().from(siteSettings)
      .where(eq(siteSettings.settingKey, 'youtube_client_id')).limit(1);
    const accessTokenSetting = await db.select().from(siteSettings)
      .where(eq(siteSettings.settingKey, 'youtube_access_token')).limit(1);

    const hasClientId = !!clientIdSetting[0]?.settingValue;
    const hasAccessToken = !!accessTokenSetting[0]?.settingValue;

    const responseTime = Date.now() - startTime;

    if (!hasClientId) {
      return {
        name: 'YouTube',
        status: 'warning',
        message: 'OAuth credentials not configured',
        responseTime,
        details: { 
          clientIdSet: hasClientId, 
          accessTokenSet: hasAccessToken,
          hint: 'Configure YouTube API in Admin Settings',
        },
      };
    }

    if (!hasAccessToken) {
      return {
        name: 'YouTube',
        status: 'warning',
        message: 'Not authenticated - OAuth required',
        responseTime,
        details: { 
          clientIdSet: hasClientId, 
          accessTokenSet: hasAccessToken,
          hint: 'Complete OAuth flow in Admin Settings',
        },
      };
    }

    return {
      name: 'YouTube',
      status: 'success',
      message: 'Credentials configured',
      responseTime,
      details: { 
        clientIdSet: hasClientId, 
        accessTokenSet: hasAccessToken,
        note: 'Full API test requires OAuth token refresh',
      },
    };
  } catch (error: any) {
    return {
      name: 'YouTube',
      status: 'error',
      message: error.message || 'Test failed',
      responseTime: Date.now() - startTime,
    };
  }
}

/**
 * Test Database connectivity
 */
async function testDatabase(): Promise<APITestResult> {
  const startTime = Date.now();
  try {
    const { getDb } = await import('./db');
    const { sql } = await import('drizzle-orm');
    
    const db = await getDb();
    if (!db) {
      return {
        name: 'Database',
        status: 'error',
        message: 'Database connection not available',
        responseTime: Date.now() - startTime,
      };
    }

    // Simple query to test connection
    const result = await db.execute(sql`SELECT 1 as test`);
    const responseTime = Date.now() - startTime;

    return {
      name: 'Database',
      status: 'success',
      message: 'Database connection successful',
      responseTime,
      details: { 
        host: 'gateway01.us-east-1.prod.aws.tidbcloud.com',
        database: 'sportsradarltd',
        ssl: true,
      },
    };
  } catch (error: any) {
    return {
      name: 'Database',
      status: 'error',
      message: error.message || 'Connection failed',
      responseTime: Date.now() - startTime,
    };
  }
}
