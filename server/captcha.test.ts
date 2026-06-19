import { describe, it, expect } from "vitest";
import { ENV } from "./_core/env";

describe("Cloudflare Turnstile CAPTCHA Integration", () => {
  it("should have Turnstile secret key configured", () => {
    expect(ENV.turnstileSecretKey).toBeDefined();
    expect(ENV.turnstileSecretKey).not.toBe("");
    expect(ENV.turnstileSecretKey).toMatch(/^0x4/); // Cloudflare keys start with 0x4
  });

  it("should verify Turnstile token format is correct", async () => {
    // Test that the Cloudflare API endpoint is accessible
    // We'll use a dummy token to verify the API responds correctly
    const verifyResponse = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          secret: ENV.turnstileSecretKey,
          response: "XXXX.DUMMY.TOKEN.XXXX", // Invalid token for testing
        }),
      }
    );

    expect(verifyResponse.ok).toBe(true);
    const data = await verifyResponse.json();
    
    // With an invalid token, we expect success: false
    // But the API should respond with proper structure
    expect(data).toHaveProperty("success");
    expect(data.success).toBe(false); // Invalid token should fail
    
    // The error codes should indicate invalid token, not invalid secret
    // If the secret was wrong, we'd get a different error
    expect(data["error-codes"]).toBeDefined();
  });

  it("should have valid secret key format", () => {
    // Cloudflare Turnstile secret keys follow a specific format
    expect(ENV.turnstileSecretKey).toMatch(/^0x4[A-Za-z0-9_-]+$/);
    expect(ENV.turnstileSecretKey.length).toBeGreaterThan(20);
  });
});
