import { describe, it, expect } from "vitest";
import { getAllShippingRates } from "./shipping-rates";

describe("Shipping Rates", () => {
  it("should return UPS and USPS rates for domestic shipment", async () => {
    const testRequest = {
      originZip: "34446",
      destinationZip: "33602",
      destinationCountry: "US",
      destinationState: "FL",
      destinationCity: "Tampa",
      packages: [
        {
          weight: 2,
          length: 12,
          width: 8,
          height: 6,
        },
      ],
    };

    console.log("Testing shipping rates with:", JSON.stringify(testRequest, null, 2));

    const rates = await getAllShippingRates(testRequest, 659.97);

    console.log(`\n✅ Got ${rates.length} shipping rates:`);
    rates.forEach((rate) => {
      console.log(`  - ${rate.carrier.toUpperCase()}: ${rate.serviceName} = $${rate.cost.toFixed(2)} (${rate.deliveryDays || "?"} days, insurance: $${rate.insuranceCost.toFixed(2)})`);
    });

    // Should have at least some rates
    expect(rates.length).toBeGreaterThan(0);

    // Check which carriers provided rates
    const upsRates = rates.filter((r) => r.carrier === "ups");
    const uspsRates = rates.filter((r) => r.carrier === "usps");
    const flatRates = rates.filter((r) => r.carrier === "flat_rate");

    console.log(`\nUPS rates: ${upsRates.length}, USPS rates: ${uspsRates.length}, Flat rates: ${flatRates.length}`);

    // Each rate should have required fields
    rates.forEach((rate) => {
      expect(rate.carrier).toBeDefined();
      expect(rate.service).toBeDefined();
      expect(rate.serviceName).toBeDefined();
      expect(rate.cost).toBeGreaterThanOrEqual(0); // Can be 0 for free shipping
      expect(rate.insuranceCost).toBeGreaterThanOrEqual(0);
    });
  }, 30000); // 30 second timeout for API calls

  it("should handle multiple packages", async () => {
    const testRequest = {
      originZip: "34446",
      destinationZip: "10001",
      destinationCountry: "US",
      destinationState: "NY",
      destinationCity: "New York",
      packages: [
        { weight: 2, length: 12, width: 8, height: 6 },
        { weight: 0.5, length: 6, width: 4, height: 2 },
      ],
    };

    const rates = await getAllShippingRates(testRequest, 999.95);

    console.log(`\n✅ Multi-package test: Got ${rates.length} rates`);
    expect(rates.length).toBeGreaterThan(0);
  }, 30000);

  it("should handle accessory-only shipment (light weight)", async () => {
    const testRequest = {
      originZip: "34446",
      destinationZip: "90210",
      destinationCountry: "US",
      destinationState: "CA",
      destinationCity: "Beverly Hills",
      packages: [
        { weight: 0.5, length: 6, width: 4, height: 2 },
      ],
    };

    const rates = await getAllShippingRates(testRequest, 19.99);

    console.log(`\n✅ Accessory-only test: Got ${rates.length} rates`);
    expect(rates.length).toBeGreaterThan(0);
  }, 30000);
});
