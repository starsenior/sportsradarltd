import { describe, it, expect } from "vitest";

const DHL_TRACKING_URL = "https://api-eu.dhl.com/track/shipments";

describe("DHL Tracking API", () => {
  it("should authenticate with DHL API using the provided API key", async () => {
    const dhlApiKey = process.env.DHL_API_KEY;
    
    // Verify API key is configured
    expect(dhlApiKey).toBeDefined();
    expect(dhlApiKey).not.toBe("");
    
    console.log("DHL API Key length:", dhlApiKey?.length);
    console.log("DHL API Key prefix:", dhlApiKey?.substring(0, 8) + "...");
    
    // Test API connectivity with a sample tracking number
    // Using a test tracking number - DHL will return 404 for invalid numbers but 401 for bad auth
    const response = await fetch(
      `${DHL_TRACKING_URL}?trackingNumber=1234567890`,
      {
        method: "GET",
        headers: {
          "DHL-API-Key": dhlApiKey!,
          "Accept": "application/json",
        },
      }
    );
    
    console.log("DHL API Response Status:", response.status);
    console.log("DHL API Response Headers:", Object.fromEntries(response.headers.entries()));
    
    const responseText = await response.text();
    console.log("DHL API Response Body:", responseText);
    
    // If we get 401, the API key is invalid or not yet activated
    if (response.status === 401) {
      console.log("❌ DHL API returned 401 Unauthorized");
      console.log("Possible reasons:");
      console.log("  1. API key not yet activated (app status 'In Progress')");
      console.log("  2. API key is incorrect");
      console.log("  3. Rate limit reached (250 requests/day)");
    }
    
    // For now, just log the result - we expect it might fail until app is activated
    expect(response.status).not.toBe(401);
  });

  it("should test with DHL demo tracking number", async () => {
    const dhlApiKey = process.env.DHL_API_KEY;
    
    // Try with a known DHL Express tracking number format (10 digits)
    // This is a sample format - real numbers would be needed for actual tracking
    const response = await fetch(
      `${DHL_TRACKING_URL}?trackingNumber=7777777770`,
      {
        method: "GET",
        headers: {
          "DHL-API-Key": dhlApiKey!,
          "Accept": "application/json",
        },
      }
    );
    
    console.log("DHL Demo Test - Status:", response.status);
    
    if (response.status === 200) {
      const data = await response.json();
      console.log("✅ DHL API working! Response:", JSON.stringify(data, null, 2));
    } else if (response.status === 404) {
      console.log("✅ DHL API key is valid - tracking number not found (expected)");
    } else {
      const text = await response.text();
      console.log("Response:", text);
    }
    
    // Should not be 401 (unauthorized)
    expect(response.status).not.toBe(401);
  });
});
