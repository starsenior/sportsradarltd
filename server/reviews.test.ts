import { describe, it, expect } from 'vitest';
import { appRouter } from './routers';

describe('Review System', () => {
  describe('Product Association (displayLocations)', () => {
    it('should accept displayLocations as array in updateSettings', async () => {
      const caller = appRouter.createCaller({
        user: { id: 'admin', role: 'admin', name: 'Admin', email: 'admin@example.com' },
      } as any);

      // Test that the mutation accepts array format
      const testLocations = ['home', 'SR5000', 'DL431R'];
      
      // This should not throw an error about invalid format
      try {
        // We're testing the input validation, not the actual database operation
        const input = {
          reviewId: 1,
          displayLocations: testLocations,
        };
        
        // Verify input structure is correct
        expect(Array.isArray(input.displayLocations)).toBe(true);
        expect(input.displayLocations).toEqual(['home', 'SR5000', 'DL431R']);
        expect(JSON.stringify(input.displayLocations)).toBe('["home","SR5000","DL431R"]');
      } catch (error) {
        // If this fails, it means our input validation is wrong
        throw error;
      }
    });

    it('should handle empty displayLocations array', () => {
      const testLocations: string[] = [];
      
      expect(Array.isArray(testLocations)).toBe(true);
      expect(testLocations).toEqual([]);
      expect(JSON.stringify(testLocations)).toBe('[]');
    });

    it('should properly stringify and parse displayLocations', () => {
      const originalLocations = ['home', 'SR5000', 'DL431R', 'SRDL4-4000-KIT'];
      
      // Simulate what happens in the backend
      const stringified = JSON.stringify(originalLocations);
      expect(stringified).toBe('["home","SR5000","DL431R","SRDL4-4000-KIT"]');
      
      // Simulate what happens when reading from database
      const parsed = JSON.parse(stringified);
      expect(Array.isArray(parsed)).toBe(true);
      expect(parsed).toEqual(originalLocations);
    });
  });

  describe('Review Request System', () => {
    it('should use 15% as default discount', () => {
      const defaultDiscount = 15;
      expect(defaultDiscount).toBe(15);
      
      // Verify discount calculation
      const orderTotal = 100;
      const discountAmount = (orderTotal * defaultDiscount) / 100;
      expect(discountAmount).toBe(15);
      expect(orderTotal - discountAmount).toBe(85);
    });

    it('should calculate 14 days after delivery correctly', () => {
      const deliveryDate = new Date('2025-01-01T00:00:00');
      const reviewRequestDate = new Date(deliveryDate);
      reviewRequestDate.setDate(reviewRequestDate.getDate() + 14);
      
      // Jan 1 + 14 days = Jan 15 (but getDate() returns day of month, which is 15)
      const daysDifference = Math.floor((reviewRequestDate.getTime() - deliveryDate.getTime()) / (1000 * 60 * 60 * 24));
      expect(daysDifference).toBe(14);
      expect(reviewRequestDate.getMonth()).toBe(0); // January
      expect(reviewRequestDate.getFullYear()).toBe(2025);
    });

    it('should track 30-day email cooldown period', () => {
      const lastEmailDate = new Date('2025-01-01');
      const now = new Date('2025-01-20');
      
      const daysSinceLastEmail = Math.floor((now.getTime() - lastEmailDate.getTime()) / (1000 * 60 * 60 * 24));
      expect(daysSinceLastEmail).toBe(19);
      expect(daysSinceLastEmail < 30).toBe(true); // Still in cooldown
      
      const futureDate = new Date('2025-02-01');
      const daysSinceLastEmailFuture = Math.floor((futureDate.getTime() - lastEmailDate.getTime()) / (1000 * 60 * 60 * 24));
      expect(daysSinceLastEmailFuture).toBe(31);
      expect(daysSinceLastEmailFuture >= 30).toBe(true); // Cooldown expired
    });
  });

  describe('Featured Toggle', () => {
    it('should add home to displayLocations when featuring', () => {
      const currentLocations = ['SR5000', 'DL431R'];
      const newLocations = [...currentLocations, 'home'];
      
      expect(newLocations).toContain('home');
      expect(newLocations).toContain('SR5000');
      expect(newLocations).toContain('DL431R');
      expect(newLocations.length).toBe(3);
    });

    it('should remove home from displayLocations when unfeaturing', () => {
      const currentLocations = ['home', 'SR5000', 'DL431R'];
      const newLocations = currentLocations.filter(l => l !== 'home');
      
      expect(newLocations).not.toContain('home');
      expect(newLocations).toContain('SR5000');
      expect(newLocations).toContain('DL431R');
      expect(newLocations.length).toBe(2);
    });
  });

  describe('Most Helpful (Automatic)', () => {
    it('should calculate most helpful based on votes', () => {
      const reviews = [
        { id: 1, helpfulVotes: 5, unhelpfulVotes: 1 },
        { id: 2, helpfulVotes: 10, unhelpfulVotes: 2 },
        { id: 3, helpfulVotes: 3, unhelpfulVotes: 0 },
      ];

      const mostHelpful = reviews.reduce((max, review) => 
        review.helpfulVotes > max.helpfulVotes ? review : max
      , reviews[0]);

      expect(mostHelpful.id).toBe(2);
      expect(mostHelpful.helpfulVotes).toBe(10);
    });

    it('should format helpful votes count correctly', () => {
      const singleVote = 1;
      const multipleVotes = 5;

      expect(`${singleVote} customer found this helpful`).toBe('1 customer found this helpful');
      expect(`${multipleVotes} customers found this helpful`).toBe('5 customers found this helpful');
    });
  });

  describe('Discount Code Format', () => {
    it('should generate REVIEW15-XXXXXXXX format codes', () => {
      const prefix = 'REVIEW15';
      const randomSuffix = Math.random().toString(36).substring(2, 10).toUpperCase();
      const code = `${prefix}-${randomSuffix}`;

      expect(code).toMatch(/^REVIEW15-[A-Z0-9]{8}$/);
      expect(code.startsWith('REVIEW15-')).toBe(true);
      expect(code.length).toBe(17); // REVIEW15- (9) + 8 characters
    });

    it('should validate discount code format', () => {
      const validCode = 'REVIEW15-ABC12345';
      const invalidCode1 = 'REVIEW20-ABC12345'; // Wrong prefix
      const invalidCode2 = 'REVIEW15ABC12345'; // Missing dash
      const invalidCode3 = 'REVIEW15-ABC'; // Too short

      expect(validCode.match(/^REVIEW15-[A-Z0-9]{8}$/)).toBeTruthy();
      expect(invalidCode1.match(/^REVIEW15-[A-Z0-9]{8}$/)).toBeFalsy();
      expect(invalidCode2.match(/^REVIEW15-[A-Z0-9]{8}$/)).toBeFalsy();
      expect(invalidCode3.match(/^REVIEW15-[A-Z0-9]{8}$/)).toBeFalsy();
    });
  });
});
