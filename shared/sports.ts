/**
 * Comprehensive list of sports and applications for radar gun usage
 */

export const SPORTS_CATEGORIES = {
  SPORTS: "Sports Applications",
  NON_SPORTS: "Non-Sports Applications",
  CONSTRUCTION: "Construction & Heavy Equipment",
  TRANSPORTATION: "Transportation & Logistics",
  LAW_ENFORCEMENT: "Law Enforcement & Traffic"
} as const;

export const ALL_SPORTS = [
  // Sports Applications
  "Baseball",
  "Softball",
  "Tennis",
  "Cricket",
  "Ice Hockey",
  "Field Hockey",
  "Soccer/Football",
  "American Football",
  "Lacrosse",
  "Rugby",
  "Golf",
  "Skiing",
  "Track and Field",
  "Ultimate Frisbee",
  "Handball",
  "Wiffle Ball",
  "Motorsports/Auto Racing",
  
  // Non-Sports Applications
  "Law Enforcement Traffic Control",
  "Military Aviation",
  "Traffic Surveys",
  "Industrial Speed Measurement",
  "Agricultural Machinery",
  "Aviation Safety",
  "Military Police",
  "Automated Traffic Enforcement",
  "Vehicle Performance Testing",
  
  // Construction & Heavy Equipment
  "Construction Vehicle Speed",
  "Heavy Machinery Operation",
  
  // Transportation & Logistics
  "Truck Speed Monitoring",
  "Loading Station Speed",
  
  // Law Enforcement & Traffic
  "Speed Trailers and Displays",
  
  // Events & Entertainment
  "Carnivals, Events & Fan Zones"
] as const;

export type Sport = typeof ALL_SPORTS[number];

// Grouped by category for organized display
export const SPORTS_BY_CATEGORY = {
  [SPORTS_CATEGORIES.SPORTS]: [
    "Baseball",
    "Softball",
    "Tennis",
    "Cricket",
    "Ice Hockey",
    "Field Hockey",
    "Soccer/Football",
    "American Football",
    "Lacrosse",
    "Rugby",
    "Golf",
    "Skiing",
    "Track and Field",
    "Ultimate Frisbee",
    "Handball",
    "Wiffle Ball",
    "Motorsports/Auto Racing",
  ],
  [SPORTS_CATEGORIES.NON_SPORTS]: [
    "Law Enforcement Traffic Control",
    "Military Aviation",
    "Traffic Surveys",
    "Industrial Speed Measurement",
    "Agricultural Machinery",
    "Aviation Safety",
    "Military Police",
    "Automated Traffic Enforcement",
    "Vehicle Performance Testing",
  ],
  [SPORTS_CATEGORIES.CONSTRUCTION]: [
    "Construction Vehicle Speed",
    "Heavy Machinery Operation",
  ],
  [SPORTS_CATEGORIES.TRANSPORTATION]: [
    "Truck Speed Monitoring",
    "Loading Station Speed",
  ],
  [SPORTS_CATEGORIES.LAW_ENFORCEMENT]: [
    "Speed Trailers and Displays",
  ],
  "Events & Entertainment": [
    "Carnivals, Events & Fan Zones"
  ]
} as const;
