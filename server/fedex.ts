/**
 * FedEx API Integration Module
 * Handles OAuth authentication, rate quotes, tracking, and shipping labels
 */

import { ENV } from "./_core/env";

// FedEx API configuration
const FEDEX_API_URL = ENV.fedexApiUrl || "https://apis-sandbox.fedex.com";

// Token cache for OAuth
let cachedToken: { token: string; expiresAt: number } | null = null;

/**
 * Get OAuth access token from FedEx
 * Tokens are cached until expiration
 */
export async function getFedExToken(): Promise<string> {
  // Check if we have a valid cached token
  if (cachedToken && Date.now() < cachedToken.expiresAt - 60000) {
    return cachedToken.token;
  }

  const response = await fetch(`${FEDEX_API_URL}/oauth/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: ENV.fedexApiKey,
      client_secret: ENV.fedexSecretKey,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("FedEx OAuth error:", errorText);
    throw new Error(`FedEx authentication failed: ${response.status}`);
  }

  const data = await response.json();
  
  // Cache the token (expires_in is in seconds)
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in * 1000),
  };

  return data.access_token;
}

/**
 * FedEx Address interface
 */
export interface FedExAddress {
  streetLines: string[];
  city: string;
  stateOrProvinceCode: string;
  postalCode: string;
  countryCode: string;
  residential?: boolean;
}

/**
 * FedEx Package interface
 */
export interface FedExPackage {
  weight: {
    value: number;
    units: "LB" | "KG";
  };
  dimensions?: {
    length: number;
    width: number;
    height: number;
    units: "IN" | "CM";
  };
}

/**
 * FedEx Rate Quote Result
 */
export interface FedExRateResult {
  serviceType: string;
  serviceName: string;
  totalCharge: number;
  currency: string;
  transitDays: number;
  deliveryDate?: string;
  deliveryDayOfWeek?: string;
}

/**
 * Get shipping rates from FedEx
 */
export async function getFedExRates(
  shipper: FedExAddress,
  recipient: FedExAddress,
  packages: FedExPackage[],
  shipDate?: string
): Promise<FedExRateResult[]> {
  const token = await getFedExToken();
  
  // Determine which account to use based on destination
  const accountNumber = recipient.countryCode === "CA" 
    ? ENV.fedexAccountNumberCanada 
    : ENV.fedexAccountNumber;

  const requestBody = {
    accountNumber: {
      value: accountNumber,
    },
    requestedShipment: {
      shipper: {
        address: shipper,
      },
      recipient: {
        address: recipient,
      },
      shipDateStamp: shipDate || new Date().toISOString().split("T")[0],
      pickupType: "DROPOFF_AT_FEDEX_LOCATION",
      rateRequestType: ["ACCOUNT", "LIST"],
      requestedPackageLineItems: packages.map((pkg, index) => ({
        groupPackageCount: 1,
        weight: pkg.weight,
        dimensions: pkg.dimensions,
        sequenceNumber: index + 1,
      })),
    },
  };

  const response = await fetch(`${FEDEX_API_URL}/rate/v1/rates/quotes`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
      "X-locale": "en_US",
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("FedEx Rate API error:", errorText);
    throw new Error(`FedEx rate request failed: ${response.status}`);
  }

  const data = await response.json();
  
  // Parse the rate results
  const rates: FedExRateResult[] = [];
  
  if (data.output?.rateReplyDetails) {
    for (const detail of data.output.rateReplyDetails) {
      const ratedShipmentDetails = detail.ratedShipmentDetails?.[0];
      if (ratedShipmentDetails) {
        rates.push({
          serviceType: detail.serviceType,
          serviceName: getServiceName(detail.serviceType),
          totalCharge: ratedShipmentDetails.totalNetCharge || ratedShipmentDetails.totalNetFedExCharge || 0,
          currency: ratedShipmentDetails.currency || "USD",
          transitDays: detail.commit?.transitDays?.days || 0,
          deliveryDate: detail.commit?.dateDetail?.dayFormat,
          deliveryDayOfWeek: detail.commit?.dateDetail?.dayOfWeek,
        });
      }
    }
  }

  return rates.sort((a, b) => a.totalCharge - b.totalCharge);
}

/**
 * FedEx Tracking Result
 */
export interface FedExTrackingResult {
  trackingNumber: string;
  status: string;
  statusDescription: string;
  estimatedDelivery?: string;
  actualDelivery?: string;
  signedBy?: string;
  events: FedExTrackingEvent[];
  shipDate?: string;
  serviceType?: string;
  weight?: string;
  origin?: {
    city: string;
    state: string;
    country: string;
  };
  destination?: {
    city: string;
    state: string;
    country: string;
  };
}

export interface FedExTrackingEvent {
  timestamp: string;
  status: string;
  description: string;
  location?: {
    city: string;
    state: string;
    country: string;
  };
}

/**
 * Track a FedEx shipment
 */
export async function trackFedExShipment(trackingNumber: string): Promise<FedExTrackingResult> {
  const token = await getFedExToken();

  const requestBody = {
    includeDetailedScans: true,
    trackingInfo: [
      {
        trackingNumberInfo: {
          trackingNumber: trackingNumber,
        },
      },
    ],
  };

  const response = await fetch(`${FEDEX_API_URL}/track/v1/trackingnumbers`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
      "X-locale": "en_US",
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("FedEx Track API error:", errorText);
    throw new Error(`FedEx tracking request failed: ${response.status}`);
  }

  const data = await response.json();
  
  // Parse tracking result
  const trackResult = data.output?.completeTrackResults?.[0]?.trackResults?.[0];
  
  if (!trackResult) {
    throw new Error("No tracking information found");
  }

  // Check for errors
  if (trackResult.error) {
    throw new Error(trackResult.error.message || "Tracking error");
  }

  const latestStatus = trackResult.latestStatusDetail;
  const dateAndTimes = trackResult.dateAndTimes || [];
  const scanEvents = trackResult.scanEvents || [];

  // Find estimated and actual delivery dates
  const estimatedDelivery = dateAndTimes.find((d: any) => d.type === "ESTIMATED_DELIVERY")?.dateTime;
  const actualDelivery = dateAndTimes.find((d: any) => d.type === "ACTUAL_DELIVERY")?.dateTime;
  const shipDate = dateAndTimes.find((d: any) => d.type === "SHIP")?.dateTime;

  // Parse events
  const events: FedExTrackingEvent[] = scanEvents.map((event: any) => ({
    timestamp: event.date,
    status: event.eventType,
    description: event.eventDescription || event.derivedStatus,
    location: event.scanLocation ? {
      city: event.scanLocation.city,
      state: event.scanLocation.stateOrProvinceCode,
      country: event.scanLocation.countryCode,
    } : undefined,
  }));

  return {
    trackingNumber,
    status: latestStatus?.code || "UNKNOWN",
    statusDescription: latestStatus?.description || "Status unknown",
    estimatedDelivery,
    actualDelivery,
    signedBy: trackResult.deliveryDetails?.receivedByName,
    events,
    shipDate,
    serviceType: trackResult.serviceDetail?.type,
    weight: trackResult.packageDetails?.weightAndDimensions?.weight?.[0]?.value 
      ? `${trackResult.packageDetails.weightAndDimensions.weight[0].value} ${trackResult.packageDetails.weightAndDimensions.weight[0].units}`
      : undefined,
    origin: trackResult.originLocation?.locationContactAndAddress?.address ? {
      city: trackResult.originLocation.locationContactAndAddress.address.city,
      state: trackResult.originLocation.locationContactAndAddress.address.stateOrProvinceCode,
      country: trackResult.originLocation.locationContactAndAddress.address.countryCode,
    } : undefined,
    destination: trackResult.destinationLocation?.locationContactAndAddress?.address ? {
      city: trackResult.destinationLocation.locationContactAndAddress.address.city,
      state: trackResult.destinationLocation.locationContactAndAddress.address.stateOrProvinceCode,
      country: trackResult.destinationLocation.locationContactAndAddress.address.countryCode,
    } : undefined,
  };
}

/**
 * FedEx Shipping Label Request
 */
export interface FedExShipmentRequest {
  shipper: {
    contact: {
      personName: string;
      phoneNumber: string;
      companyName?: string;
    };
    address: FedExAddress;
  };
  recipient: {
    contact: {
      personName: string;
      phoneNumber: string;
      companyName?: string;
    };
    address: FedExAddress;
  };
  packages: FedExPackage[];
  serviceType: string;
  labelFormat?: "PDF" | "PNG" | "ZPLII";
  shipDate?: string;
  reference?: string;
}

/**
 * FedEx Shipping Label Result
 */
export interface FedExShipmentResult {
  trackingNumber: string;
  labelData: string; // Base64 encoded
  labelFormat: string;
  totalCharge: number;
  currency: string;
}

/**
 * Create a FedEx shipment and get shipping label
 */
export async function createFedExShipment(request: FedExShipmentRequest): Promise<FedExShipmentResult> {
  const token = await getFedExToken();
  
  // Determine which account to use based on destination
  const accountNumber = request.recipient.address.countryCode === "CA" 
    ? ENV.fedexAccountNumberCanada 
    : ENV.fedexAccountNumber;

  const requestBody = {
    labelResponseOptions: "LABEL",
    requestedShipment: {
      shipper: request.shipper,
      recipients: [request.recipient],
      shipDatestamp: request.shipDate || new Date().toISOString().split("T")[0],
      serviceType: request.serviceType,
      packagingType: "YOUR_PACKAGING",
      pickupType: "DROPOFF_AT_FEDEX_LOCATION",
      blockInsightVisibility: false,
      shippingChargesPayment: {
        paymentType: "SENDER",
        payor: {
          responsibleParty: {
            accountNumber: {
              value: accountNumber,
            },
          },
        },
      },
      labelSpecification: {
        imageType: request.labelFormat || "PDF",
        labelStockType: "PAPER_4X6",
      },
      requestedPackageLineItems: request.packages.map((pkg, index) => ({
        sequenceNumber: index + 1,
        weight: pkg.weight,
        dimensions: pkg.dimensions,
        customerReferences: request.reference ? [
          {
            customerReferenceType: "CUSTOMER_REFERENCE",
            value: request.reference,
          },
        ] : undefined,
      })),
    },
    accountNumber: {
      value: accountNumber,
    },
  };

  const response = await fetch(`${FEDEX_API_URL}/ship/v1/shipments`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
      "X-locale": "en_US",
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("FedEx Ship API error:", errorText);
    throw new Error(`FedEx shipment creation failed: ${response.status}`);
  }

  const data = await response.json();
  
  const shipmentResult = data.output?.transactionShipments?.[0];
  if (!shipmentResult) {
    throw new Error("No shipment result returned");
  }

  const pieceResponse = shipmentResult.pieceResponses?.[0];
  
  return {
    trackingNumber: pieceResponse?.trackingNumber || shipmentResult.masterTrackingNumber,
    labelData: pieceResponse?.packageDocuments?.[0]?.encodedLabel || "",
    labelFormat: request.labelFormat || "PDF",
    totalCharge: shipmentResult.completedShipmentDetail?.shipmentRating?.shipmentRateDetails?.[0]?.totalNetCharge || 0,
    currency: shipmentResult.completedShipmentDetail?.shipmentRating?.shipmentRateDetails?.[0]?.currency || "USD",
  };
}

/**
 * Validate a FedEx address
 */
export async function validateFedExAddress(address: FedExAddress): Promise<{
  valid: boolean;
  residential?: boolean;
  suggestions?: FedExAddress[];
  messages?: string[];
}> {
  const token = await getFedExToken();

  const requestBody = {
    addressesToValidate: [
      {
        address: address,
      },
    ],
  };

  const response = await fetch(`${FEDEX_API_URL}/address/v1/addresses/resolve`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
      "X-locale": "en_US",
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("FedEx Address Validation error:", errorText);
    throw new Error(`FedEx address validation failed: ${response.status}`);
  }

  const data = await response.json();
  
  const result = data.output?.resolvedAddresses?.[0];
  
  if (!result) {
    return { valid: false, messages: ["Unable to validate address"] };
  }

  const classification = result.classification;
  const resolvedAddress = result.streetLinesToken?.[0];

  return {
    valid: classification !== "UNKNOWN",
    residential: classification === "RESIDENTIAL",
    suggestions: resolvedAddress ? [{
      streetLines: [resolvedAddress],
      city: result.city,
      stateOrProvinceCode: result.stateOrProvinceCode,
      postalCode: result.postalCode,
      countryCode: result.countryCode,
      residential: classification === "RESIDENTIAL",
    }] : undefined,
    messages: result.attributes?.map((attr: any) => attr.value) || [],
  };
}

/**
 * Get human-readable service name from service type code
 */
function getServiceName(serviceType: string): string {
  const serviceNames: Record<string, string> = {
    "FEDEX_GROUND": "FedEx Ground",
    "FEDEX_HOME_DELIVERY": "FedEx Home Delivery",
    "FEDEX_EXPRESS_SAVER": "FedEx Express Saver",
    "FEDEX_2_DAY": "FedEx 2Day",
    "FEDEX_2_DAY_AM": "FedEx 2Day A.M.",
    "STANDARD_OVERNIGHT": "FedEx Standard Overnight",
    "PRIORITY_OVERNIGHT": "FedEx Priority Overnight",
    "FIRST_OVERNIGHT": "FedEx First Overnight",
    "FEDEX_FREIGHT_ECONOMY": "FedEx Freight Economy",
    "FEDEX_FREIGHT_PRIORITY": "FedEx Freight Priority",
    "FEDEX_INTERNATIONAL_ECONOMY": "FedEx International Economy",
    "FEDEX_INTERNATIONAL_PRIORITY": "FedEx International Priority",
    "FEDEX_INTERNATIONAL_FIRST": "FedEx International First",
    "FEDEX_INTERNATIONAL_GROUND": "FedEx International Ground",
    "GROUND_HOME_DELIVERY": "FedEx Ground Home Delivery",
    "SMART_POST": "FedEx SmartPost",
  };
  
  return serviceNames[serviceType] || serviceType.replace(/_/g, " ");
}

/**
 * Get available FedEx service types
 */
export function getFedExServiceTypes(): { code: string; name: string }[] {
  return [
    { code: "FEDEX_GROUND", name: "FedEx Ground" },
    { code: "FEDEX_HOME_DELIVERY", name: "FedEx Home Delivery" },
    { code: "FEDEX_EXPRESS_SAVER", name: "FedEx Express Saver" },
    { code: "FEDEX_2_DAY", name: "FedEx 2Day" },
    { code: "FEDEX_2_DAY_AM", name: "FedEx 2Day A.M." },
    { code: "STANDARD_OVERNIGHT", name: "FedEx Standard Overnight" },
    { code: "PRIORITY_OVERNIGHT", name: "FedEx Priority Overnight" },
    { code: "FIRST_OVERNIGHT", name: "FedEx First Overnight" },
    { code: "FEDEX_INTERNATIONAL_ECONOMY", name: "FedEx International Economy" },
    { code: "FEDEX_INTERNATIONAL_PRIORITY", name: "FedEx International Priority" },
  ];
}

/**
 * Test FedEx API connection
 */
export async function testFedExConnection(): Promise<{ success: boolean; message: string }> {
  try {
    const token = await getFedExToken();
    return {
      success: true,
      message: `FedEx API connection successful. Token obtained.`,
    };
  } catch (error) {
    return {
      success: false,
      message: `FedEx API connection failed: ${error instanceof Error ? error.message : "Unknown error"}`,
    };
  }
}
