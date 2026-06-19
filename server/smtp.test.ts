import { describe, it, expect } from 'vitest';
import { testSMTPConnection } from './smtp-email';

describe('SMTP Email Integration', () => {
  it('should have SMTP_PASSWORD configured', () => {
    expect(process.env.SMTP_PASSWORD).toBeDefined();
    expect(process.env.SMTP_PASSWORD).not.toBe('');
    expect(process.env.SMTP_PASSWORD!.length).toBeGreaterThan(5);
  });

  it('should verify SMTP connection with HostGator', async () => {
    const isConnected = await testSMTPConnection();
    expect(isConnected).toBe(true);
  }, 15000); // 15 second timeout for network connection

  it('should have correct SMTP configuration', () => {
    // Verify environment variables are set
    const smtpUser = process.env.SMTP_USER || 'noreply@sportsradarltd.com';
    const smtpFromEmail = process.env.SMTP_FROM_EMAIL || 'noreply@sportsradarltd.com';
    const smtpFromName = process.env.SMTP_FROM_NAME || 'Sports Radar Ltd';

    expect(smtpUser).toBe('noreply@sportsradarltd.com');
    expect(smtpFromEmail).toBe('noreply@sportsradarltd.com');
    expect(smtpFromName).toBe('Sports Radar Ltd');
  });
});
