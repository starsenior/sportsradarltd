export const ENV = {
  jwtSecret: process.env.JWT_SECRET ?? "",
  databaseUrl: process.env.DATABASE_URL ?? "",
  baseUrl: process.env.BASE_URL ?? "",
  isProduction: process.env.NODE_ENV === "production",
  upsClientId: process.env.UPS_CLIENT_ID ?? "",
  upsClientSecret: process.env.UPS_CLIENT_SECRET ?? "",
  upsAccountNumber: process.env.UPS_ACCOUNT_NUMBER ?? "",
  veeqoApiKey: process.env.VEEQO_API_KEY ?? "",
  uspsConsumerKey: process.env.USPS_CONSUMER_KEY ?? "",
  uspsConsumerSecret: process.env.USPS_CONSUMER_SECRET ?? "",
  turnstileSecretKey: process.env.TURNSTILE_SECRET_KEY ?? "",
  cookieSecret: process.env.JWT_SECRET ?? "", // Reuse JWT secret for cookies
  // FedEx API credentials
  fedexApiKey: process.env.FEDEX_API_KEY ?? "",
  fedexSecretKey: process.env.FEDEX_SECRET_KEY ?? "",
  fedexAccountNumber: process.env.FEDEX_ACCOUNT_NUMBER ?? "",
  fedexAccountNumberCanada: process.env.FEDEX_ACCOUNT_NUMBER_CANADA ?? "",
  fedexApiUrl: process.env.FEDEX_API_URL ?? "https://apis-sandbox.fedex.com",
  // DHL API credentials
  dhlApiKey: process.env.DHL_API_KEY ?? "",
  dhlApiSecret: process.env.DHL_API_SECRET ?? "",
};
