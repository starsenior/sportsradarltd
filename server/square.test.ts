import { describe, it, expect } from 'vitest';

describe('Square API Integration', () => {
  it('should have Square Production credentials configured', () => {
    expect(process.env.SQUARE_ACCESS_TOKEN).toBeDefined();
    expect(process.env.SQUARE_APPLICATION_ID).toBeDefined();
    expect(process.env.VITE_SQUARE_APPLICATION_ID).toBeDefined();
    
    // Verify they are production credentials
    expect(process.env.SQUARE_APPLICATION_ID).toMatch(/^sq0idp-/);
    expect(process.env.SQUARE_ACCESS_TOKEN).toMatch(/^EAAA/);
  });
});
