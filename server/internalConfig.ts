/**
 * Internal Configuration - Server-side only
 * Contains sensitive business information that should NOT be exposed to the frontend
 * 
 * This file is for customs forms, international shipping, and other internal business documents only.
 * DO NOT import this file in any client-side code.
 */

export const INTERNAL_BUSINESS_INFO = {
  // Federal Tax ID - ONLY for customs forms and international shipping documents
  // Never display publicly on website or customer-facing documents
  federalTaxId: "59-309-0475",
  
  // EIN format for different document types
  einFormatted: "59-309-0475", // Standard format with dashes
  einNumeric: "593090475", // Numeric only for some customs forms
  
  // Business registration info (if needed for international shipping)
  businessType: "Corporation",
  stateOfIncorporation: "Florida",
};

/**
 * Get Tax ID for customs forms
 * @param format - 'formatted' (59-309-0475) or 'numeric' (593090475)
 */
export function getTaxIdForCustoms(format: 'formatted' | 'numeric' = 'formatted'): string {
  return format === 'numeric' 
    ? INTERNAL_BUSINESS_INFO.einNumeric 
    : INTERNAL_BUSINESS_INFO.einFormatted;
}
