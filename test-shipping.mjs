import { getAllShippingRates } from "./server/shipping-rates.js";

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
    {
      weight: 0.5,
      length: 6,
      width: 4,
      height: 2,
    }
  ],
};

console.log("Testing shipping rates with request:", JSON.stringify(testRequest, null, 2));

try {
  const rates = await getAllShippingRates(testRequest, 659.97);
  console.log("\n✅ SUCCESS - Got rates:", JSON.stringify(rates, null, 2));
} catch (error) {
  console.error("\n❌ ERROR:", error.message);
  console.error("Stack:", error.stack);
}
