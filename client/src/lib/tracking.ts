/**
 * UTM Parameter and Referrer Tracking Utility
 * Captures marketing attribution data for analytics
 */

export interface TrackingData {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
  referrer?: string;
}

const TRACKING_STORAGE_KEY = 'srl_tracking_data';
const TRACKING_EXPIRY_DAYS = 30; // Track for 30 days

/**
 * Parse URL parameters and extract UTM values
 */
function parseUTMParameters(): Partial<TrackingData> {
  if (typeof window === 'undefined') return {};
  
  const params = new URLSearchParams(window.location.search);
  
  return {
    utmSource: params.get('utm_source') || undefined,
    utmMedium: params.get('utm_medium') || undefined,
    utmCampaign: params.get('utm_campaign') || undefined,
    utmTerm: params.get('utm_term') || undefined,
    utmContent: params.get('utm_content') || undefined,
  };
}

/**
 * Get referrer information
 * Extracts domain from document.referrer
 */
function getReferrer(): string | undefined {
  if (typeof document === 'undefined' || !document.referrer) return undefined;
  
  try {
    const referrerUrl = new URL(document.referrer);
    const currentUrl = new URL(window.location.href);
    
    // Only track external referrers (not same-site navigation)
    if (referrerUrl.hostname !== currentUrl.hostname) {
      return referrerUrl.hostname;
    }
  } catch (error) {
    console.error('Error parsing referrer:', error);
  }
  
  return undefined;
}

/**
 * Save tracking data to localStorage with expiry
 */
function saveTrackingData(data: TrackingData): void {
  if (typeof window === 'undefined') return;
  
  const expiryDate = new Date();
  expiryDate.setDate(expiryDate.getDate() + TRACKING_EXPIRY_DAYS);
  
  const storageData = {
    ...data,
    expiresAt: expiryDate.toISOString(),
  };
  
  try {
    localStorage.setItem(TRACKING_STORAGE_KEY, JSON.stringify(storageData));
  } catch (error) {
    console.error('Error saving tracking data:', error);
  }
}

/**
 * Load tracking data from localStorage
 * Returns null if expired or not found
 */
function loadTrackingData(): TrackingData | null {
  if (typeof window === 'undefined') return null;
  
  try {
    const stored = localStorage.getItem(TRACKING_STORAGE_KEY);
    if (!stored) return null;
    
    const data = JSON.parse(stored);
    
    // Check if expired
    if (data.expiresAt && new Date(data.expiresAt) < new Date()) {
      localStorage.removeItem(TRACKING_STORAGE_KEY);
      return null;
    }
    
    // Remove expiresAt before returning
    const { expiresAt, ...trackingData } = data;
    return trackingData;
  } catch (error) {
    console.error('Error loading tracking data:', error);
    return null;
  }
}

/**
 * Initialize tracking on page load
 * Call this once when the app loads
 */
export function initializeTracking(): void {
  if (typeof window === 'undefined') return;
  
  // Parse UTM parameters from current URL
  const utmParams = parseUTMParameters();
  
  // Get referrer
  const referrer = getReferrer();
  
  // Check if we have any new tracking data
  const hasNewData = Object.values(utmParams).some(v => v !== undefined) || referrer;
  
  if (hasNewData) {
    // Save new tracking data (overwrites old data)
    const trackingData: TrackingData = {
      ...utmParams,
      referrer,
    };
    
    saveTrackingData(trackingData);
    
    // Clean URL (remove UTM parameters for cleaner user experience)
    if (Object.values(utmParams).some(v => v !== undefined)) {
      const url = new URL(window.location.href);
      url.searchParams.delete('utm_source');
      url.searchParams.delete('utm_medium');
      url.searchParams.delete('utm_campaign');
      url.searchParams.delete('utm_term');
      url.searchParams.delete('utm_content');
      
      // Replace URL without page reload
      window.history.replaceState({}, '', url.toString());
    }
  }
}

/**
 * Get current tracking data
 * Returns stored tracking data or empty object
 */
export function getTrackingData(): TrackingData {
  const stored = loadTrackingData();
  return stored || {};
}

/**
 * Clear tracking data
 * Useful for testing or privacy compliance
 */
export function clearTrackingData(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(TRACKING_STORAGE_KEY);
}

/**
 * Get human-readable source name
 */
export function getSourceDisplayName(source?: string): string {
  if (!source) return 'Direct';
  
  const sourceMap: Record<string, string> = {
    'facebook': 'Facebook',
    'facebook.com': 'Facebook',
    'instagram': 'Instagram',
    'instagram.com': 'Instagram',
    'tiktok': 'TikTok',
    'tiktok.com': 'TikTok',
    'google': 'Google',
    'google.com': 'Google Search',
    'bing': 'Bing',
    'bing.com': 'Bing Search',
    'yahoo': 'Yahoo',
    'yahoo.com': 'Yahoo Search',
    'youtube': 'YouTube',
    'youtube.com': 'YouTube',
    'twitter': 'Twitter/X',
    'twitter.com': 'Twitter/X',
    'x.com': 'Twitter/X',
    't.co': 'Twitter/X',
    'linkedin': 'LinkedIn',
    'linkedin.com': 'LinkedIn',
    'email': 'Email',
    'newsletter': 'Newsletter',
  };
  
  return sourceMap[source.toLowerCase()] || source;
}
