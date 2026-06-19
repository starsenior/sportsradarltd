import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { sportDescriptions as sportDescriptionsTable } from './drizzle/schema.ts';
import * as dotenv from 'dotenv';

dotenv.config();

const connection = await mysql.createConnection(process.env.DATABASE_URL);
const db = drizzle(connection);

const sportDescriptions = [
  {
    sportName: 'Baseball',
    description: 'Measure pitch velocity, and exit velocity, with precision. Essential for player development, scouting, and performance analysis at all levels from youth leagues to professional baseball.'
  },
  {
    sportName: 'Softball',
    description: 'Track pitch speeds, and batting performance, for fastpitch and slowpitch softball. Ideal for coaches, scouts, and training facilities looking to improve player performance and recruitment.'
  },
  {
    sportName: 'Cricket',
    description: 'Accurately measure bowling speed and batting strike velocity. Used by professional teams, cricket academies, and coaching staff worldwide to analyze player performance and develop training programs.'
  },
  {
    sportName: 'Soccer/Football',
    description: 'Measure shot velocity and player sprint performance. Perfect for soccer academies, professional clubs, and training centers focused on skill development and performance analytics.'
  },
  {
    sportName: 'Tennis',
    description: 'Track serve speed, and ball speed with tournament-grade accuracy. Essential equipment for tennis academies, coaches, and players serious about improving their game.'
  },
  {
    sportName: 'Ice Hockey',
    description: 'Measure shot velocity, and skating performance for player development and training. Used by hockey programs, training facilities, and professional teams to enhance performance.'
  },
  {
    sportName: 'Field Hockey',
    description: 'Accurately track shot speed, and player performance metrics. Ideal for field hockey programs, coaches, and training facilities focused on skill development and competitive analysis.'
  },
  {
    sportName: 'Lacrosse',
    description: 'Measure shot velocity and player performance for men\'s and women\'s lacrosse. Essential for lacrosse programs, training facilities, and coaches developing elite-level players.'
  },
  {
    sportName: 'Golf',
    description: 'Track ball speed, club head velocity, and launch speed for swing analysis and club fitting. Used by golf professionals, instructors, and fitting centers to optimize player performance.'
  },
  {
    sportName: 'Track and Field',
    description: 'Measure sprint speed, throwing velocity, and athletic performance across multiple track and field events. Essential for coaches, training programs, and athletic departments tracking athlete development.'
  },
  {
    sportName: 'Rugby',
    description: 'Track kicking velocity, and player sprint performance for rugby union and rugby league. Used by professional clubs, academies, and coaching staff for performance analysis and training.'
  },
  {
    sportName: 'Handball',
    description: 'Measure shot velocity, and throw performance for team handball training and competition. Ideal for handball clubs, training facilities, and coaches focused on player development.'
  },
  {
    sportName: 'Skiing',
    description: 'Track skiing speed for training, safety, and performance analysis on slopes and courses. Used by ski resorts, racing programs, and coaching staff to monitor athlete performance and course conditions.'
  },
  {
    sportName: 'Ultimate Frisbee',
    description: 'Measure disc velocity, throwing speed, and player performance for ultimate frisbee training and competition. Perfect for teams, leagues, and training programs focused on skill development.'
  },
  {
    sportName: 'Wiffle Ball',
    description: 'Track pitch speed and hitting performance for Wiffle Ball® Plastic Practice balls leagues, tournaments, and recreational play. Adds competitive accuracy and excitement to backyard games and organized competitions.'
  },
  {
    sportName: 'Motorsports/Auto Racing',
    description: 'Measure vehicle speed at entry, exit, and straightaways for racing performance analysis. Essential for racing teams, track officials, and performance engineers optimizing lap times and vehicle setup. Enhance fan participation and excitement.'
  },
  {
    sportName: 'Traffic Control',
    description: 'Accurate, reliable speed enforcement for traffic safety and law/rule enforcement applications. Trusted by security departments and traffic agencies worldwide for dependable speed measurement and citation documentation.'
  },
  {
    sportName: 'Traffic Surveys',
    description: 'Collect vehicle speed data for traffic studies, road safety analysis, and transportation planning. Used by traffic engineers, municipalities, and consulting firms for comprehensive traffic analysis and reporting.'
  },
  {
    sportName: 'Industrial Speed Measurement',
    description: 'Monitor trucks and forklift, and equipment in manufacturing and industrial environments. Ensures safety compliance across operations.'
  },
  {
    sportName: 'Vehicle Performance Testing',
    description: 'Measure top speed, and performance metrics for automotive testing and development. Used by automotive manufacturers, testing facilities, and performance shops for accurate vehicle evaluation.'
  },
  {
    sportName: 'Construction Vehicle Speed',
    description: 'Monitor construction vehicle and equipment speed for worksite safety and compliance. Helps construction managers ensure safe operating speeds in active work zones and around personnel.'
  },
  {
    sportName: 'Truck Speed Monitoring',
    description: 'Track commercial truck speeds, for safety compliance, and logistics optimization. Essential for trucking companies, distribution centers, and logistics operations managing.'
  },
  {
    sportName: 'Agricultural Machinery',
    description: 'Measure farm equipment and machinery speed for safety monitoring. Used by agricultural operations to optimize equipment performance and ensure safe operating conditions.'
  },
  {
    sportName: 'Heavy Machinery Operation',
    description: 'Monitor heavy equipment speed for safety, and operational compliance in industrial settings. Essential for mining, construction, and industrial operations managing large equipment fleets.'
  },
  {
    sportName: 'Loading Station Speed',
    description: 'Track vehicle speed at loading docks, warehouses, and distribution centers for safety and efficiency. Prevents accidents and ensures safe vehicle movement in high-traffic loading and unloading areas.'
  },
  {
    sportName: 'Carnivals, Events & Fan Zones',
    description: 'Add excitement to events with interactive speed measurement challenges and displays. Perfect for fan engagement zones, carnival attractions, and promotional events creating memorable interactive experiences.'
  }
];

console.log('=== Populating Sport Descriptions ===\n');

let successCount = 0;
let errorCount = 0;

for (const sport of sportDescriptions) {
  try {
    await db.insert(sportDescriptionsTable)
      .values({
        sportName: sport.sportName,
        description: sport.description,
        createdAt: new Date(),
        updatedAt: new Date()
      })
      .onDuplicateKeyUpdate({
        set: {
          description: sport.description,
          updatedAt: new Date()
        }
      });
    console.log(`✓ ${sport.sportName}`);
    successCount++;
  } catch (error) {
    console.log(`✗ ${sport.sportName}: ${error.message}`);
    errorCount++;
  }
}

console.log(`\n=== Summary ===`);
console.log(`✓ Successfully populated: ${successCount}`);
console.log(`✗ Errors: ${errorCount}`);
console.log(`Total: ${sportDescriptions.length}`);

await connection.end();
