/**
 * Fallback flat-rate shipping system
 * Used when real-time carrier APIs are unavailable
 */

export interface FlatRateShippingOption {
  carrier: "flat_rate";
  service: string;
  serviceName: string;
  cost: number;
  deliveryDays?: number;
  guaranteed: boolean;
  insuranceCost: number;
}

/**
 * Calculate flat-rate shipping based on weight and destination
 */
export function getFlatRateShipping(
  totalWeight: number,
  destinationState: string,
  destinationCountry: string,
  orderTotal: number
): FlatRateShippingOption[] {
  const options: FlatRateShippingOption[] = [];
  const insuranceCost = calculateInsurance(orderTotal);

  // Free shipping for orders over $500
  if (orderTotal >= 500) {
    options.push({
      carrier: "flat_rate",
      service: "FREE_SHIPPING",
      serviceName: "Free Standard Shipping",
      cost: 0,
      deliveryDays: 5,
      guaranteed: false,
      insuranceCost: 0,
    });
    return options;
  }

  // Domestic US shipping
  if (destinationCountry === "US" || destinationCountry === "USA") {
    // Standard shipping (5-7 business days)
    let standardCost = 0;
    if (totalWeight <= 1) {
      standardCost = 8.99;
    } else if (totalWeight <= 5) {
      standardCost = 12.99;
    } else if (totalWeight <= 10) {
      standardCost = 18.99;
    } else {
      standardCost = 24.99 + Math.floor((totalWeight - 10) / 5) * 5;
    }

    options.push({
      carrier: "flat_rate",
      service: "STANDARD",
      serviceName: "Standard Shipping (5-7 business days)",
      cost: standardCost,
      deliveryDays: 6,
      guaranteed: false,
      insuranceCost,
    });

    // Expedited shipping (2-3 business days)
    const expeditedCost = standardCost * 1.8;
    options.push({
      carrier: "flat_rate",
      service: "EXPEDITED",
      serviceName: "Expedited Shipping (2-3 business days)",
      cost: Math.round(expeditedCost * 100) / 100,
      deliveryDays: 3,
      guaranteed: false,
      insuranceCost,
    });

    // Express shipping (1-2 business days)
    const expressCost = standardCost * 2.5;
    options.push({
      carrier: "flat_rate",
      service: "EXPRESS",
      serviceName: "Express Shipping (1-2 business days)",
      cost: Math.round(expressCost * 100) / 100,
      deliveryDays: 2,
      guaranteed: true,
      insuranceCost,
    });
  } else {
    // International shipping
    let internationalCost = 0;
    if (totalWeight <= 1) {
      internationalCost = 29.99;
    } else if (totalWeight <= 5) {
      internationalCost = 49.99;
    } else if (totalWeight <= 10) {
      internationalCost = 79.99;
    } else {
      internationalCost = 99.99 + Math.floor((totalWeight - 10) / 5) * 15;
    }

    options.push({
      carrier: "flat_rate",
      service: "INTERNATIONAL",
      serviceName: "International Shipping (7-14 business days)",
      cost: internationalCost,
      deliveryDays: 10,
      guaranteed: false,
      insuranceCost,
    });
  }

  return options;
}

/**
 * Calculate insurance cost based on declared value
 * $0.90 per $100 of declared value (minimum $2.70)
 */
function calculateInsurance(declaredValue: number): number {
  const rate = 0.009; // 0.9% of declared value
  const calculated = declaredValue * rate;
  const minimum = 2.7;
  return Math.max(calculated, minimum);
}
