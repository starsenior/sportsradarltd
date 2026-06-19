import { describe, it, expect } from 'vitest';
import { ENV } from './_core/env';

describe('UPS API Integration', () => {
  it('should have UPS environment variables set', () => {
    expect(ENV.upsClientId).toBeDefined();
    expect(ENV.upsClientId.length).toBeGreaterThan(0);
    
    expect(ENV.upsClientSecret).toBeDefined();
    expect(ENV.upsClientSecret.length).toBeGreaterThan(0);
    
    expect(ENV.upsAccountNumber).toBeDefined();
    expect(ENV.upsAccountNumber).toBe('3231E3');
  });

  it('should successfully get UPS OAuth token with valid credentials', async () => {
    const UPS_AUTH_URL = "https://onlinetools.ups.com/security/v1/oauth/token";
    
    const credentials = Buffer.from(
      `${ENV.upsClientId}:${ENV.upsClientSecret}`
    ).toString("base64");

    const response = await fetch(UPS_AUTH_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${credentials}`,
      },
      body: "grant_type=client_credentials",
    });

    expect(response.ok).toBe(true);
    
    const data = await response.json();
    expect(data.access_token).toBeDefined();
    expect(data.token_type).toBe('Bearer');
    expect(parseInt(data.expires_in)).toBeGreaterThan(0);
    
    console.log('✓ UPS OAuth token obtained successfully');
    console.log(`Token expires in: ${data.expires_in} seconds`);
  }, 10000); // 10 second timeout for API call
});
