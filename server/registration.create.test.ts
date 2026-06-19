import { describe, it, expect } from "vitest";
import { appRouter } from "./routers";

describe("Product Registration Creation", () => {
  it("should create a product registration with new customer account", async () => {
    const caller = appRouter.createCaller({ user: null });
    
    const testData = {
      firstName: "Test",
      lastName: "User",
      email: `testuser${Date.now()}@example.com`,
      phone: "555-1234",
      address: "123 Main St",
      city: "Boston",
      state: "MA",
      zipCode: "02101",
      password: "Pass123!",
      modelNumber: "SR3000",
      serialNumber: null,
      purchaseDate: "2025-11-15",
      purchaseLocation: "Amazon",
      primaryUse: "Law enforcement",
      marketingOptIn: true,
    };
    
    try {
      const result = await caller.registrations.create(testData);
      
      console.log("✅ Registration created successfully!");
      console.log("Result:", result);
      
      expect(result.success).toBe(true);
      expect(result.registrationNumber).toBeDefined();
      expect(result.customerId).toBeDefined();
    } catch (error) {
      console.error("❌ Error creating registration:");
      console.error("Message:", error.message);
      console.error("Stack:", error.stack);
      throw error;
    }
  });
});
