import { ENV } from "./_core/env";

const env = ENV;

const USPS_OAUTH_URL = "https://apis.usps.com/oauth2/v3/token";
const USPS_PRICES_BASE_URL = "https://apis.usps.com/prices/v3";
const USPS_SERVICE_STANDARDS_URL = "https://apis.usps.com/service-standards/v3";

interface USPSTokenResponse {
  access_token: string;
  token_type: string;
  issued_at: string;
  expires_in: string;
  status: string;
  scope: string;
  issuer: string;
  client_id: string;
  application_name: string;
  api_products: string;
  public_key: string;
}

let cachedToken: { token: string; expiresAt: number } | null = null;

/**
 * Get OAuth2 access token for USPS API
 */
export async function getUSPSAccessToken(): Promise<string> {
  // Return cached token if still valid
  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.token;
  }

  const response = await fetch(USPS_OAUTH_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_id: env.uspsConsumerKey,
      client_secret: env.uspsConsumerSecret,
      grant_type: "client_credentials",
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`USPS OAuth failed: ${response.status} - ${errorText}`);
  }

  const data: USPSTokenResponse = await response.json();

  // Cache token (expires in 8 hours, cache for 7.5 hours to be safe)
  const expiresIn = parseInt(data.expires_in) || 28800; // 8 hours default
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + (expiresIn - 1800) * 1000, // Refresh 30 min before expiry
  };

  return data.access_token;
}

interface USPSRateRequest {
  originZIPCode: string;
  destinationZIPCode: string;
  weight: number; // in pounds
  length: number; // in inches
  width: number; // in inches
  height: number; // in inches
  mailClass?: string; // e.g., "PRIORITY", "PRIORITY_MAIL_EXPRESS", "GROUND_ADVANTAGE"
}

interface USPSRateResponse {
  totalBasePrice: number;
  rates: Array<{
    SKU: string;
    description: string;
    priceType: string;
    price: number;
    weight: number;
    dimWeight: number;
    fees: Array<{
      SKU: string;
      description: string;
      price: number;
    }>;
    startDate: string;
    endDate: string;
    mailClass: string;
    zone: string;
    processingCategory: string;
    destinationEntryFacilityType: string;
    rateIndicator: string;
    warnings?: string[];
  }>;
}

/**
 * Get USPS domestic shipping rates
 */
export async function getUSPSDomesticRates(
  request: USPSRateRequest
): Promise<Array<{
  service: string;
  cost: number;
  deliveryDays?: number;
  guaranteed: boolean;
}>> {
  const token = await getUSPSAccessToken();

  // Convert pounds to ounces for USPS API
  const weightOz = request.weight * 16;

  // Determine processing category based on USPS standards
  // For Priority Mail and Express, most packages are NON_MACHINABLE
  // MACHINABLE is primarily for First-Class and very small packages
  const processingCategory = "NON_MACHINABLE";

  const requestBody = {
    originZIPCode: request.originZIPCode,
    destinationZIPCode: request.destinationZIPCode,
    weight: weightOz,
    length: request.length,
    width: request.width,
    height: request.height,
    mailClass: request.mailClass || "PRIORITY_MAIL",
    priceType: "RETAIL",
    mailingDate: new Date().toISOString().split("T")[0],
    // Required fields for USPS v3 API
    destinationEntryFacilityType: "NONE",
    rateIndicator: "DR", // Destination Rate
    processingCategory,
  };

  const response = await fetch(`${USPS_PRICES_BASE_URL}/base-rates/search`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`USPS rate request failed: ${response.status} - ${errorText}`);
  }

  const data: USPSRateResponse = await response.json();

  // Parse response and format rates
  const rates: Array<{
    service: string;
    cost: number;
    deliveryDays?: number;
    guaranteed: boolean;
  }> = [];

  for (const rate of data.rates || []) {
    rates.push({
      service: rate.description || "USPS Service",
      cost: rate.price,
      deliveryDays: undefined, // USPS API doesn't provide delivery estimates in base rates
      guaranteed: rate.mailClass === "PRIORITY_MAIL_EXPRESS",
    });
  }

  return rates;
}

/**
 * Get all available USPS domestic shipping options
 */
/**
 * Get USPS Service Standards (estimated delivery dates)
 * Uses the Service Standards API v3 /estimates endpoint
 */
export async function getUSPSServiceStandards(
  originZip: string,
  destinationZip: string,
  mailClass: string,
  weight?: number,
  acceptanceDate?: string
): Promise<{
  days: number;
  scheduledDeliveryDate?: string;
  effectiveAcceptanceDate?: string;
  cutOffTime?: string;
  serviceStandardMessage?: string;
} | null> {
  try {
    const token = await getUSPSAccessToken();
    
    const params = new URLSearchParams({
      originZIPCode: originZip,
      destinationZIPCode: destinationZip,
      mailClass: mailClass,
      destinationType: "STREET",
    });
    
    if (acceptanceDate) {
      params.append("acceptanceDate", acceptanceDate);
    }
    
    if (weight !== undefined) {
      params.append("weight", weight.toString());
    }

    const response = await fetch(`${USPS_SERVICE_STANDARDS_URL}/estimates?${params.toString()}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`USPS Service Standards request failed: ${response.status} - ${errorText}`);
      return null;
    }

    const data = await response.json();
    
    // The API returns an array, get the first result
    if (Array.isArray(data) && data.length > 0) {
      const estimate = data[0];
      return {
        days: parseInt(estimate.serviceStandard?.trim() || "0", 10),
        scheduledDeliveryDate: estimate.delivery?.scheduledDeliveryDate,
        effectiveAcceptanceDate: estimate.effectiveAcceptanceDate,
        cutOffTime: estimate.cutOffTime,
        serviceStandardMessage: estimate.serviceStandardMessage,
      };
    }
    
    return null;
  } catch (error) {
    console.error("Failed to get USPS service standards:", error);
    return null;
  }
}

export async function getAllUSPSDomesticRates(
  originZip: string,
  destinationZip: string,
  weight: number,
  length: number,
  width: number,
  height: number
): Promise<Array<{
  service: string;
  serviceName: string;
  totalCharge: number;
  currency: string;
  transitDays?: number;
  estimatedDeliveryDate?: string;
}>> {
  const mailClasses = ["PRIORITY_MAIL_EXPRESS", "PRIORITY_MAIL", "USPS_GROUND_ADVANTAGE"];
  const allRates: Array<{
    service: string;
    serviceName: string;
    totalCharge: number;
    currency: string;
    transitDays?: number;
    estimatedDeliveryDate?: string;
  }> = [];

  const request: USPSRateRequest = {
    originZIPCode: originZip,
    destinationZIPCode: destinationZip,
    weight,
    length,
    width,
    height,
  };
  
  // Get today's date for service standards
  const today = new Date().toISOString().split("T")[0];

  for (const mailClass of mailClasses) {
    try {
      const rates = await getUSPSDomesticRates({ ...request, mailClass });
      
      // Get service standards for this mail class
      const serviceStandards = await getUSPSServiceStandards(
        originZip,
        destinationZip,
        mailClass,
        weight,
        today
      );
      
      // Map to expected format
      for (const rate of rates) {
        allRates.push({
          service: rate.service,
          serviceName: rate.service.replace(/_/g, ' '),
          totalCharge: rate.cost,
          currency: "USD",
          transitDays: serviceStandards?.days || rate.deliveryDays,
          estimatedDeliveryDate: serviceStandards?.scheduledDeliveryDate,
        });
      }
    } catch (error) {
      console.error(`Failed to get USPS rates for ${mailClass}:`, error);
      // Continue with other mail classes
    }
  }

  return allRates;
}
