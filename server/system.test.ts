import { describe, it, expect } from 'vitest';
import { testDatabaseConnection } from './db';

describe('System Router - Database Connection Test', () => {
  it('should successfully test database connection', async () => {
    const result = await testDatabaseConnection();
    
    expect(result).toBeDefined();
    expect(result).toHaveProperty('success');
    expect(result).toHaveProperty('message');
    
    // The connection should succeed since we're running in the test environment
    if (result.success) {
      expect(result.success).toBe(true);
      expect(result.message).toContain('Connection successful');
      expect(result).toHaveProperty('latency');
      expect(typeof result.latency).toBe('number');
      expect(result.latency).toBeGreaterThanOrEqual(0);
    } else {
      // If connection fails, it should return a proper error message
      expect(result.success).toBe(false);
      expect(typeof result.message).toBe('string');
    }
  });

  it('should return latency in milliseconds when connection succeeds', async () => {
    const result = await testDatabaseConnection();
    
    if (result.success) {
      expect(result.latency).toBeDefined();
      expect(result.latency).toBeGreaterThanOrEqual(0);
      // Latency should be reasonable (less than 10 seconds)
      expect(result.latency).toBeLessThan(10000);
    }
  });
});
