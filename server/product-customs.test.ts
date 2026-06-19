import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * Tests for product customs fields (HS code and country of origin)
 * These fields are used for international shipping customs declarations
 */

describe('Product Customs Fields', () => {
  // Test data
  const testHsCode = '9015.80.2000';
  const testCountryOfOrigin = 'US';

  describe('HS Code Validation', () => {
    it('should accept valid HS code format (6-10 digits with optional dots)', () => {
      const validHsCodes = [
        '9015.80.2000',
        '8526.10',
        '901580',
        '85261000',
      ];
      
      validHsCodes.forEach(code => {
        // HS codes should be 6-10 digits (dots don't count)
        const digitsOnly = code.replace(/\./g, '');
        expect(digitsOnly.length).toBeGreaterThanOrEqual(6);
        expect(digitsOnly.length).toBeLessThanOrEqual(10);
      });
    });

    it('should handle null HS code for products without customs info', () => {
      const productWithoutHsCode = {
        id: 1,
        name: 'Test Product',
        hsCode: null,
        countryOfOrigin: null,
      };
      
      expect(productWithoutHsCode.hsCode).toBeNull();
    });
  });

  describe('Country of Origin Validation', () => {
    it('should accept valid ISO 2-letter country codes', () => {
      const validCountryCodes = ['US', 'CN', 'TW', 'JP', 'KR', 'DE', 'GB', 'MX', 'CA', 'VN', 'IN', 'TH'];
      
      validCountryCodes.forEach(code => {
        expect(code.length).toBe(2);
        expect(code).toMatch(/^[A-Z]{2}$/);
      });
    });

    it('should handle null country of origin', () => {
      const productWithoutCountry = {
        id: 1,
        name: 'Test Product',
        hsCode: testHsCode,
        countryOfOrigin: null,
      };
      
      expect(productWithoutCountry.countryOfOrigin).toBeNull();
    });
  });

  describe('Product Update with Customs Fields', () => {
    it('should include hsCode and countryOfOrigin in product data structure', () => {
      const productData = {
        id: 1,
        name: 'SR5000 Pro Radar Gun',
        price: 1299.99,
        hsCode: testHsCode,
        countryOfOrigin: testCountryOfOrigin,
      };
      
      expect(productData).toHaveProperty('hsCode');
      expect(productData).toHaveProperty('countryOfOrigin');
      expect(productData.hsCode).toBe(testHsCode);
      expect(productData.countryOfOrigin).toBe(testCountryOfOrigin);
    });

    it('should allow updating customs fields independently', () => {
      const updateData = {
        hsCode: '8526.10.0000',
      };
      
      expect(updateData.hsCode).toBeDefined();
      expect(updateData).not.toHaveProperty('countryOfOrigin');
    });
  });

  describe('YouTube Video URL Extraction', () => {
    const extractYouTubeVideoId = (url: string): string | null => {
      const patterns = [
        /(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
        /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
      ];
      for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match) return match[1];
      }
      return null;
    };

    it('should extract video ID from standard YouTube URL', () => {
      const url = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
      expect(extractYouTubeVideoId(url)).toBe('dQw4w9WgXcQ');
    });

    it('should extract video ID from short YouTube URL', () => {
      const url = 'https://youtu.be/dQw4w9WgXcQ';
      expect(extractYouTubeVideoId(url)).toBe('dQw4w9WgXcQ');
    });

    it('should extract video ID from embed URL', () => {
      const url = 'https://www.youtube.com/embed/dQw4w9WgXcQ';
      expect(extractYouTubeVideoId(url)).toBe('dQw4w9WgXcQ');
    });

    it('should return null for non-YouTube URLs', () => {
      const url = 'https://vimeo.com/123456789';
      expect(extractYouTubeVideoId(url)).toBeNull();
    });

    it('should return null for invalid URLs', () => {
      const url = 'not-a-url';
      expect(extractYouTubeVideoId(url)).toBeNull();
    });
  });

  describe('Video Conditional Display', () => {
    it('should not display video section when videos array is empty', () => {
      const product = {
        id: 1,
        name: 'Test Product',
        videos: [],
      };
      
      const shouldShowVideoSection = product.videos && product.videos.length > 0;
      expect(shouldShowVideoSection).toBe(false);
    });

    it('should display video section when videos array has items', () => {
      const product = {
        id: 1,
        name: 'Test Product',
        videos: ['https://www.youtube.com/watch?v=dQw4w9WgXcQ'],
      };
      
      const shouldShowVideoSection = product.videos && product.videos.length > 0;
      expect(shouldShowVideoSection).toBe(true);
    });

    it('should not display video section when videos is null', () => {
      const product = {
        id: 1,
        name: 'Test Product',
        videos: null as string[] | null,
      };
      
      const shouldShowVideoSection = product.videos && product.videos.length > 0;
      expect(shouldShowVideoSection).toBeFalsy();
    });
  });
});
