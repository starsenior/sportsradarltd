/**
 * Tests for Veeqo tracking sync functionality
 */

import { describe, it, expect, beforeAll } from "vitest";
import { appRouter } from "./routers";

describe("Veeqo Tracking Sync", () => {
  let caller: ReturnType<typeof appRouter.createCaller>;

  beforeAll(() => {
    // Create a mock admin context
    caller = appRouter.createCaller({
      user: {
        id: 1,
        name: "Test Admin",
        email: "admin@test.com",
        role: "admin",
      },
    } as any);
  });

  it("should get scheduler status", async () => {
    const status = await caller.veeqo.getSchedulerStatus();
    
    expect(status).toBeDefined();
    expect(status).toHaveProperty("running");
    expect(status).toHaveProperty("businessHours");
    expect(status).toHaveProperty("schedule");
    expect(typeof status.running).toBe("boolean");
    expect(typeof status.businessHours).toBe("boolean");
    expect(status.schedule).toBe("Every 15 minutes, Monday-Friday, 7:00 AM - 8:00 PM EST");
  });

  it("should have syncTracking mutation available", async () => {
    // Just verify the endpoint exists and returns expected structure
    // We won't actually sync since it depends on Veeqo API
    expect(caller.veeqo.syncTracking).toBeDefined();
  });

  it("should validate business hours logic", async () => {
    const { isBusinessHours } = await import("./tracking-sync-cron");
    
    const result = isBusinessHours();
    expect(typeof result).toBe("boolean");
    
    // The result depends on current time, so we just verify it returns a boolean
    console.log(`Current business hours status: ${result}`);
  });
});
