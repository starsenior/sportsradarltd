/**
 * Quick test to verify UPS and USPS transit time APIs
 */
import 'dotenv/config';

const UPS_BASE_URL = "https://onlinetools.ups.com/api";
const UPS_AUTH_URL = "https://onlinetools.ups.com/security/v1/oauth/token";
const USPS_OAUTH_URL = "https://apis.usps.com/oauth2/v3/token";
const USPS_SERVICE_STANDARDS_URL = "https://apis.usps.com/service-standards/v3";

// Test UPS Transit Time
async function testUPSTransitTime() {
  console.log("\n=== Testing UPS Transit Time API ===\n");
  
  const clientId = process.env.UPS_CLIENT_ID;
  const clientSecret = process.env.UPS_CLIENT_SECRET;
  
  if (!clientId || !clientSecret) {
    console.log("❌ UPS credentials not found in environment");
    return;
  }
  
  console.log("✓ UPS credentials found");
  
  try {
    // Get OAuth token
    const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
    const tokenResponse = await fetch(UPS_AUTH_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${credentials}`,
      },
      body: "grant_type=client_credentials",
    });
    
    if (!tokenResponse.ok) {
      console.log("❌ UPS OAuth failed:", await tokenResponse.text());
      return;
    }
    
    const tokenData = await tokenResponse.json();
    console.log("✓ UPS OAuth token obtained");
    
    // Test Time in Transit API
    const originZip = "34446"; // Homosassa, FL (Sports Radar warehouse)
    const destinationZip = "90210"; // Beverly Hills, CA
    
    const today = new Date();
    const shipDate = new Date(today);
    shipDate.setDate(shipDate.getDate() + 1);
    const shipDateStr = shipDate.toISOString().split("T")[0].replace(/-/g, "");
    
    const requestBody = {
      originCountryCode: "US",
      originPostalCode: originZip,
      destinationCountryCode: "US",
      destinationPostalCode: destinationZip,
      weight: "5",
      weightUnitOfMeasure: "LBS",
      shipDate: shipDateStr,
      shipTime: "1000",
      residentialIndicator: "01",
      numberOfPackages: "1",
    };
    
    const transitResponse = await fetch(`${UPS_BASE_URL}/timeintransit/v1/estvdelivery`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tokenData.access_token}`,
        transId: `transit-test-${Date.now()}`,
        transactionSrc: "SportsRadarLtd",
      },
      body: JSON.stringify(requestBody),
    });
    
    if (!transitResponse.ok) {
      console.log("❌ UPS Time in Transit API failed:", await transitResponse.text());
      return;
    }
    
    const transitData = await transitResponse.json();
    console.log("✓ UPS Time in Transit API response received");
    
    // Parse and display transit times
    const services = transitData.emsResponse?.services || [];
    if (services.length > 0) {
      console.log(`\n📦 UPS Transit Times from ${originZip} to ${destinationZip}:`);
      console.log("-".repeat(60));
      for (const service of services.slice(0, 5)) {
        const days = service.businessTransitDays || service.deliveryDayOfWeek;
        const date = service.deliveryDate;
        console.log(`  ${service.serviceLevelDescription || service.serviceCode}: ${days} business days (Est. ${date || 'N/A'})`);
      }
    } else {
      console.log("⚠️ No transit services returned");
      console.log("Raw response:", JSON.stringify(transitData, null, 2).slice(0, 500));
    }
    
  } catch (error) {
    console.log("❌ UPS API error:", error.message);
  }
}

// Test USPS Transit Time
async function testUSPSTransitTime() {
  console.log("\n=== Testing USPS Service Standards API ===\n");
  
  const consumerKey = process.env.USPS_CONSUMER_KEY;
  const consumerSecret = process.env.USPS_CONSUMER_SECRET;
  
  if (!consumerKey || !consumerSecret) {
    console.log("❌ USPS credentials not found in environment");
    return;
  }
  
  console.log("✓ USPS credentials found");
  
  try {
    // Get OAuth token
    const tokenResponse = await fetch(USPS_OAUTH_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_id: consumerKey,
        client_secret: consumerSecret,
        grant_type: "client_credentials",
      }),
    });
    
    if (!tokenResponse.ok) {
      console.log("❌ USPS OAuth failed:", await tokenResponse.text());
      return;
    }
    
    const tokenData = await tokenResponse.json();
    console.log("✓ USPS OAuth token obtained");
    
    // Test Service Standards API
    const originZip = "34446"; // Homosassa, FL
    const destinationZip = "90210"; // Beverly Hills, CA
    const mailClass = "PRIORITY_MAIL";
    
    const params = new URLSearchParams({
      originZIPCode: originZip,
      destinationZIPCode: destinationZip,
      mailClass: mailClass,
      destinationType: "STREET",
    });
    
    const standardsResponse = await fetch(`${USPS_SERVICE_STANDARDS_URL}/estimates?${params.toString()}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        "Content-Type": "application/json",
      },
    });
    
    if (!standardsResponse.ok) {
      console.log("❌ USPS Service Standards API failed:", await standardsResponse.text());
      return;
    }
    
    const standardsData = await standardsResponse.json();
    console.log("✓ USPS Service Standards API response received");
    
    // Parse and display transit times
    if (Array.isArray(standardsData) && standardsData.length > 0) {
      console.log(`\n📬 USPS Transit Times from ${originZip} to ${destinationZip}:`);
      console.log("-".repeat(60));
      for (const estimate of standardsData) {
        const days = estimate.serviceStandard;
        const deliveryDate = estimate.delivery?.scheduledDeliveryDate;
        console.log(`  ${estimate.mailClass}: ${days} business days (Est. ${deliveryDate || 'N/A'})`);
      }
    } else {
      console.log("⚠️ No service standards returned");
      console.log("Raw response:", JSON.stringify(standardsData, null, 2).slice(0, 500));
    }
    
  } catch (error) {
    console.log("❌ USPS API error:", error.message);
  }
}

// Run tests
console.log("🚀 Testing Carrier Transit Time APIs");
console.log("=".repeat(60));

await testUPSTransitTime();
await testUSPSTransitTime();

console.log("\n" + "=".repeat(60));
console.log("✅ Transit time API tests complete");
