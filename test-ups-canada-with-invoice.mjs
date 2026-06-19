import { getUPSRates } from "./server/ups.ts";

const shipFrom = {
  city: "Homosassa",
  stateProvince: "FL",
  postalCode: "34446",
  countryCode: "US",
  addressLine1: "7397 S Suncoast Blvd",
};

const shipTo = {
  city: "Ottawa",
  stateProvince: "ON",
  postalCode: "K1A 0B1",
  countryCode: "CA",
  addressLine1: "1010 Clear Street",
};

const packages = [
  {
    weight: 3,
    length: 12,
    width: 10,
    height: 5,
  },
];

const declaredValue = 319.99;

console.log("Testing UPS international shipping with InvoiceLineTotal...");
console.log("Ship From:", shipFrom);
console.log("Ship To:", shipTo);
console.log("Declared Value:", declaredValue);

try {
  const rates = await getUPSRates(shipFrom, shipTo, packages, declaredValue);
  console.log("\n✅ SUCCESS! Rates received:");
  console.log(JSON.stringify(rates, null, 2));
} catch (error) {
  console.log("\n❌ ERROR:");
  console.error(error.message);
  if (error.cause) {
    console.log("\nCause:");
    console.error(error.cause);
  }
}
