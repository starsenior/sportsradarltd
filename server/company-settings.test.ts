import { describe, it, expect, beforeAll } from 'vitest';
import * as db from './db';

describe('Company Settings', () => {
  describe('getCompanySettings', () => {
    it('should return company settings from database', async () => {
      const settings = await db.getCompanySettings();
      
      expect(settings).not.toBeNull();
      expect(settings).toHaveProperty('id');
      expect(settings).toHaveProperty('companyName');
      expect(settings?.companyName).toBe('Sports Radar Ltd');
    });

    it('should have all required address fields', async () => {
      const settings = await db.getCompanySettings();
      
      expect(settings).toHaveProperty('addressStreet');
      expect(settings).toHaveProperty('addressCity');
      expect(settings).toHaveProperty('addressState');
      expect(settings).toHaveProperty('addressZip');
      expect(settings).toHaveProperty('addressCountry');
    });

    it('should have contact information', async () => {
      const settings = await db.getCompanySettings();
      
      expect(settings).toHaveProperty('phone');
      expect(settings).toHaveProperty('phoneFormatted');
    });
  });
});

describe('Company Emails', () => {
  describe('getAllCompanyEmails', () => {
    it('should return all company emails', async () => {
      const emails = await db.getAllCompanyEmails();
      
      expect(Array.isArray(emails)).toBe(true);
      expect(emails.length).toBeGreaterThan(0);
    });

    it('should have required email purposes', async () => {
      const emails = await db.getAllCompanyEmails();
      const purposes = emails.map((e: any) => e.purpose);
      
      // Check for common email purposes
      expect(purposes).toContain('info');
      expect(purposes).toContain('support');
      expect(purposes).toContain('sales');
    });
  });

  describe('getCompanyEmailByPurpose', () => {
    it('should return email for valid purpose', async () => {
      const email = await db.getCompanyEmailByPurpose('info');
      
      expect(email).not.toBeNull();
      expect(email).toHaveProperty('email');
      expect(email?.purpose).toBe('info');
    });

    it('should return null for invalid purpose', async () => {
      const email = await db.getCompanyEmailByPurpose('nonexistent-purpose');
      
      expect(email).toBeNull();
    });
  });

  describe('getActiveCompanyEmails', () => {
    it('should only return active emails', async () => {
      const emails = await db.getActiveCompanyEmails();
      
      expect(Array.isArray(emails)).toBe(true);
      emails.forEach((email: any) => {
        expect(email.isActive).toBe(true);
      });
    });
  });
});
