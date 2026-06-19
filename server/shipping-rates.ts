import { getUPSRates } from "./ups";
import { getAllUSPSDomesticRates } from "./usps";
import { getFedExRates, type FedExAddress, type FedExPackage } from "./fedex";
// Flat-rate shipping removed - using only calculated API rates

export interface ShippingRateRequest {
  originZip: string;
  destinationZip: string;
  destinationCountry: string;
  destinationState: string;
  destinationCity: string;
  customerPhone?: string; // Required for international shipments
  customerEmail?: string; // Required for international shipments
  packages: Array<{
    weight: number; // in pounds
    length: number; // in inches
    width: number; // in inches
    height: number; // in inches
  }>;
}

export interface ShippingRateOption {
  carrier: "ups" | "usps" | "fedex";
  service: string;
  serviceName: string;
  cost: number;
  deliveryDays?: number;
  estimatedDeliveryDate?: string; // Estimated delivery date
  guaranteed: boolean;
  insuranceCost: number; // Cost to insure the shipment
}

/**
 * Calculate insurance cost based on declared value
 * UPS charges $0.90 per $100 of declared value (minimum $2.70)
 * USPS charges similar rates
 */
function calculateInsuranceCost(declaredValue: number): number {
  const rate = 0.009; // 0.9% of declared value
  const calculated = declaredValue * rate;
  const minimum = 2.7;
  return Math.max(calculated, minimum);
}

/**
 * Get all available shipping rates from UPS, USPS, and FedEx
 * Note: When there are multiple packages, we use UPS and FedEx as they handle multi-package shipments better
 */
export async function getAllShippingRates(
  request: ShippingRateRequest,
  declaredValue: number
): Promise<ShippingRateOption[]> {
  const allRates: ShippingRateOption[] = [];
  const insuranceCost = calculateInsuranceCost(declaredValue);
  const hasMultiplePackages = request.packages.length > 1;

  // Get UPS rates (always get UPS rates, especially for multiple packages)
  try {
    const upsRates = await getUPSRates(
      {
        city: "Homosassa",
        stateProvince: "FL",
        postalCode: request.originZip,
        countryCode: "US",
        addressLine1: "7397 S Suncoast Blvd",
      },
      {
        city: request.destinationCity,
        stateProvince: request.destinationState,
        postalCode: request.destinationZip,
        countryCode: request.destinationCountry,
        phone: request.customerPhone, // Required for international
        email: request.customerEmail, // Required for international
      },
      request.packages,
      declaredValue // Pass declared value for international customs
    );

    for (const rate of upsRates) {
      // UPS guaranteed services: Next Day Air (01), 2nd Day Air (02), Next Day Air Saver (13), 
      // Next Day Air Early (14), 2nd Day Air A.M. (59), Express services
      // Note: 3 Day Select (12) is NOT a guaranteed service
      const guaranteedServices = ["01", "02", "13", "14", "59"];
      const isGuaranteed = guaranteedServices.includes(rate.service) || 
                           rate.service.includes("EXPRESS") || 
                           rate.service.includes("NEXT_DAY");
      
      // Price adjustments for UPS services (to account for negotiated rates)
      // 2nd Day services: +$25.00
      // Next Day services: +$45.00
      let priceAdjustment = 0;
      if (rate.service === "02" || rate.service === "59") {
        // UPS 2nd Day Air (02) and 2nd Day Air A.M. (59)
        priceAdjustment = 25.00;
      } else if (rate.service === "01" || rate.service === "13" || rate.service === "14") {
        // UPS Next Day Air (01), Next Day Air Saver (13), Next Day Air Early (14)
        priceAdjustment = 45.00;
      }
      
      allRates.push({
        carrier: "ups",
        service: rate.service,
        serviceName: rate.serviceName,
        cost: rate.totalCharge + priceAdjustment,
        deliveryDays: rate.transitDays,
        estimatedDeliveryDate: rate.estimatedDeliveryDate,
        guaranteed: isGuaranteed,
        insuranceCost,
      });
    }
  } catch (error) {
    console.error("Failed to get UPS rates:", error);
    console.error("UPS request was for:", {
      destination: {
        city: request.destinationCity,
        state: request.destinationState,
        zip: request.destinationZip,
        country: request.destinationCountry,
      },
    });
  }

  // Get FedEx rates
  try {
    const fedexShipper: FedExAddress = {
      streetLines: ["7397 S Suncoast Blvd"],
      city: "Homosassa",
      stateOrProvinceCode: "FL",
      postalCode: request.originZip,
      countryCode: "US",
    };

    const fedexRecipient: FedExAddress = {
      streetLines: [""], // Street address not required for rate quotes
      city: request.destinationCity,
      stateOrProvinceCode: request.destinationState,
      postalCode: request.destinationZip,
      countryCode: request.destinationCountry === "USA" ? "US" : request.destinationCountry,
      residential: true, // Assume residential for consumer shipments
    };

    const fedexPackages: FedExPackage[] = request.packages.map(pkg => ({
      weight: {
        value: pkg.weight,
        units: "LB" as const,
      },
      dimensions: {
        length: pkg.length,
        width: pkg.width,
        height: pkg.height,
        units: "IN" as const,
      },
    }));

    const fedexRates = await getFedExRates(fedexShipper, fedexRecipient, fedexPackages);

    for (const rate of fedexRates) {
      // FedEx guaranteed services: Express services, Priority Overnight, Standard Overnight
      const guaranteedServices = [
        "PRIORITY_OVERNIGHT",
        "STANDARD_OVERNIGHT",
        "FIRST_OVERNIGHT",
        "FEDEX_2_DAY",
        "FEDEX_2_DAY_AM",
        "FEDEX_EXPRESS_SAVER",
      ];
      const isGuaranteed = guaranteedServices.includes(rate.serviceType);

      allRates.push({
        carrier: "fedex",
        service: rate.serviceType,
        serviceName: rate.serviceName,
        cost: rate.totalCharge,
        deliveryDays: rate.transitDays,
        estimatedDeliveryDate: rate.deliveryDate,
        guaranteed: isGuaranteed,
        insuranceCost,
      });
    }
  } catch (error) {
    console.error("Failed to get FedEx rates:", error);
  }

  // Get USPS rates (domestic only, single package only)
  // For multiple packages, we use UPS and FedEx as they handle multi-package shipments better
  if (!hasMultiplePackages && (request.destinationCountry === "US" || request.destinationCountry === "USA")) {
    try {
      // USPS requires a single package
      const totalWeight = request.packages.reduce((sum, pkg) => sum + pkg.weight, 0);
      const largestPackage = request.packages.reduce((largest, pkg) => {
        const volume = (pkg.length || 0) * (pkg.width || 0) * (pkg.height || 0);
        const largestVolume = (largest.length || 0) * (largest.width || 0) * (largest.height || 0);
        return volume > largestVolume ? pkg : largest;
      }, request.packages[0]);

      const uspsRates = await getAllUSPSDomesticRates(
        request.originZip,
        request.destinationZip,
        totalWeight,
        largestPackage.length,
        largestPackage.width,
        largestPackage.height
      );

      for (const rate of uspsRates) {
        allRates.push({
          carrier: "usps",
          service: rate.service,
          serviceName: rate.serviceName,
          cost: rate.totalCharge,
          deliveryDays: rate.transitDays,
          estimatedDeliveryDate: rate.estimatedDeliveryDate,
          guaranteed: rate.service.includes("EXPRESS"),
          insuranceCost,
        });
      }
    } catch (error) {
      console.error("Failed to get USPS rates:", error);
    }
  }

  // If no rates from APIs, return error message
  if (allRates.length === 0) {
    console.error("No carrier API rates available for this destination");
    throw new Error("Unable to calculate shipping rates. Please verify the destination address and try again.");
  }

  // Sort by cost (cheapest first)
  allRates.sort((a, b) => a.cost - b.cost);

  return allRates;
}
