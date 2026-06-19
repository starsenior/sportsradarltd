/**
 * Tracking URL utilities
 * Generate tracking URLs for different carriers
 */

/**
 * Generate tracking URL based on carrier and tracking number
 * 
 * @param carrier - Carrier name from Veeqo
 * @param trackingNumber - Tracking number
 * @returns Tracking URL or null if carrier not supported
 */
export function generateTrackingUrl(carrier: string, trackingNumber: string): string | null {
  if (!carrier || !trackingNumber) {
    return null;
  }

  const carrierLower = carrier.toLowerCase();

  // UPS
  if (carrierLower.includes('ups')) {
    return `https://www.ups.com/track?tracknum=${encodeURIComponent(trackingNumber)}`;
  }

  // USPS
  if (carrierLower.includes('usps') || carrierLower.includes('postal')) {
    return `https://tools.usps.com/go/TrackConfirmAction?tLabels=${encodeURIComponent(trackingNumber)}`;
  }

  // FedEx
  if (carrierLower.includes('fedex')) {
    return `https://www.fedex.com/fedextrack/?trknbr=${encodeURIComponent(trackingNumber)}`;
  }

  // DHL
  if (carrierLower.includes('dhl')) {
    return `https://www.dhl.com/en/express/tracking.html?AWB=${encodeURIComponent(trackingNumber)}`;
  }

  // Default: return null if carrier not recognized
  return null;
}

/**
 * Normalize carrier name for display
 * 
 * @param carrier - Raw carrier name from Veeqo
 * @returns Normalized carrier name
 */
export function normalizeCarrierName(carrier: string): string {
  if (!carrier) {
    return 'Carrier';
  }

  const carrierLower = carrier.toLowerCase();

  if (carrierLower.includes('ups')) {
    return 'UPS';
  }

  if (carrierLower.includes('usps') || carrierLower.includes('postal')) {
    return 'USPS';
  }

  if (carrierLower.includes('fedex')) {
    return 'FedEx';
  }

  if (carrierLower.includes('dhl')) {
    return 'DHL';
  }

  // Return original if not recognized
  return carrier;
}
