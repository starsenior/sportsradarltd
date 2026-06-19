/**
 * Health Dashboard Router
 * Provides endpoints for the Health Status Dashboard with persistent history tracking
 */

import { router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import { getDb } from "./db";
import { 
  healthCheckHistory, 
  serviceResponseTimes, 
  healthAlerts, 
  uptimeRecords 
} from "../drizzle/schema";
import { eq, desc, gte, lte, and, sql } from "drizzle-orm";

// Admin-only procedure
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'admin') {
    throw new Error('Unauthorized: Admin access required');
  }
  return next({ ctx });
});

/**
 * Store health check results in the database
 */
export async function storeHealthCheckResult(report: {
  overallStatus: 'healthy' | 'unhealthy' | 'warning';
  results: Array<{
    name: string;
    status: 'healthy' | 'unhealthy' | 'warning';
    message: string;
    responseTime?: number;
  }>;
  summary: {
    total: number;
    healthy: number;
    unhealthy: number;
    warning: number;
  };
}) {
  const db = await getDb();
  if (!db) return null;

  try {
    // Calculate average and find slowest service
    const responseTimes = report.results
      .filter(r => r.responseTime !== undefined)
      .map(r => r.responseTime!);
    
    const avgResponseTime = responseTimes.length > 0
      ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
      : null;
    
    const slowest = report.results
      .filter(r => r.responseTime !== undefined)
      .sort((a, b) => (b.responseTime || 0) - (a.responseTime || 0))[0];

    // Insert health check history
    const [insertResult] = await db.insert(healthCheckHistory).values({
      overallStatus: report.overallStatus,
      totalServices: report.summary.total,
      healthyCount: report.summary.healthy,
      unhealthyCount: report.summary.unhealthy,
      warningCount: report.summary.warning,
      averageResponseTime: avgResponseTime,
      slowestService: slowest?.name || null,
      slowestResponseTime: slowest?.responseTime || null,
    });

    const healthCheckId = insertResult.insertId;

    // Insert individual service response times
    for (const result of report.results) {
      await db.insert(serviceResponseTimes).values({
        serviceName: result.name,
        status: result.status,
        responseTime: result.responseTime || null,
        message: result.message,
        healthCheckId,
      });
    }

    // Update daily uptime records
    const today = new Date().toISOString().split('T')[0];
    for (const result of report.results) {
      const existingRecord = await db.select()
        .from(uptimeRecords)
        .where(and(
          eq(uptimeRecords.date, today),
          eq(uptimeRecords.serviceName, result.name)
        ))
        .limit(1);

      if (existingRecord.length > 0) {
        const record = existingRecord[0];
        const newTotalChecks = record.totalChecks + 1;
        const newSuccessfulChecks = record.successfulChecks + (result.status === 'healthy' ? 1 : 0);
        const newFailedChecks = record.failedChecks + (result.status === 'unhealthy' ? 1 : 0);
        const newUptimePercentage = (newSuccessfulChecks / newTotalChecks) * 100;
        
        // Update response time stats
        const currentAvg = record.averageResponseTime || 0;
        const newAvg = result.responseTime 
          ? Math.round((currentAvg * record.totalChecks + result.responseTime) / newTotalChecks)
          : currentAvg;
        const newMin = result.responseTime 
          ? Math.min(record.minResponseTime || Infinity, result.responseTime)
          : record.minResponseTime;
        const newMax = result.responseTime 
          ? Math.max(record.maxResponseTime || 0, result.responseTime)
          : record.maxResponseTime;

        await db.update(uptimeRecords)
          .set({
            totalChecks: newTotalChecks,
            successfulChecks: newSuccessfulChecks,
            failedChecks: newFailedChecks,
            uptimePercentage: newUptimePercentage.toFixed(2),
            averageResponseTime: newAvg,
            minResponseTime: newMin === Infinity ? null : newMin,
            maxResponseTime: newMax,
          })
          .where(eq(uptimeRecords.id, record.id));
      } else {
        // Create new record for today
        await db.insert(uptimeRecords).values({
          date: today,
          serviceName: result.name,
          totalChecks: 1,
          successfulChecks: result.status === 'healthy' ? 1 : 0,
          failedChecks: result.status === 'unhealthy' ? 1 : 0,
          uptimePercentage: result.status === 'healthy' ? '100.00' : '0.00',
          averageResponseTime: result.responseTime || null,
          minResponseTime: result.responseTime || null,
          maxResponseTime: result.responseTime || null,
        });
      }
    }

    // Create alerts for unhealthy services
    for (const result of report.results) {
      if (result.status === 'unhealthy') {
        await db.insert(healthAlerts).values({
          alertType: 'service_down',
          serviceName: result.name,
          severity: 'critical',
          title: `${result.name} Service Down`,
          message: result.message,
          details: JSON.stringify({ responseTime: result.responseTime }),
        });
      } else if (result.status === 'warning') {
        await db.insert(healthAlerts).values({
          alertType: 'warning',
          serviceName: result.name,
          severity: 'warning',
          title: `${result.name} Warning`,
          message: result.message,
          details: JSON.stringify({ responseTime: result.responseTime }),
        });
      }
    }

    return healthCheckId;
  } catch (error) {
    console.error('Failed to store health check result:', error);
    return null;
  }
}

export const healthDashboardRouter = router({
  /**
   * Get health check history with pagination
   */
  getHistory: adminProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(50),
      offset: z.number().min(0).default(0),
      timeRange: z.enum(['24h', '7d', '30d', 'all']).default('24h'),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error('Database connection not available');

      // Calculate time filter
      let startDate: Date | null = null;
      const now = new Date();
      switch (input.timeRange) {
        case '24h':
          startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
          break;
        case '7d':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case '30d':
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          break;
      }

      const whereClause = startDate 
        ? gte(healthCheckHistory.timestamp, startDate)
        : undefined;

      const [history, countResult] = await Promise.all([
        db.select()
          .from(healthCheckHistory)
          .where(whereClause)
          .orderBy(desc(healthCheckHistory.timestamp))
          .limit(input.limit)
          .offset(input.offset),
        db.select({ count: sql<number>`count(*)` })
          .from(healthCheckHistory)
          .where(whereClause),
      ]);

      return {
        history,
        total: countResult[0]?.count || 0,
        hasMore: (input.offset + input.limit) < (countResult[0]?.count || 0),
      };
    }),

  /**
   * Get response time trends for a specific service
   */
  getResponseTimeTrends: adminProcedure
    .input(z.object({
      serviceName: z.string().optional(),
      timeRange: z.enum(['24h', '7d', '30d']).default('24h'),
      groupBy: z.enum(['hour', 'day']).default('hour'),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error('Database connection not available');

      // Calculate time filter
      const now = new Date();
      let startDate: Date;
      switch (input.timeRange) {
        case '24h':
          startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
          break;
        case '7d':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case '30d':
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          break;
      }

      const whereConditions = [gte(serviceResponseTimes.timestamp, startDate)];
      if (input.serviceName) {
        whereConditions.push(eq(serviceResponseTimes.serviceName, input.serviceName));
      }

      // Get raw data and aggregate in JS for better compatibility
      const rawData = await db.select({
        serviceName: serviceResponseTimes.serviceName,
        responseTime: serviceResponseTimes.responseTime,
        status: serviceResponseTimes.status,
        timestamp: serviceResponseTimes.timestamp,
      })
        .from(serviceResponseTimes)
        .where(and(...whereConditions))
        .orderBy(serviceResponseTimes.timestamp);

      // Group data by time period
      const grouped: Record<string, Record<string, { times: number[], statuses: string[] }>> = {};
      
      for (const row of rawData) {
        const date = new Date(row.timestamp);
        let key: string;
        if (input.groupBy === 'hour') {
          key = `${date.toISOString().split('T')[0]} ${date.getHours().toString().padStart(2, '0')}:00`;
        } else {
          key = date.toISOString().split('T')[0];
        }

        if (!grouped[key]) grouped[key] = {};
        if (!grouped[key][row.serviceName]) {
          grouped[key][row.serviceName] = { times: [], statuses: [] };
        }
        
        if (row.responseTime !== null) {
          grouped[key][row.serviceName].times.push(row.responseTime);
        }
        grouped[key][row.serviceName].statuses.push(row.status);
      }

      // Transform to chart-friendly format
      const trends = Object.entries(grouped).map(([period, services]) => ({
        period,
        services: Object.entries(services).map(([name, data]) => ({
          name,
          avgResponseTime: data.times.length > 0 
            ? Math.round(data.times.reduce((a, b) => a + b, 0) / data.times.length)
            : null,
          minResponseTime: data.times.length > 0 ? Math.min(...data.times) : null,
          maxResponseTime: data.times.length > 0 ? Math.max(...data.times) : null,
          healthyCount: data.statuses.filter(s => s === 'healthy').length,
          unhealthyCount: data.statuses.filter(s => s === 'unhealthy').length,
          warningCount: data.statuses.filter(s => s === 'warning').length,
        })),
      })).sort((a, b) => a.period.localeCompare(b.period));

      return trends;
    }),

  /**
   * Get uptime statistics
   */
  getUptimeStats: adminProcedure
    .input(z.object({
      timeRange: z.enum(['24h', '7d', '30d']).default('7d'),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error('Database connection not available');

      // Calculate date range
      const now = new Date();
      let startDate: string;
      switch (input.timeRange) {
        case '24h':
          startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
          break;
        case '7d':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
          break;
        case '30d':
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
          break;
      }

      const records = await db.select()
        .from(uptimeRecords)
        .where(gte(uptimeRecords.date, startDate))
        .orderBy(uptimeRecords.date);

      // Aggregate by service
      const serviceStats: Record<string, {
        totalChecks: number;
        successfulChecks: number;
        failedChecks: number;
        responseTimes: number[];
        dailyUptime: { date: string; uptime: number }[];
      }> = {};

      for (const record of records) {
        if (!serviceStats[record.serviceName]) {
          serviceStats[record.serviceName] = {
            totalChecks: 0,
            successfulChecks: 0,
            failedChecks: 0,
            responseTimes: [],
            dailyUptime: [],
          };
        }
        
        const stats = serviceStats[record.serviceName];
        stats.totalChecks += record.totalChecks;
        stats.successfulChecks += record.successfulChecks;
        stats.failedChecks += record.failedChecks;
        if (record.averageResponseTime) {
          stats.responseTimes.push(record.averageResponseTime);
        }
        stats.dailyUptime.push({
          date: record.date,
          uptime: parseFloat(record.uptimePercentage || '0'),
        });
      }

      // Calculate overall stats per service
      const services = Object.entries(serviceStats).map(([name, stats]) => ({
        name,
        totalChecks: stats.totalChecks,
        successfulChecks: stats.successfulChecks,
        failedChecks: stats.failedChecks,
        uptimePercentage: stats.totalChecks > 0 
          ? ((stats.successfulChecks / stats.totalChecks) * 100).toFixed(2)
          : '0.00',
        avgResponseTime: stats.responseTimes.length > 0
          ? Math.round(stats.responseTimes.reduce((a, b) => a + b, 0) / stats.responseTimes.length)
          : null,
        dailyUptime: stats.dailyUptime,
      }));

      // Calculate overall system uptime
      const totalChecks = services.reduce((sum, s) => sum + s.totalChecks, 0);
      const totalSuccessful = services.reduce((sum, s) => sum + s.successfulChecks, 0);
      const overallUptime = totalChecks > 0 
        ? ((totalSuccessful / totalChecks) * 100).toFixed(2)
        : '0.00';

      return {
        services,
        overallUptime,
        totalChecks,
        totalSuccessful,
        totalFailed: totalChecks - totalSuccessful,
      };
    }),

  /**
   * Get alert history
   */
  getAlerts: adminProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(50),
      offset: z.number().min(0).default(0),
      severity: z.enum(['all', 'critical', 'warning', 'info']).default('all'),
      acknowledged: z.enum(['all', 'yes', 'no']).default('all'),
      timeRange: z.enum(['24h', '7d', '30d', 'all']).default('7d'),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error('Database connection not available');

      // Build where conditions
      const conditions = [];
      
      // Time filter
      if (input.timeRange !== 'all') {
        const now = new Date();
        let startDate: Date;
        switch (input.timeRange) {
          case '24h':
            startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
            break;
          case '7d':
            startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            break;
          case '30d':
            startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            break;
        }
        conditions.push(gte(healthAlerts.timestamp, startDate!));
      }

      // Severity filter
      if (input.severity !== 'all') {
        conditions.push(eq(healthAlerts.severity, input.severity));
      }

      // Acknowledged filter
      if (input.acknowledged !== 'all') {
        conditions.push(eq(healthAlerts.acknowledged, input.acknowledged === 'yes'));
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const [alerts, countResult] = await Promise.all([
        db.select()
          .from(healthAlerts)
          .where(whereClause)
          .orderBy(desc(healthAlerts.timestamp))
          .limit(input.limit)
          .offset(input.offset),
        db.select({ count: sql<number>`count(*)` })
          .from(healthAlerts)
          .where(whereClause),
      ]);

      return {
        alerts,
        total: countResult[0]?.count || 0,
        hasMore: (input.offset + input.limit) < (countResult[0]?.count || 0),
      };
    }),

  /**
   * Acknowledge an alert
   */
  acknowledgeAlert: adminProcedure
    .input(z.object({
      alertId: z.number(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error('Database connection not available');

      await db.update(healthAlerts)
        .set({
          acknowledged: true,
          acknowledgedBy: ctx.user.id,
          acknowledgedAt: new Date(),
        })
        .where(eq(healthAlerts.id, input.alertId));

      return { success: true };
    }),

  /**
   * Resolve an alert
   */
  resolveAlert: adminProcedure
    .input(z.object({
      alertId: z.number(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error('Database connection not available');

      await db.update(healthAlerts)
        .set({
          resolvedAt: new Date(),
        })
        .where(eq(healthAlerts.id, input.alertId));

      return { success: true };
    }),

  /**
   * Get dashboard summary
   */
  getDashboardSummary: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new Error('Database connection not available');

    const now = new Date();
    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    // Get latest health check
    const latestCheck = await db.select()
      .from(healthCheckHistory)
      .orderBy(desc(healthCheckHistory.timestamp))
      .limit(1);

    // Get 24h stats
    const last24hChecks = await db.select()
      .from(healthCheckHistory)
      .where(gte(healthCheckHistory.timestamp, last24h));

    // Calculate 24h uptime
    const healthyChecks = last24hChecks.filter(c => c.overallStatus === 'healthy').length;
    const uptime24h = last24hChecks.length > 0 
      ? ((healthyChecks / last24hChecks.length) * 100).toFixed(2)
      : '0.00';

    // Get unacknowledged alerts count
    const unacknowledgedAlerts = await db.select({ count: sql<number>`count(*)` })
      .from(healthAlerts)
      .where(eq(healthAlerts.acknowledged, false));

    // Get recent alerts (last 5)
    const recentAlerts = await db.select()
      .from(healthAlerts)
      .orderBy(desc(healthAlerts.timestamp))
      .limit(5);

    // Calculate average response time over last 24h
    const avgResponseTime = last24hChecks.length > 0
      ? Math.round(
          last24hChecks
            .filter(c => c.averageResponseTime !== null)
            .reduce((sum, c) => sum + (c.averageResponseTime || 0), 0) / 
          last24hChecks.filter(c => c.averageResponseTime !== null).length
        )
      : null;

    return {
      currentStatus: latestCheck[0]?.overallStatus || 'unknown',
      lastCheckTime: latestCheck[0]?.timestamp || null,
      uptime24h,
      totalChecks24h: last24hChecks.length,
      unacknowledgedAlerts: unacknowledgedAlerts[0]?.count || 0,
      recentAlerts,
      avgResponseTime,
      healthyServices: latestCheck[0]?.healthyCount || 0,
      unhealthyServices: latestCheck[0]?.unhealthyCount || 0,
      warningServices: latestCheck[0]?.warningCount || 0,
    };
  }),

  /**
   * Get service list with current status
   */
  getServiceList: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new Error('Database connection not available');

    // Get the latest response time for each service
    const latestCheck = await db.select()
      .from(healthCheckHistory)
      .orderBy(desc(healthCheckHistory.timestamp))
      .limit(1);

    if (latestCheck.length === 0) {
      return [];
    }

    const services = await db.select()
      .from(serviceResponseTimes)
      .where(eq(serviceResponseTimes.healthCheckId, latestCheck[0].id));

    return services.map(s => ({
      name: s.serviceName,
      status: s.status,
      responseTime: s.responseTime,
      message: s.message,
      lastChecked: s.timestamp,
    }));
  }),
});
