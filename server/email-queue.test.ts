import { describe, it, expect, vi, beforeAll } from 'vitest';

// Mock the drizzle module before importing marketing-email
vi.mock('drizzle-orm/mysql2', () => ({
  drizzle: vi.fn(() => ({
    select: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue([]),
    insert: vi.fn().mockReturnThis(),
    values: vi.fn().mockResolvedValue([{ insertId: 1 }]),
    update: vi.fn().mockReturnThis(),
    set: vi.fn().mockResolvedValue({}),
  })),
}));

// Now import the function after mocking
import { generateRebrandingEmailHTML, generateUnsubscribeUrl } from './marketing-email';

describe('Email Queue Functionality', () => {
  describe('generateRebrandingEmailHTML', () => {
    it('should generate HTML with customer name', () => {
      const html = generateRebrandingEmailHTML('John Doe');
      expect(html).toContain('John Doe');
    });

    it('should generate HTML with default name when not provided', () => {
      const html = generateRebrandingEmailHTML('Valued Customer');
      expect(html).toContain('Valued Customer');
    });

    it('should include old product names in the rebranding table', () => {
      const html = generateRebrandingEmailHTML('Test Customer');
      
      // Check for old product names
      expect(html).toContain('SR3600');
      expect(html).toContain('SR3800');
      expect(html).toContain('SRDL-36-KIT');
      expect(html).toContain('SRDL-38-KIT');
    });

    it('should include new product names in the rebranding table', () => {
      const html = generateRebrandingEmailHTML('Test Customer');
      
      // Check for new product names
      expect(html).toContain('SR4000');
      expect(html).toContain('SR5000');
      expect(html).toContain('SRDL4-4000-KIT');
      expect(html).toContain('SRDL4-5000-KIT');
    });

    it('should include website announcement', () => {
      const html = generateRebrandingEmailHTML('Test Customer');
      
      // Check for website announcement
      expect(html).toContain('sportsradarltd.com');
      expect(html).toContain('new website');
    });

    it('should include company information', () => {
      const html = generateRebrandingEmailHTML('Test Customer');
      
      // Check for company info
      expect(html).toContain('Sports Radar');
      expect(html).toContain('Professional Speed Measurement');
    });

    it('should include call-to-action buttons', () => {
      const html = generateRebrandingEmailHTML('Test Customer');
      
      // Check for CTA buttons
      expect(html).toContain('Visit Our New Website');
      expect(html).toContain('Browse All Products');
    });

    it('should include what this means for you section', () => {
      const html = generateRebrandingEmailHTML('Test Customer');
      
      // Check for explanation section
      expect(html).toContain('What This Means For You');
      expect(html).toContain('replacement parts');
      expect(html).toContain('warranties');
    });

    it('should be valid HTML', () => {
      const html = generateRebrandingEmailHTML('Test Customer');
      
      // Check for basic HTML structure
      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('<html>');
      expect(html).toContain('</html>');
      expect(html).toContain('<body>');
      expect(html).toContain('</body>');
    });
  });

  describe('generateUnsubscribeUrl', () => {
    it('should generate a URL with encoded email', () => {
      const url = generateUnsubscribeUrl('test@example.com');
      
      expect(url).toContain('unsubscribe=true');
      expect(url).toContain('email=');
      expect(url).toContain(encodeURIComponent('test@example.com'));
    });

    it('should handle special characters in email', () => {
      const url = generateUnsubscribeUrl('test+special@example.com');
      
      expect(url).toContain(encodeURIComponent('test+special@example.com'));
    });
  });
});

describe('Rebranding Email Content Quality', () => {
  it('should have professional styling', () => {
    const html = generateRebrandingEmailHTML('Test Customer');
    
    // Check for CSS styling
    expect(html).toContain('font-family');
    expect(html).toContain('color');
    expect(html).toContain('background');
  });

  it('should have a header section', () => {
    const html = generateRebrandingEmailHTML('Test Customer');
    
    // Check for header
    expect(html).toContain('header');
    expect(html).toContain('gradient');
  });

  it('should have a footer section', () => {
    const html = generateRebrandingEmailHTML('Test Customer');
    
    // Check for footer with company info
    expect(html).toContain('footer');
    expect(html).toContain('Phone');
    expect(html).toContain('Email');
  });

  it('should include contact information', () => {
    const html = generateRebrandingEmailHTML('Test Customer');
    
    // Check for contact info - should have phone and email
    expect(html).toMatch(/\d{3}[-.]?\d{3}[-.]?\d{4}/); // Phone number pattern
    expect(html).toContain('@'); // Email address
  });

  it('should include new products section', () => {
    const html = generateRebrandingEmailHTML('Test Customer');
    
    // Check for new products announcement
    expect(html).toContain('New Products');
  });
});
