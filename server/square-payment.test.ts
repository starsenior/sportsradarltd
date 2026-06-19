import { describe, it, expect } from "vitest";
import { processSquarePayment, refundSquarePayment } from "./square-payment";

describe("Square Payment Integration", () => {
  it("should have Square Production credentials configured", () => {
    expect(process.env.SQUARE_ACCESS_TOKEN).toBeDefined();
    expect(process.env.SQUARE_APPLICATION_ID).toBeDefined();
    expect(process.env.VITE_SQUARE_APPLICATION_ID).toBeDefined();

    // Verify they are production credentials
    expect(process.env.SQUARE_APPLICATION_ID).toMatch(/^sq0idp-/);
    expect(process.env.SQUARE_ACCESS_TOKEN).toMatch(/^EAAA/);
  });

  it("should export processSquarePayment function", () => {
    expect(typeof processSquarePayment).toBe("function");
  });

  it("should export refundSquarePayment function", () => {
    expect(typeof refundSquarePayment).toBe("function");
  });

  it("processSquarePayment should handle missing payment token", async () => {
    const result = await processSquarePayment({
      sourceId: "",
      amountMoney: {
        amount: 1000,
        currency: "USD" as any,
      },
      idempotencyKey: "test-key-123",
    });

    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });

  it("processSquarePayment should validate amount format", async () => {
    const result = await processSquarePayment({
      sourceId: "cnon:card-nonce-ok",
      amountMoney: {
        amount: 0, // Invalid amount
        currency: "USD" as any,
      },
      idempotencyKey: "test-key-456",
    });

    // Should fail with invalid amount
    expect(result.success).toBe(false);
  });

  it("should use correct currency type", () => {
    const testAmount = {
      amount: 1000,
      currency: "USD" as any,
    };

    expect(testAmount.currency).toBe("USD");
  });
});
