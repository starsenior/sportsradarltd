import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import * as db from './db';

describe('Marketing Email Enhancements', () => {
  let testEmailId: number;
  const testEmails: number[] = [];
  
  beforeAll(async () => {
    // Wait for database connection
    await new Promise(resolve => setTimeout(resolve, 1000));
  });

  describe('updateMarketingEmailContent', () => {
    it('should create a test email in the queue', async () => {
      // Use raw SQL to insert test email
      const { drizzle } = await import('drizzle-orm/mysql2');
      const { sql } = await import('drizzle-orm');
      
      const testDb = drizzle(process.env.DATABASE_URL!);
      
      const result = await testDb.execute(sql`
        INSERT INTO marketing_email_queue 
        (customerEmail, customerName, customerId, emailType, subject, htmlContent, includeUnsubscribe, status)
        VALUES (
          'test-edit@example.com',
          'Test Customer',
          NULL,
          'test',
          'Original Subject',
          '<p>Original Content</p>',
          true,
          'pending'
        )
      `);
      
      testEmailId = (result[0] as any).insertId;
      testEmails.push(testEmailId);
      expect(testEmailId).toBeGreaterThan(0);
    });

    it('should update email subject for pending emails', async () => {
      const result = await db.updateMarketingEmailContent(testEmailId, {
        subject: 'Updated Subject',
      });
      
      expect(result.success).toBe(true);
      
      // Verify the update
      const items = await db.getMarketingEmailQueue();
      const email = items.find(e => e.id === testEmailId);
      expect(email?.subject).toBe('Updated Subject');
    });

    it('should update email htmlContent for pending emails', async () => {
      const result = await db.updateMarketingEmailContent(testEmailId, {
        htmlContent: '<p>Updated Content</p>',
      });
      
      expect(result.success).toBe(true);
      
      const items = await db.getMarketingEmailQueue();
      const email = items.find(e => e.id === testEmailId);
      expect(email?.htmlContent).toBe('<p>Updated Content</p>');
    });

    it('should update includeUnsubscribe flag for pending emails', async () => {
      const result = await db.updateMarketingEmailContent(testEmailId, {
        includeUnsubscribe: false,
      });
      
      expect(result.success).toBe(true);
      
      const items = await db.getMarketingEmailQueue();
      const email = items.find(e => e.id === testEmailId);
      expect(email?.includeUnsubscribe).toBe(false);
    });

    it('should update multiple fields at once', async () => {
      const result = await db.updateMarketingEmailContent(testEmailId, {
        subject: 'Final Subject',
        htmlContent: '<p>Final Content</p>',
        includeUnsubscribe: true,
      });
      
      expect(result.success).toBe(true);
      
      const items = await db.getMarketingEmailQueue();
      const email = items.find(e => e.id === testEmailId);
      expect(email?.subject).toBe('Final Subject');
      expect(email?.htmlContent).toBe('<p>Final Content</p>');
      expect(email?.includeUnsubscribe).toBe(true);
    });

    it('should reject updates for non-pending emails', async () => {
      // First, mark the email as sent
      await db.updateMarketingEmailStatus(testEmailId, 'sent');
      
      // Now try to update - should fail
      await expect(
        db.updateMarketingEmailContent(testEmailId, { subject: 'Should Fail' })
      ).rejects.toThrow('Can only edit pending emails');
    });

    it('should reject updates for non-existent emails', async () => {
      await expect(
        db.updateMarketingEmailContent(999999, { subject: 'Should Fail' })
      ).rejects.toThrow('Email not found');
    });
  });

  describe('Marketing Email Queue with includeUnsubscribe', () => {
    it('should create email with includeUnsubscribe defaulting to true', async () => {
      const { drizzle } = await import('drizzle-orm/mysql2');
      const { sql } = await import('drizzle-orm');
      
      const testDb = drizzle(process.env.DATABASE_URL!);
      
      // Insert without specifying includeUnsubscribe - should use default
      const result = await testDb.execute(sql`
        INSERT INTO marketing_email_queue 
        (customerEmail, customerName, customerId, emailType, subject, htmlContent, status)
        VALUES (
          'test-default@example.com',
          'Test Default',
          NULL,
          'test',
          'Test Subject',
          '<p>Test Content</p>',
          'pending'
        )
      `);
      
      const emailId = (result[0] as any).insertId;
      testEmails.push(emailId);
      
      const items = await db.getMarketingEmailQueue();
      const email = items.find(e => e.id === emailId);
      expect(email?.includeUnsubscribe).toBe(true);
    });

    it('should create email with includeUnsubscribe set to false', async () => {
      const { drizzle } = await import('drizzle-orm/mysql2');
      const { sql } = await import('drizzle-orm');
      
      const testDb = drizzle(process.env.DATABASE_URL!);
      
      const result = await testDb.execute(sql`
        INSERT INTO marketing_email_queue 
        (customerEmail, customerName, customerId, emailType, subject, htmlContent, includeUnsubscribe, status)
        VALUES (
          'test-no-unsub@example.com',
          'Test No Unsub',
          NULL,
          'test',
          'Test Subject',
          '<p>Test Content</p>',
          false,
          'pending'
        )
      `);
      
      const emailId = (result[0] as any).insertId;
      testEmails.push(emailId);
      
      const items = await db.getMarketingEmailQueue();
      const email = items.find(e => e.id === emailId);
      expect(email?.includeUnsubscribe).toBe(false);
    });
  });

  afterAll(async () => {
    // Cleanup all test emails
    const { drizzle } = await import('drizzle-orm/mysql2');
    const { sql } = await import('drizzle-orm');
    
    const testDb = drizzle(process.env.DATABASE_URL!);
    
    for (const id of testEmails) {
      await testDb.execute(sql`DELETE FROM marketing_email_queue WHERE id = ${id}`);
    }
  });
});


describe('Daily Email Limit Settings', () => {
  it('should validate daily limit is a positive number within range', () => {
    const validateDailyLimit = (limit: string): boolean => {
      const parsed = parseInt(limit);
      return !isNaN(parsed) && parsed > 0 && parsed <= 1000;
    };

    // Valid limits
    expect(validateDailyLimit('100')).toBe(true);
    expect(validateDailyLimit('1')).toBe(true);
    expect(validateDailyLimit('500')).toBe(true);
    expect(validateDailyLimit('1000')).toBe(true);

    // Invalid limits
    expect(validateDailyLimit('0')).toBe(false);
    expect(validateDailyLimit('-1')).toBe(false);
    expect(validateDailyLimit('1001')).toBe(false);
    expect(validateDailyLimit('abc')).toBe(false);
    expect(validateDailyLimit('')).toBe(false);
  });

  it('should correctly calculate remaining emails for today', () => {
    const calculateRemaining = (dailyLimit: number, sendCount: number): number => {
      return Math.max(0, dailyLimit - sendCount);
    };

    expect(calculateRemaining(100, 0)).toBe(100);
    expect(calculateRemaining(100, 50)).toBe(50);
    expect(calculateRemaining(100, 100)).toBe(0);
    expect(calculateRemaining(100, 150)).toBe(0); // Should not go negative
  });

  it('should parse daily limit from settings with default fallback', () => {
    const parseDailyLimit = (settingValue: string | undefined, defaultValue: number = 100): number => {
      if (!settingValue) return defaultValue;
      const parsed = parseInt(settingValue);
      return isNaN(parsed) ? defaultValue : parsed;
    };

    expect(parseDailyLimit('100')).toBe(100);
    expect(parseDailyLimit('50')).toBe(50);
    expect(parseDailyLimit(undefined)).toBe(100);
    expect(parseDailyLimit('invalid')).toBe(100);
  });
});

describe('Image Resizing Logic', () => {
  const MAX_SIZE = 800;

  it('should determine if image needs resizing based on dimensions', () => {
    const needsResizing = (width: number, height: number): boolean => {
      return width > MAX_SIZE || height > MAX_SIZE;
    };

    // Should resize
    expect(needsResizing(1000, 800)).toBe(true);
    expect(needsResizing(800, 1000)).toBe(true);
    expect(needsResizing(1200, 1200)).toBe(true);

    // Should not resize
    expect(needsResizing(800, 800)).toBe(false);
    expect(needsResizing(600, 400)).toBe(false);
    expect(needsResizing(100, 100)).toBe(false);
  });

  it('should calculate correct resize dimensions maintaining aspect ratio', () => {
    const calculateResizeDimensions = (width: number, height: number): { width: number, height: number } => {
      if (width <= MAX_SIZE && height <= MAX_SIZE) {
        return { width, height };
      }
      
      const ratio = Math.min(MAX_SIZE / width, MAX_SIZE / height);
      return {
        width: Math.round(width * ratio),
        height: Math.round(height * ratio),
      };
    };

    // Landscape image
    const landscape = calculateResizeDimensions(1600, 1200);
    expect(landscape.width).toBe(800);
    expect(landscape.height).toBe(600);

    // Portrait image
    const portrait = calculateResizeDimensions(1200, 1600);
    expect(portrait.width).toBe(600);
    expect(portrait.height).toBe(800);

    // Square image
    const square = calculateResizeDimensions(1000, 1000);
    expect(square.width).toBe(800);
    expect(square.height).toBe(800);

    // Already small image - no change
    const small = calculateResizeDimensions(400, 300);
    expect(small.width).toBe(400);
    expect(small.height).toBe(300);
  });
});
