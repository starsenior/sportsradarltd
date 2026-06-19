import { storagePut } from "../server/storage.ts";
import { getDb } from "../server/db.ts";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const applications = [
  {
    title: "Speedways & Motorsports",
    slug: "speedways-motorsports",
    excerpt: "Enhance track safety and analyze performance with high-speed radar solutions for professional motorsports.",
    imagePath: "/home/ubuntu/app-speedways.png",
    content: `# Speedways & Motorsports

## Precision Speed Measurement for Racing

Our advanced radar systems provide real-time speed measurement for motorsports applications, helping teams optimize performance and ensure safety on the track.

### Key Applications

- **Lap Time Analysis**: Track vehicle speed at multiple points around the circuit
- **Safety Monitoring**: Ensure drivers maintain safe speeds in pit lanes and caution zones
- **Performance Optimization**: Analyze acceleration, top speed, and braking performance
- **Driver Training**: Help drivers perfect their racing lines and speed management

### Why Choose Our Radar Systems?

- Accurate to ±0.1 MPH even at speeds exceeding 200 MPH
- Weather-resistant design for outdoor track conditions
- Real-time data transmission to pit crews
- Portable and easy to set up at any track location

### Recommended Products

Our SR5000 PRO and SRDL4-5000-KIT systems are ideal for professional racing applications, offering the accuracy and reliability demanded by motorsports teams worldwide.`,
    metaTitle: "Radar Speed Guns for Racing & Motorsports | Sports Radar Ltd",
    metaDescription: "Professional radar speed measurement systems for motorsports, racing tracks, and performance analysis. Accurate to ±0.1 MPH at 200+ MPH speeds.",
    metaKeywords: "motorsports radar, racing speed gun, track speed measurement, lap time analysis, racing performance",
  },
  {
    title: "Warehouse & Industrial Safety",
    slug: "warehouse-industrial-safety",
    excerpt: "Improve operational efficiency and prevent accidents with industrial speed monitoring for forklifts and material handling equipment.",
    imagePath: "/home/ubuntu/app-warehouse.png",
    content: `# Warehouse & Industrial Safety

## Speed Monitoring for Material Handling Equipment

Prevent workplace accidents and improve operational efficiency with our industrial-grade speed monitoring systems designed for warehouses and distribution centers.

### Safety Applications

- **Forklift Speed Control**: Monitor and enforce safe operating speeds in high-traffic areas
- **Loading Dock Safety**: Ensure vehicles approach docks at safe speeds
- **Pedestrian Safety Zones**: Alert operators when speeds exceed limits near walkways
- **Compliance Documentation**: Maintain records for OSHA and insurance requirements

### Key Benefits

- Reduce workplace accidents by up to 60%
- Lower insurance premiums through documented safety measures
- Improve operational efficiency with speed optimization data
- Easy integration with existing safety systems

### Features

- Durable construction for industrial environments
- Wireless connectivity for real-time alerts
- Customizable speed thresholds and warning zones
- Long battery life for continuous operation

### Ideal Products

The SR4000 and SR5000 PRO systems offer the durability and precision needed for demanding industrial applications.`,
    metaTitle: "Industrial Speed Monitoring for Warehouses | Forklift Safety Radar",
    metaDescription: "Industrial radar systems for warehouse safety, forklift speed monitoring, and material handling equipment. Reduce accidents and improve compliance.",
    metaKeywords: "warehouse safety radar, forklift speed monitor, industrial speed control, material handling safety, OSHA compliance",
  },
  {
    title: "HOA Traffic Calming",
    slug: "hoa-traffic-calming",
    excerpt: "Promote safer community streets and reduce speeding with traffic calming radar displays for Homeowner Associations.",
    imagePath: "/home/ubuntu/app-hoa.png",
    content: `# HOA Traffic Calming Solutions

## Make Your Neighborhood Streets Safer

Help your Homeowner Association reduce speeding and create safer streets for families with our community-focused traffic calming radar displays.

### Community Safety Benefits

- **Visual Speed Feedback**: Large displays show drivers their current speed
- **Proven Speed Reduction**: Studies show 20-30% reduction in average speeds
- **Protect Children**: Create safer environments near playgrounds and schools
- **Data Collection**: Track traffic patterns and identify problem areas

### How It Works

Our radar displays detect approaching vehicles and show their speed in large, easy-to-read numbers. When drivers see they're speeding, most naturally slow down without enforcement.

### Perfect for HOAs

- Solar-powered options require no electrical installation
- Portable units can be moved to different streets
- Data logging shows effectiveness to residents
- Professional appearance enhances community image

### Features

- Bright LED display visible day and night
- Customizable speed thresholds and messages
- Weather-resistant for year-round operation
- Optional speed violation recording

### Recommended Systems

Our SRDL4-4000-KIT and SRDL4-5000-KIT complete systems include everything needed for immediate deployment in your community.`,
    metaTitle: "HOA Traffic Calming Radar Displays | Neighborhood Speed Control",
    metaDescription: "Reduce speeding in residential communities with traffic calming radar displays. Perfect for HOAs, proven to reduce speeds by 20-30%.",
    metaKeywords: "HOA traffic calming, neighborhood speed control, residential radar display, community safety, speed feedback signs",
  },
  {
    title: "Baseball & Softball",
    slug: "baseball-softball",
    excerpt: "Capture pitch speed and analyze player metrics for coaching and scouting with advanced sports radar technology.",
    imagePath: "/home/ubuntu/app-baseball.png",
    content: `# Baseball & Softball Speed Measurement

## Elevate Your Game with Precision Speed Data

From Little League to professional scouting, our radar guns provide the accurate speed measurement coaches and players trust for performance improvement.

### Training Applications

- **Pitch Speed Tracking**: Monitor velocity improvements over time
- **Bullpen Sessions**: Track pitcher stamina and consistency
- **Batting Practice**: Measure exit velocity for power development
- **Base Running**: Time sprint speeds for conditioning programs

### Coaching Benefits

- Objective data for player development decisions
- Track progress throughout the season
- Identify fatigue before injury occurs
- Motivate players with measurable goals

### Scouting & Recruitment

- Accurate measurements for college and pro scouts
- Document player capabilities for recruitment
- Compare players objectively
- Create highlight reels with verified speeds

### Why Coaches Choose Us

- **Accuracy**: ±0.5 MPH precision for reliable data
- **Range**: Measure from 60+ feet away
- **Battery Life**: Full day of practice on single charge
- **Durability**: Built to withstand outdoor conditions

### Product Recommendations

The SR4000 is our most popular model for youth and high school programs, while the SR5000 PRO is preferred by college and professional scouts for its extended range and precision.`,
    metaTitle: "Baseball Radar Guns | Pitch Speed Measurement for Coaching",
    metaDescription: "Professional baseball and softball radar guns for coaches, scouts, and players. Accurate pitch speed measurement from 60+ feet. Trusted by programs nationwide.",
    metaKeywords: "baseball radar gun, pitch speed measurement, softball speed gun, coaching radar, scouting equipment",
  },
  {
    title: "Wiffleball & Recreational Leagues",
    slug: "wiffleball-recreational",
    excerpt: "Perfect for recreational leagues and tournaments, offering accurate speed measurement for wiffleball enthusiasts and casual players.",
    imagePath: "/home/ubuntu/app-wiffleball.png",
    content: `# Wiffleball & Recreational Sports

## Add Excitement to Your Recreational Leagues

Bring professional-level speed measurement to backyard games, recreational leagues, and wiffleball tournaments with our affordable and easy-to-use radar systems.

### Tournament Applications

- **Speed Competitions**: Host fastest pitch contests
- **League Statistics**: Track player performance across seasons
- **Fan Engagement**: Display speeds for spectators
- **Awards & Recognition**: Document achievements with verified speeds

### Perfect for Recreational Use

- Easy one-button operation
- No complex setup or calibration
- Affordable for league budgets
- Portable for field-to-field transport

### Popular League Uses

- Wiffleball tournaments and leagues
- Slow-pitch softball leagues
- Kickball speed measurement
- Corporate team building events
- Youth sports camps and clinics

### Features Players Love

- Instant speed readout
- Large, easy-to-read display
- Long battery life for all-day events
- Durable construction for outdoor use

### Add Fun to Your Game

Whether you're running a competitive wiffleball league or just want to add excitement to backyard games, our radar guns make every pitch more engaging.

### Best Value Options

The SR4000 offers the perfect balance of accuracy, durability, and affordability for recreational applications.`,
    metaTitle: "Wiffleball Radar Guns | Recreational Sports Speed Measurement",
    metaDescription: "Affordable radar guns for wiffleball leagues, recreational sports, and tournaments. Easy to use, accurate speed measurement for casual and competitive play.",
    metaKeywords: "wiffleball radar gun, recreational sports radar, tournament speed gun, backyard baseball, league equipment",
  },
  {
    title: "Custom & Specialized Applications",
    slug: "custom-applications",
    excerpt: "Versatile radar solutions for research, law enforcement, and custom needs. Contact us to discuss your specific requirements.",
    imagePath: "/home/ubuntu/app-custom.png",
    content: `# Custom & Specialized Radar Applications

## Tailored Solutions for Unique Requirements

Beyond our standard applications, our radar technology serves diverse industries with custom solutions for specialized speed measurement needs.

### Specialized Applications

- **Research & Development**: Universities and labs studying motion dynamics
- **Law Enforcement Training**: Police academy speed estimation practice
- **Drone Speed Measurement**: UAV performance testing and compliance
- **Wildlife Research**: Animal movement speed studies
- **Robotics Testing**: Autonomous vehicle speed verification
- **Sports Science**: Biomechanics and human performance research

### Custom Integration Services

Our engineering team can help adapt our radar technology for your specific application:

- Custom mounting solutions
- Data integration with existing systems
- Specialized display configurations
- Extended range or precision requirements
- Environmental hardening for extreme conditions

### Industries We Serve

- **Aerospace**: Drone and aircraft testing
- **Automotive**: Vehicle testing and development
- **Academic Research**: Motion studies and data collection
- **Government**: Law enforcement and military applications
- **Entertainment**: Film production and special effects
- **Manufacturing**: Quality control and process monitoring

### Why Choose Custom Solutions?

- Proven radar technology adapted to your needs
- Expert engineering support
- Flexible configuration options
- Reliable performance in demanding conditions
- Ongoing technical support

### Let's Discuss Your Project

Contact our technical team to explore how our radar systems can be customized for your unique application. We'll work with you to design a solution that meets your exact requirements.

### Recommended Starting Point

Most custom projects begin with our SR5000 PRO or SRDL4-5000-KIT systems, which offer the flexibility and performance needed for specialized applications.`,
    metaTitle: "Custom Radar Solutions | Specialized Speed Measurement Systems",
    metaDescription: "Custom radar speed measurement solutions for research, law enforcement, drones, robotics, and specialized applications. Expert engineering support available.",
    metaKeywords: "custom radar solutions, specialized speed measurement, research radar, drone speed measurement, law enforcement radar",
  },
];

async function uploadImageToS3(imagePath, slug) {
  const imageBuffer = fs.readFileSync(imagePath);
  const ext = path.extname(imagePath);
  const key = `applications/${slug}${ext}`;
  const contentType = ext === ".png" ? "image/png" : "image/jpeg";
  
  const result = await storagePut(key, imageBuffer, contentType);
  return result.url;
}

async function main() {
  const db = await getDb();
  
  console.log("Starting application seeding...\n");
  
  for (const app of applications) {
    console.log(`Processing: ${app.title}`);
    
    // Upload image to S3
    console.log(`  Uploading image...`);
    const imageUrl = await uploadImageToS3(app.imagePath, app.slug);
    console.log(`  Image uploaded: ${imageUrl}`);
    
    // Insert application into database
    console.log(`  Creating application...`);
    const [result] = await db.execute(
      `INSERT INTO application_notes 
       (title, slug, excerpt, content, featured_image, status, meta_title, meta_description, meta_keywords, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        app.title,
        app.slug,
        app.excerpt,
        app.content,
        imageUrl,
        "published",
        app.metaTitle,
        app.metaDescription,
        app.metaKeywords,
      ]
    );
    
    console.log(`  ✓ Application created with ID: ${result.insertId}\n`);
  }
  
  console.log("All applications seeded successfully!");
  process.exit(0);
}

main().catch((error) => {
  console.error("Error seeding applications:", error);
  process.exit(1);
});
