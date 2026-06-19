import { ENV } from "./_core/env";

const env = ENV;

const UPS_BASE_URL = "https://onlinetools.ups.com/api";
const UPS_AUTH_URL = "https://onlinetools.ups.com/security/v1/oauth/token";

interface UPSTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

let cachedToken: { token: string; expiresAt: number } | null = null;

/**
 * Get UPS OAuth2 access token (cached)
 */
async function getUPSToken(): Promise<string> {
  // Return cached token if still valid
  if (cachedToken && cachedToken.expiresAt > Date.now()) {
    return cachedToken.token;
  }

  const credentials = Buffer.from(
    `${env.upsClientId}:${env.upsClientSecret}`
  ).toString("base64");

  const response = await fetch(UPS_AUTH_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${credentials}`,
    },
    body: "grant_type=client_credentials",
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`UPS OAuth failed: ${error}`);
  }

  const data: UPSTokenResponse = await response.json();

  // Cache token (expires in seconds, convert to milliseconds and subtract 5 minutes for safety)
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 300) * 1000,
  };

  return data.access_token;
}

interface Address {
  city: string;
  stateProvince: string;
  postalCode: string;
  countryCode: string;
  addressLine1?: string;
  addressLine2?: string;
  phone?: string;
  email?: string;
}

interface Package {
  weight: number; // in pounds
  length?: number; // in inches
  width?: number; // in inches
  height?: number; // in inches
}

interface ShippingRate {
  service: string;
  serviceName: string;
  totalCharge: number;
  currency: string;
  transitDays?: number;
  estimatedDeliveryDate?: string;
}

/**
 * Get shipping rates from UPS
 */
export async function getUPSRates(
  shipFrom: Address,
  shipTo: Address,
  packages: Package[],
  declaredValue?: number
): Promise<ShippingRate[]> {
  const token = await getUPSToken();

  const requestBody = {
    RateRequest: {
      Request: {
        TransactionReference: {
          CustomerContext: "Rating Request",
        },
      },
      Shipment: {
        Shipper: {
          Name: "Sports Radar Ltd",
          ShipperNumber: env.upsAccountNumber,
          Address: {
            AddressLine: shipFrom.addressLine1 ? [shipFrom.addressLine1] : undefined,
            City: shipFrom.city,
            StateProvinceCode: shipFrom.stateProvince,
            PostalCode: shipFrom.postalCode,
            CountryCode: shipFrom.countryCode,
          },
        },
        ShipTo: {
          Name: "Customer",
          Address: {
            AddressLine: shipTo.addressLine1 ? [shipTo.addressLine1] : undefined,
            City: shipTo.city,
            StateProvinceCode: shipTo.stateProvince,
            PostalCode: shipTo.postalCode,
            CountryCode: shipTo.countryCode,
          },
          // Phone and email required for international shipments
          ...(shipTo.phone ? { Phone: { Number: shipTo.phone } } : {}),
          ...(shipTo.email ? { EMailAddress: shipTo.email } : {}),
        },
        ShipFrom: {
          Name: "Sports Radar Ltd",
          Address: {
            AddressLine: shipFrom.addressLine1 ? [shipFrom.addressLine1] : undefined,
            City: shipFrom.city,
            StateProvinceCode: shipFrom.stateProvince,
            PostalCode: shipFrom.postalCode,
            CountryCode: shipFrom.countryCode,
          },
        },
        Package: packages.map((pkg) => ({
          PackagingType: {
            Code: "02", // Customer Supplied Package
          },
          Dimensions: pkg.length && pkg.width && pkg.height
            ? {
                UnitOfMeasurement: {
                  Code: "IN",
                },
                Length: pkg.length.toString(),
                Width: pkg.width.toString(),
                Height: pkg.height.toString(),
              }
            : undefined,
          PackageWeight: {
            UnitOfMeasurement: {
              Code: "LBS",
            },
            Weight: pkg.weight.toString(),
          },
        })),
        ShipmentRatingOptions: {
          NegotiatedRatesIndicator: "true", // Request negotiated rates
        },
        // Add InvoiceLineTotal for international shipments (required for customs)
        ...(shipTo.countryCode !== "US" && declaredValue ? {
          InvoiceLineTotal: {
            CurrencyCode: "USD",
            MonetaryValue: declaredValue.toFixed(2),
          },
        } : {}),
      },
    },
  };

  const response = await fetch(`${UPS_BASE_URL}/rating/v2409/Shop`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      transId: `rating-${Date.now()}`,
      transactionSrc: "SportsRadarLtd",
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`UPS Rating API failed: ${error}`);
  }

  const data = await response.json();

  // Extract rates from response
  const rates: ShippingRate[] = [];
  
  if (data.RateResponse?.RatedShipment) {
    for (const shipment of data.RateResponse.RatedShipment) {
      const negotiatedCharge = shipment.NegotiatedRateCharges?.TotalCharge;
      const totalCharge = negotiatedCharge || shipment.TotalCharges;
      
      // Extract estimated delivery date from UPS response
      const arrivalInfo = shipment.TimeInTransit?.ServiceSummary?.EstimatedArrival;
      let estimatedDeliveryDate: string | undefined;
      if (arrivalInfo?.Arrival?.Date) {
        // UPS returns date as YYYYMMDD, format it nicely
        const dateStr = arrivalInfo.Arrival.Date;
        if (dateStr.length === 8) {
          const year = dateStr.substring(0, 4);
          const month = dateStr.substring(4, 6);
          const day = dateStr.substring(6, 8);
          const date = new Date(`${year}-${month}-${day}`);
          estimatedDeliveryDate = date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
        }
      }
      
      rates.push({
        service: shipment.Service.Code,
        serviceName: getUPSServiceName(shipment.Service.Code),
        totalCharge: parseFloat(totalCharge.MonetaryValue),
        currency: totalCharge.CurrencyCode,
        transitDays: arrivalInfo?.BusinessDaysInTransit
          ? parseInt(arrivalInfo.BusinessDaysInTransit)
          : undefined,
        estimatedDeliveryDate,
      });
    }
  }

  return rates;
}

/**
 * Get human-readable UPS service name
 */
function getUPSServiceName(code: string): string {
  const serviceNames: Record<string, string> = {
    "01": "UPS Next Day Air",
    "02": "UPS 2nd Day Air",
    "03": "UPS Ground",
    "07": "UPS Worldwide Express",
    "08": "UPS Worldwide Expedited",
    "11": "UPS Standard",
    "12": "UPS 3 Day Select",
    "13": "UPS Next Day Air Saver",
    "14": "UPS Next Day Air Early",
    "54": "UPS Worldwide Express Plus",
    "59": "UPS 2nd Day Air A.M.",
    "65": "UPS Worldwide Saver",
  };
  return serviceNames[code] || `UPS Service ${code}`;
}

interface AddressValidationResult {
  isValid: boolean;
  isAmbiguous: boolean;
  candidates: Address[];
  classification?: {
    code: string;
    description: string;
  };
}

/**
 * Validate address using UPS Address Validation API
 */
export async function validateAddress(
  address: Address
): Promise<AddressValidationResult> {
  const token = await getUPSToken();

  const requestBody = {
    XAVRequest: {
      AddressKeyFormat: {
        AddressLine: address.addressLine1
          ? [address.addressLine1, address.addressLine2].filter(Boolean)
          : undefined,
        PoliticalDivision2: address.city,
        PoliticalDivision1: address.stateProvince,
        PostcodePrimaryLow: address.postalCode,
        CountryCode: address.countryCode,
      },
    },
  };

  const response = await fetch(
    `${UPS_BASE_URL}/addressvalidation/v2/1?regionalrequestindicator=false&maximumcandidatelistsize=5`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        transId: `address-validation-${Date.now()}`,
        transactionSrc: "SportsRadarLtd",
      },
      body: JSON.stringify(requestBody),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`UPS Address Validation API failed: ${error}`);
  }

  const data = await response.json();

  const result: AddressValidationResult = {
    isValid: !!data.XAVResponse?.ValidAddressIndicator,
    isAmbiguous: !!data.XAVResponse?.AmbiguousAddressIndicator,
    candidates: [],
  };

  // Extract address classification
  if (data.XAVResponse?.AddressClassification) {
    result.classification = {
      code: data.XAVResponse.AddressClassification.Code,
      description: data.XAVResponse.AddressClassification.Description,
    };
  }

  // Extract candidate addresses
  if (data.XAVResponse?.Candidate) {
    const candidates = Array.isArray(data.XAVResponse.Candidate)
      ? data.XAVResponse.Candidate
      : [data.XAVResponse.Candidate];

    for (const candidate of candidates) {
      const addr = candidate.AddressKeyFormat;
      result.candidates.push({
        addressLine1: addr.AddressLine?.[0] || "",
        addressLine2: addr.AddressLine?.[1],
        city: addr.PoliticalDivision2 || "",
        stateProvince: addr.PoliticalDivision1 || "",
        postalCode: addr.PostcodePrimaryLow || "",
        countryCode: addr.CountryCode || "",
      });
    }
  }

  return result;
}


interface TransitTimeResult {
  service: string;
  serviceName: string;
  businessDaysInTransit: number;
  estimatedDeliveryDate?: string;
  guaranteed: boolean;
}

/**
 * Get UPS transit time estimates for a destination
 * Uses the Time in Transit API to get accurate delivery estimates
 */
export async function getUPSTransitTime(
  destinationZip: string,
  destinationCountry: string = "US"
): Promise<TransitTimeResult[]> {
  const token = await getUPSToken();
  
  // Origin is Sports Radar Ltd warehouse
  const originZip = "34446"; // Homosassa, FL
  const originCountry = "US";
  
  // Calculate ship date (next business day)
  const today = new Date();
  const shipDate = new Date(today);
  // If after 2 PM or weekend, ship next business day
  if (today.getHours() >= 14 || today.getDay() === 0 || today.getDay() === 6) {
    shipDate.setDate(shipDate.getDate() + 1);
  }
  // Skip weekends
  while (shipDate.getDay() === 0 || shipDate.getDay() === 6) {
    shipDate.setDate(shipDate.getDate() + 1);
  }
  
  const shipDateStr = shipDate.toISOString().split('T')[0].replace(/-/g, '');

  const requestBody = {
    originCountryCode: originCountry,
    originPostalCode: originZip,
    destinationCountryCode: destinationCountry,
    destinationPostalCode: destinationZip,
    weight: "5", // Default weight in lbs
    weightUnitOfMeasure: "LBS",
    shipDate: shipDateStr,
    shipTime: "1000", // 10:00 AM
    residentialIndicator: "01", // Residential
    numberOfPackages: "1",
  };

  try {
    const response = await fetch(`${UPS_BASE_URL}/timeintransit/v1/estvdelivery`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        transId: `transit-${Date.now()}`,
        transactionSrc: "SportsRadarLtd",
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error("UPS Time in Transit API error:", error);
      // Return fallback estimates based on distance
      return getFallbackTransitTimes(destinationZip);
    }

    const data = await response.json();
    const results: TransitTimeResult[] = [];

    if (data.emsResponse?.services) {
      for (const service of data.emsResponse.services) {
        results.push({
          service: service.serviceCode || "",
          serviceName: getUPSServiceName(service.serviceCode || ""),
          businessDaysInTransit: parseInt(service.businessTransitDays) || 0,
          estimatedDeliveryDate: service.deliveryDate,
          guaranteed: service.guaranteedIndicator === "Y",
        });
      }
    }

    // Sort by transit days
    results.sort((a, b) => a.businessDaysInTransit - b.businessDaysInTransit);
    
    return results.length > 0 ? results : getFallbackTransitTimes(destinationZip);
  } catch (error) {
    console.error("UPS Transit Time error:", error);
    return getFallbackTransitTimes(destinationZip);
  }
}

/**
 * Get fallback transit time estimates based on zip code distance
 * Used when UPS API is unavailable
 */
function getFallbackTransitTimes(destinationZip: string): TransitTimeResult[] {
  // Origin: 34446 (Homosassa, FL)
  const originPrefix = 344;
  const destPrefix = parseInt(destinationZip.substring(0, 3));
  
  // Rough distance calculation based on zip code prefix
  let groundDays: number;
  
  // Florida (320-349)
  if (destPrefix >= 320 && destPrefix <= 349) {
    groundDays = 2;
  }
  // Southeast (300-319, 350-399, 290-299)
  else if ((destPrefix >= 300 && destPrefix <= 319) || 
           (destPrefix >= 350 && destPrefix <= 399) ||
           (destPrefix >= 290 && destPrefix <= 299)) {
    groundDays = 3;
  }
  // East Coast (100-199, 200-289)
  else if (destPrefix >= 100 && destPrefix <= 289) {
    groundDays = 4;
  }
  // Midwest (400-499, 500-599, 600-699)
  else if (destPrefix >= 400 && destPrefix <= 699) {
    groundDays = 4;
  }
  // Mountain/Southwest (700-799, 800-899)
  else if (destPrefix >= 700 && destPrefix <= 899) {
    groundDays = 5;
  }
  // West Coast (900-999)
  else if (destPrefix >= 900 && destPrefix <= 999) {
    groundDays = 6;
  }
  // Default
  else {
    groundDays = 5;
  }

  return [
    {
      service: "01",
      serviceName: "UPS Next Day Air",
      businessDaysInTransit: 1,
      guaranteed: true,
    },
    {
      service: "02",
      serviceName: "UPS 2nd Day Air",
      businessDaysInTransit: 2,
      guaranteed: true,
    },
    {
      service: "12",
      serviceName: "UPS 3 Day Select",
      businessDaysInTransit: 3,
      guaranteed: true,
    },
    {
      service: "03",
      serviceName: "UPS Ground",
      businessDaysInTransit: groundDays,
      guaranteed: false,
    },
  ];
}

/**
 * Calculate ship-by date based on requested delivery date and transit time
 */
export function calculateShipByDate(
  requestedDeliveryDate: Date,
  transitDays: number
): Date {
  const shipBy = new Date(requestedDeliveryDate);
  
  // Subtract transit days (business days only)
  let daysToSubtract = transitDays;
  while (daysToSubtract > 0) {
    shipBy.setDate(shipBy.getDate() - 1);
    // Skip weekends
    if (shipBy.getDay() !== 0 && shipBy.getDay() !== 6) {
      daysToSubtract--;
    }
  }
  
  // If ship-by falls on weekend, move to Friday
  if (shipBy.getDay() === 0) {
    shipBy.setDate(shipBy.getDate() - 2);
  } else if (shipBy.getDay() === 6) {
    shipBy.setDate(shipBy.getDate() - 1);
  }
  
  return shipBy;
}
