import { getUPSRates } from "./server/ups.ts";

console.log("Testing UPS API with Canadian address (with space in postal code)...");

try {
  const rates = await getUPSRates(
    {
      city: "Homosassa",
      stateProvince: "FL",
      postalCode: "34446",
      countryCode: "US",
      addressLine1: "7397 S Suncoast Blvd",
    },
    {
      city: "Ottawa",
      stateProvince: "ON",
      postalCode: "K1A 0B1",  // With space
      countryCode: "CA",
    },
    [
      {
        weight: 2,
        length: 12,
        width: 12,
        height: 12,
      },
    ]
  );

  console.log("Success! Rates:", JSON.stringify(rates, null, 2));
} catch (error) {
  console.error("Error:", error.message);
}
