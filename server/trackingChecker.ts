import { ENV } from "./_core/env";

const env = ENV;

// UPS API Configuration
const UPS_BASE_URL = "https://onlinetools.ups.com/api";
const UPS_AUTH_URL = "https://onlinetools.ups.com/security/v1/oauth/token";

// USPS API Configuration
const USPS_OAUTH_URL = "https://apis.usps.com/oauth2/v3/token";
const USPS_TRACKING_URL = "https://apis.usps.com/tracking/v3/tracking";

// FedEx API Configuration - Use sandbox URL from environment or default to production
const FEDEX_BASE_URL = ENV.fedexApiUrl || "https://apis.fedex.com";
const FEDEX_AUTH_URL = `${ENV.fedexApiUrl || "https://apis.fedex.com"}/oauth/token`;

// DHL API Configuration
const DHL_TRACKING_URL = "https://api-eu.dhl.com/track/shipments";

// Token caches
let upsTokenCache: { token: string; expiresAt: number } | null = null;
let uspsTokenCache: { token: string; expiresAt: number } | null = null;
let fedexTokenCache: { token: string; expiresAt: number } | null = null;

export interface TrackingStatus {
  delivered: boolean;
  deliveredDate?: Date;
  status: string;
  statusDescription?: string;
  location?: string;
  error?: string;
  events?: TrackingEvent[];
}

export interface TrackingEvent {
  timestamp: Date;
  status: string;
  description: string;
  location?: string;
}

/**
 * Check tracking status for any carrier
 * Returns delivery status and date if delivered
 */
export async function checkTrackingStatus(
  trackingNumber: string,
  carrier: string
): Promise<TrackingStatus> {
  try {
    const carrierLower = carrier.toLowerCase();

    if (carrierLower.includes("ups")) {
      return await checkUPSTrackingStatus(trackingNumber);
    } else if (carrierLower.includes("usps")) {
      return await checkUSPSTrackingStatus(trackingNumber);
    } else if (carrierLower.includes("fedex")) {
      return await checkFedExTrackingStatus(trackingNumber);
    } else if (carrierLower.includes("dhl")) {
      return await checkDHLTrackingStatus(trackingNumber);
    } else {
      return {
        delivered: false,
        status: "unknown",
        error: `Unsupported carrier: ${carrier}`,
      };
    }
  } catch (error) {
    console.error(`[trackingChecker] Error checking ${carrier} tracking:`, error);
    return {
      delivered: false,
      status: "error",
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

// ============================================
// UPS Tracking Implementation
// ============================================

async function getUPSToken(): Promise<string> {
  if (upsTokenCache && upsTokenCache.expiresAt > Date.now()) {
    return upsTokenCache.token;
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

  const data = await response.json();

  upsTokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 300) * 1000,
  };

  return data.access_token;
}

async function checkUPSTrackingStatus(trackingNumber: string): Promise<TrackingStatus> {
  try {
    const token = await getUPSToken();

    const response = await fetch(
      `${UPS_BASE_URL}/track/v1/details/${trackingNumber}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          transId: `track-${Date.now()}`,
          transactionSrc: "SportsRadarLtd",
        },
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error("[UPS Tracking] API error:", error);
      return {
        delivered: false,
        status: "error",
        error: `UPS API error: ${response.status}`,
      };
    }

    const data = await response.json();
    const shipment = data.trackResponse?.shipment?.[0];
    
    if (!shipment) {
      return {
        delivered: false,
        status: "not_found",
        error: "Shipment not found",
      };
    }

    const pkg = shipment.package?.[0];
    const currentStatus = pkg?.currentStatus;
    const statusCode = currentStatus?.code;
    const statusDescription = currentStatus?.description || "In Transit";

    // UPS status codes for delivered: "011", "D", "FS"
    const isDelivered = 
      statusCode === "011" || 
      statusCode === "D" || 
      statusCode === "FS" ||
      statusDescription.toLowerCase().includes("delivered");

    let deliveredDate: Date | undefined;
    if (isDelivered) {
      // Try to get delivery date from various sources
      if (pkg?.deliveryDate?.[0]?.date) {
        deliveredDate = new Date(pkg.deliveryDate[0].date);
      } else if (pkg?.deliveryTime?.endTime) {
        deliveredDate = new Date(pkg.deliveryTime.endTime);
      }
    }

    // Extract tracking events
    const events: TrackingEvent[] = [];
    if (pkg?.activity) {
      for (const activity of pkg.activity) {
        events.push({
          timestamp: new Date(activity.date + " " + (activity.time || "00:00:00")),
          status: activity.status?.code || "",
          description: activity.status?.description || "",
          location: activity.location?.address?.city,
        });
      }
    }

    return {
      delivered: isDelivered,
      deliveredDate,
      status: statusCode || "unknown",
      statusDescription,
      location: currentStatus?.location?.address?.city,
      events,
    };
  } catch (error) {
    console.error("[checkUPSTrackingStatus] Error:", error);
    return {
      delivered: false,
      status: "error",
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

// ============================================
// USPS Tracking Implementation
// ============================================

async function getUSPSToken(): Promise<string> {
  if (uspsTokenCache && uspsTokenCache.expiresAt > Date.now()) {
    return uspsTokenCache.token;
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
    const error = await response.text();
    throw new Error(`USPS OAuth failed: ${error}`);
  }

  const data = await response.json();

  uspsTokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + (parseInt(data.expires_in) - 1800) * 1000,
  };

  return data.access_token;
}

async function checkUSPSTrackingStatus(trackingNumber: string): Promise<TrackingStatus> {
  try {
    const token = await getUSPSToken();

    const response = await fetch(
      `${USPS_TRACKING_URL}/${trackingNumber}?expand=DETAIL`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error("[USPS Tracking] API error:", error);
      return {
        delivered: false,
        status: "error",
        error: `USPS API error: ${response.status}`,
      };
    }

    const data = await response.json();
    
    // USPS v3 API response structure
    const trackingInfo = data;
    
    if (!trackingInfo || trackingInfo.error) {
      return {
        delivered: false,
        status: "not_found",
        error: trackingInfo?.error?.message || "Tracking info not found",
      };
    }

    const statusCategory = trackingInfo.statusCategory || "";
    const statusSummary = trackingInfo.status || "";
    
    // Check for delivered status
    const isDelivered = 
      statusCategory.toLowerCase() === "delivered" ||
      statusSummary.toLowerCase().includes("delivered");

    let deliveredDate: Date | undefined;
    if (isDelivered && trackingInfo.actualDeliveryDate) {
      deliveredDate = new Date(trackingInfo.actualDeliveryDate);
    }

    // Extract tracking events
    const events: TrackingEvent[] = [];
    if (trackingInfo.trackingEvents) {
      for (const event of trackingInfo.trackingEvents) {
        events.push({
          timestamp: new Date(event.eventTimestamp || event.eventDate),
          status: event.eventType || "",
          description: event.eventDescription || event.event || "",
          location: event.eventCity ? `${event.eventCity}, ${event.eventState}` : undefined,
        });
      }
    }

    return {
      delivered: isDelivered,
      deliveredDate,
      status: statusCategory || "unknown",
      statusDescription: statusSummary,
      location: trackingInfo.destinationCity,
      events,
    };
  } catch (error) {
    console.error("[checkUSPSTrackingStatus] Error:", error);
    return {
      delivered: false,
      status: "error",
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

// ============================================
// FedEx Tracking Implementation
// ============================================

async function getFedExToken(): Promise<string> {
  if (fedexTokenCache && fedexTokenCache.expiresAt > Date.now()) {
    return fedexTokenCache.token;
  }

  // FedEx credentials from environment (using new variable names)
  const fedexApiKey = env.fedexApiKey || process.env.FEDEX_API_KEY || "";
  const fedexSecretKey = env.fedexSecretKey || process.env.FEDEX_SECRET_KEY || "";

  if (!fedexApiKey || !fedexSecretKey) {
    throw new Error("FedEx API credentials not configured");
  }

  const response = await fetch(FEDEX_AUTH_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: fedexApiKey,
      client_secret: fedexSecretKey,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`FedEx OAuth failed: ${error}`);
  }

  const data = await response.json();

  fedexTokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 300) * 1000,
  };

  return data.access_token;
}

async function checkFedExTrackingStatus(trackingNumber: string): Promise<TrackingStatus> {
  try {
    const token = await getFedExToken();

    const response = await fetch(`${FEDEX_BASE_URL}/track/v1/trackingnumbers`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "x-customer-transaction-id": `track-${Date.now()}`,
      },
      body: JSON.stringify({
        includeDetailedScans: true,
        trackingInfo: [
          {
            trackingNumberInfo: {
              trackingNumber: trackingNumber,
            },
          },
        ],
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error("[FedEx Tracking] API error:", error);
      return {
        delivered: false,
        status: "error",
        error: `FedEx API error: ${response.status}`,
      };
    }

    const data = await response.json();
    
    const trackResult = data.output?.completeTrackResults?.[0]?.trackResults?.[0];
    
    if (!trackResult) {
      return {
        delivered: false,
        status: "not_found",
        error: "Tracking info not found",
      };
    }

    const latestStatus = trackResult.latestStatusDetail;
    const statusCode = latestStatus?.code || "";
    const statusDescription = latestStatus?.statusByLocale || latestStatus?.description || "In Transit";

    // FedEx delivered status codes: "DL" (Delivered)
    const isDelivered = 
      statusCode === "DL" ||
      statusDescription.toLowerCase().includes("delivered");

    let deliveredDate: Date | undefined;
    if (isDelivered) {
      // Look for actual delivery date in dateAndTimes array
      const deliveryDateInfo = trackResult.dateAndTimes?.find(
        (dt: any) => dt.type === "ACTUAL_DELIVERY"
      );
      if (deliveryDateInfo?.dateTime) {
        deliveredDate = new Date(deliveryDateInfo.dateTime);
      }
    }

    // Extract tracking events
    const events: TrackingEvent[] = [];
    if (trackResult.scanEvents) {
      for (const event of trackResult.scanEvents) {
        events.push({
          timestamp: new Date(event.date),
          status: event.eventType || "",
          description: event.eventDescription || "",
          location: event.scanLocation?.city,
        });
      }
    }

    return {
      delivered: isDelivered,
      deliveredDate,
      status: statusCode || "unknown",
      statusDescription,
      location: latestStatus?.scanLocation?.city,
      events,
    };
  } catch (error) {
    console.error("[checkFedExTrackingStatus] Error:", error);
    
    // If credentials not configured, return specific error
    if (error instanceof Error && error.message.includes("credentials not configured")) {
      return {
        delivered: false,
        status: "not_configured",
        error: "FedEx tracking API credentials not configured. Please add FEDEX_CLIENT_ID and FEDEX_CLIENT_SECRET.",
      };
    }
    
    return {
      delivered: false,
      status: "error",
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

// ============================================
// DHL Tracking Implementation
// ============================================

async function checkDHLTrackingStatus(trackingNumber: string): Promise<TrackingStatus> {
  try {
    // DHL API key from environment
    const dhlApiKey = (env as any).dhlApiKey || process.env.DHL_API_KEY || "";

    if (!dhlApiKey) {
      return {
        delivered: false,
        status: "not_configured",
        error: "DHL tracking API key not configured. Please add DHL_API_KEY.",
      };
    }

    const response = await fetch(
      `${DHL_TRACKING_URL}?trackingNumber=${encodeURIComponent(trackingNumber)}`,
      {
        method: "GET",
        headers: {
          "DHL-API-Key": dhlApiKey,
          "Accept": "application/json",
        },
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error("[DHL Tracking] API error:", error);
      
      if (response.status === 404) {
        return {
          delivered: false,
          status: "not_found",
          error: "Shipment not found",
        };
      }
      
      return {
        delivered: false,
        status: "error",
        error: `DHL API error: ${response.status}`,
      };
    }

    const data = await response.json();
    
    const shipment = data.shipments?.[0];
    
    if (!shipment) {
      return {
        delivered: false,
        status: "not_found",
        error: "Shipment not found",
      };
    }

    const status = shipment.status;
    const statusCode = status?.statusCode || "";
    const statusDescription = status?.status || status?.description || "In Transit";

    // DHL delivered status codes
    const isDelivered = 
      statusCode.toLowerCase() === "delivered" ||
      statusDescription.toLowerCase().includes("delivered");

    let deliveredDate: Date | undefined;
    if (isDelivered && status?.timestamp) {
      deliveredDate = new Date(status.timestamp);
    }

    // Extract tracking events
    const events: TrackingEvent[] = [];
    if (shipment.events) {
      for (const event of shipment.events) {
        events.push({
          timestamp: new Date(event.timestamp),
          status: event.statusCode || "",
          description: event.status || event.description || "",
          location: event.location?.address?.addressLocality,
        });
      }
    }

    return {
      delivered: isDelivered,
      deliveredDate,
      status: statusCode || "unknown",
      statusDescription,
      location: status?.location?.address?.addressLocality,
      events,
    };
  } catch (error) {
    console.error("[checkDHLTrackingStatus] Error:", error);
    return {
      delivered: false,
      status: "error",
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Get detailed tracking information for display
 * Returns full tracking history with events
 */
export async function getDetailedTracking(
  trackingNumber: string,
  carrier: string
): Promise<TrackingStatus> {
  return checkTrackingStatus(trackingNumber, carrier);
}
