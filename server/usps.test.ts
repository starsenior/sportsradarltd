import { describe, it, expect } from "vitest";
import { getUSPSAccessToken } from "./usps";
import { ENV } from "./_core/env";

describe("USPS API Integration", () => {
  it("should have USPS_CONSUMER_KEY environment variable set", () => {
    expect(ENV.uspsConsumerKey).toBeTruthy();
    expect(ENV.uspsConsumerKey.length).toBeGreaterThan(0);
  });

  it("should have USPS_CONSUMER_SECRET environment variable set", () => {
    expect(ENV.uspsConsumerSecret).toBeTruthy();
    expect(ENV.uspsConsumerSecret.length).toBeGreaterThan(0);
  });

  it("should successfully get OAuth2 access token from USPS API", async () => {
    const token = await getUSPSAccessToken();
    
    expect(token).toBeTruthy();
    expect(typeof token).toBe("string");
    expect(token.length).toBeGreaterThan(0);
    
    console.log("✓ USPS OAuth2 token obtained successfully");
    console.log("Token length:", token.length);
  }, 15000); // 15 second timeout for API call
});
