export const COMPANY_INFO = {
  name: "Sports Radar Ltd",
  tagline: "Professional Speed Measurement Systems",
  website: "https://sportsradarltd.com",
  logo: "https://sportsradarltd.com/sports-radar-logo.png",
  address: {
    street: "7397 S Suncoast Blvd",
    city: "Homosassa",
    county: "Citrus",
    state: "FL",
    stateFullName: "Florida",
    zip: "34446",
    country: "USA"
  },
  // Governing law jurisdiction for contracts
  jurisdiction: {
    state: "Florida",
    county: "Citrus",
  },
  phone: "+1-352-503-6825",
  phoneFormatted: "(352) 503-6825",
  // Centralized email addresses - update here to change everywhere
  emails: {
    info: "info@sportsradarltd.com",
    admin: "admin@sportsradarltd.com",
    support: "support@sportsradarltd.com",
    sales: "sales@sportsradarltd.com",
    rentals: "rentals@sportsradarltd.com",
    noreply: "noreply@sportsradarltd.com",
  },
  // Default email for general inquiries (alias to emails.info)
  email: "info@sportsradarltd.com",
  founded: "1991",
  country: "USA",
  social: {
    facebook: "https://www.facebook.com/sportsradarltd",
    twitter: "https://twitter.com/sportsradarltd",
    instagram: "https://www.instagram.com/sportsradarltd",
    linkedin: "https://www.linkedin.com/company/sports-radar-ltd",
    youtube: "https://www.youtube.com/@sportsradarltd"
  },
  // Email signature/closing
  emailSignature: "From the Sports Radar Team",
};

export const SHIPPING_INFO = {
  freeShippingCategories: ["radar-guns", "kits", "displays"],
  handlingDays: 2, // Default handling time for in-stock items
  defaultHandlingDays: 2, // All in-stock orders have 2 day handling time
  sameDayCutoff: "10:00 AM EST", // Orders placed before this time may ship same day
  expeditedContact: {
    note: "Need it faster? Call or email for expedited processing.",
    phone: "+1-352-503-6825",
    email: "sales@sportsradarltd.com",
  },
  oneDayProcessingNote: "Most 1-day shipping orders process within 24 hours.",
  multiPackageNote: "Items may ship in one box or multiple boxes depending on order size.",
  methods: [
    { id: "ground", name: "Ground Shipping", description: "Free for radar guns and displays" },
  ],
};

export const TAX_RATES: Record<string, number> = {
  FL: 0.06, // Florida 6%
  // Add other states as needed
};

export const REFERRAL_SOURCES = [
  "Google",
  "Facebook",
  "Twitter",
  "TikTok",
  "Instagram",
  "YouTube",
  "Friend/Family",
  "Trade Show",
  "Magazine/Print",
  "Other",
];

export const CATEGORIES = {
  "radar-guns": "Radar Guns",
  "kits": "Complete Kits",
  "displays": "LED Displays",
  "software": "Software",
  "accessories": "Accessories",
};

export const SUBCATEGORIES = {
  power: "Power Adapters",
  cables: "Cables & Connectors",
  cases: "Cases & Storage",
  mounting: "Mounting Equipment",
};
