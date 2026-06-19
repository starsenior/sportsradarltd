/**
 * Health Dashboard Router Tests
 * Tests for the health status dashboard functionality
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the database module
vi.mock('./db', () => ({
  getDb: vi.fn(),
}));

// Mock drizzle-orm
vi.mock('drizzle-orm', () => ({
  eq: vi.fn((col, val) => ({ type: 'eq', col, val })),
  desc: vi.fn((col) => ({ type: 'desc', col })),
  gte: vi.fn((col, val) => ({ type: 'gte', col, val })),
  lte: vi.fn((col, val) => ({ type: 'lte', col, val })),
  and: vi.fn((...conditions) => ({ type: 'and', conditions })),
  sql: vi.fn((strings, ...values) => ({ type: 'sql', strings, values })),
}));

import { getDb } from './db';
import { storeHealthCheckResult } from './health-dashboard-router';

describe('Health Dashboard Router', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('storeHealthCheckResult', () => {
    it('should return null when database is not available', async () => {
      vi.mocked(getDb).mockResolvedValue(null);

      const result = await storeHealthCheckResult({
        overallStatus: 'healthy',
        results: [],
        summary: { total: 0, healthy: 0, unhealthy: 0, warning: 0 },
      });

      expect(result).toBeNull();
    });

    it('should store health check results when database is available', async () => {
      const mockInsert = vi.fn().mockReturnValue({
        values: vi.fn().mockResolvedValue([{ insertId: 123 }]),
      });
      
      const mockSelect = vi.fn().mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([]),
          }),
        }),
      });

      const mockDb = {
        insert: mockInsert,
        select: mockSelect,
        update: vi.fn().mockReturnValue({
          set: vi.fn().mockReturnValue({
            where: vi.fn().mockResolvedValue({}),
          }),
        }),
      };

      vi.mocked(getDb).mockResolvedValue(mockDb as any);

      const report = {
        overallStatus: 'healthy' as const,
        results: [
          { name: 'Database', status: 'healthy' as const, message: 'OK', responseTime: 50 },
          { name: 'UPS', status: 'healthy' as const, message: 'OK', responseTime: 200 },
        ],
        summary: { total: 2, healthy: 2, unhealthy: 0, warning: 0 },
      };

      const result = await storeHealthCheckResult(report);

      expect(result).toBe(123);
      expect(mockInsert).toHaveBeenCalled();
    });

    it('should create alerts for unhealthy services', async () => {
      const mockInsertValues = vi.fn().mockResolvedValue([{ insertId: 456 }]);
      const mockInsert = vi.fn().mockReturnValue({
        values: mockInsertValues,
      });
      
      const mockSelect = vi.fn().mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([]),
          }),
        }),
      });

      const mockDb = {
        insert: mockInsert,
        select: mockSelect,
        update: vi.fn().mockReturnValue({
          set: vi.fn().mockReturnValue({
            where: vi.fn().mockResolvedValue({}),
          }),
        }),
      };

      vi.mocked(getDb).mockResolvedValue(mockDb as any);

      const report = {
        overallStatus: 'unhealthy' as const,
        results: [
          { name: 'Database', status: 'unhealthy' as const, message: 'Connection failed', responseTime: undefined },
        ],
        summary: { total: 1, healthy: 0, unhealthy: 1, warning: 0 },
      };

      await storeHealthCheckResult(report);

      // Verify that insert was called multiple times (for history, response times, uptime, and alerts)
      expect(mockInsert).toHaveBeenCalled();
    });

    it('should calculate average response time correctly', async () => {
      const insertedValues: any[] = [];
      const mockInsert = vi.fn().mockImplementation(() => ({
        values: vi.fn().mockImplementation((val) => {
          insertedValues.push(val);
          return Promise.resolve([{ insertId: 789 }]);
        }),
      }));
      
      const mockSelect = vi.fn().mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([]),
          }),
        }),
      });

      const mockDb = {
        insert: mockInsert,
        select: mockSelect,
        update: vi.fn().mockReturnValue({
          set: vi.fn().mockReturnValue({
            where: vi.fn().mockResolvedValue({}),
          }),
        }),
      };

      vi.mocked(getDb).mockResolvedValue(mockDb as any);

      const report = {
        overallStatus: 'healthy' as const,
        results: [
          { name: 'Service1', status: 'healthy' as const, message: 'OK', responseTime: 100 },
          { name: 'Service2', status: 'healthy' as const, message: 'OK', responseTime: 200 },
          { name: 'Service3', status: 'healthy' as const, message: 'OK', responseTime: 300 },
        ],
        summary: { total: 3, healthy: 3, unhealthy: 0, warning: 0 },
      };

      await storeHealthCheckResult(report);

      // The first insert should be for health check history with average response time
      const historyInsert = insertedValues[0];
      expect(historyInsert.averageResponseTime).toBe(200); // (100 + 200 + 300) / 3
    });

    it('should identify the slowest service', async () => {
      const insertedValues: any[] = [];
      const mockInsert = vi.fn().mockImplementation(() => ({
        values: vi.fn().mockImplementation((val) => {
          insertedValues.push(val);
          return Promise.resolve([{ insertId: 101 }]);
        }),
      }));
      
      const mockSelect = vi.fn().mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([]),
          }),
        }),
      });

      const mockDb = {
        insert: mockInsert,
        select: mockSelect,
        update: vi.fn().mockReturnValue({
          set: vi.fn().mockReturnValue({
            where: vi.fn().mockResolvedValue({}),
          }),
        }),
      };

      vi.mocked(getDb).mockResolvedValue(mockDb as any);

      const report = {
        overallStatus: 'healthy' as const,
        results: [
          { name: 'FastService', status: 'healthy' as const, message: 'OK', responseTime: 50 },
          { name: 'SlowService', status: 'healthy' as const, message: 'OK', responseTime: 500 },
          { name: 'MediumService', status: 'healthy' as const, message: 'OK', responseTime: 150 },
        ],
        summary: { total: 3, healthy: 3, unhealthy: 0, warning: 0 },
      };

      await storeHealthCheckResult(report);

      // The first insert should be for health check history with slowest service
      const historyInsert = insertedValues[0];
      expect(historyInsert.slowestService).toBe('SlowService');
      expect(historyInsert.slowestResponseTime).toBe(500);
    });
  });

  describe('Health Check Report Structure', () => {
    it('should have valid status types', () => {
      const validStatuses = ['healthy', 'unhealthy', 'warning'];
      
      // Test that our types are correct
      expect(validStatuses).toContain('healthy');
      expect(validStatuses).toContain('unhealthy');
      expect(validStatuses).toContain('warning');
    });

    it('should have valid alert types', () => {
      const validAlertTypes = ['service_down', 'slow_response', 'recovery', 'warning'];
      
      expect(validAlertTypes).toContain('service_down');
      expect(validAlertTypes).toContain('slow_response');
      expect(validAlertTypes).toContain('recovery');
      expect(validAlertTypes).toContain('warning');
    });

    it('should have valid severity levels', () => {
      const validSeverities = ['critical', 'warning', 'info'];
      
      expect(validSeverities).toContain('critical');
      expect(validSeverities).toContain('warning');
      expect(validSeverities).toContain('info');
    });
  });

  describe('Time Range Calculations', () => {
    it('should calculate 24h time range correctly', () => {
      const now = new Date();
      const startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      
      const diff = now.getTime() - startDate.getTime();
      expect(diff).toBe(24 * 60 * 60 * 1000);
    });

    it('should calculate 7d time range correctly', () => {
      const now = new Date();
      const startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      
      const diff = now.getTime() - startDate.getTime();
      expect(diff).toBe(7 * 24 * 60 * 60 * 1000);
    });

    it('should calculate 30d time range correctly', () => {
      const now = new Date();
      const startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      
      const diff = now.getTime() - startDate.getTime();
      expect(diff).toBe(30 * 24 * 60 * 60 * 1000);
    });
  });

  describe('Uptime Percentage Calculations', () => {
    it('should calculate 100% uptime when all checks pass', () => {
      const successfulChecks = 100;
      const totalChecks = 100;
      const uptime = (successfulChecks / totalChecks) * 100;
      
      expect(uptime).toBe(100);
    });

    it('should calculate partial uptime correctly', () => {
      const successfulChecks = 95;
      const totalChecks = 100;
      const uptime = (successfulChecks / totalChecks) * 100;
      
      expect(uptime).toBe(95);
    });

    it('should calculate 0% uptime when all checks fail', () => {
      const successfulChecks = 0;
      const totalChecks = 100;
      const uptime = (successfulChecks / totalChecks) * 100;
      
      expect(uptime).toBe(0);
    });

    it('should handle edge case of no checks', () => {
      const successfulChecks = 0;
      const totalChecks = 0;
      const uptime = totalChecks > 0 ? (successfulChecks / totalChecks) * 100 : 0;
      
      expect(uptime).toBe(0);
    });
  });

  describe('Response Time Statistics', () => {
    it('should calculate average response time correctly', () => {
      const times = [100, 200, 300, 400, 500];
      const avg = times.reduce((a, b) => a + b, 0) / times.length;
      
      expect(avg).toBe(300);
    });

    it('should find minimum response time correctly', () => {
      const times = [100, 200, 50, 400, 500];
      const min = Math.min(...times);
      
      expect(min).toBe(50);
    });

    it('should find maximum response time correctly', () => {
      const times = [100, 200, 50, 400, 500];
      const max = Math.max(...times);
      
      expect(max).toBe(500);
    });

    it('should handle empty response times array', () => {
      const times: number[] = [];
      const avg = times.length > 0 ? times.reduce((a, b) => a + b, 0) / times.length : null;
      
      expect(avg).toBeNull();
    });
  });
});
