import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from '../drizzle/schema.js';
import { eq } from 'drizzle-orm';

const connection = await mysql.createConnection(process.env.DATABASE_URL);
const db = drizzle(connection, { schema, mode: 'default' });

const sportSEOData = [
  {
    sportName: 'Baseball',
    seoH1: 'Professional Baseball Radar Guns & Speed Displays',
    seoMetaTitle: 'Baseball Radar Guns | Pitch Speed Measurement Systems',
    seoMetaDescription: 'Professional baseball radar guns for measuring pitch velocity and exit velocity. Trusted by MLB scouts, coaches, and players for accurate speed measurement.',
    seoPrimaryKeyword: 'baseball radar gun',
    seoSecondaryKeywords: JSON.stringify(['pitch speed radar', 'baseball speed gun', 'velocity measurement', 'exit velocity radar']),
    seoLongTailKeywords: JSON.stringify(['professional baseball radar gun', 'MLB pitch speed measurement', 'baseball velocity tracking system']),
    seoHiddenKeywords: JSON.stringify(['fastball speed', 'pitching velocity', 'batting cage radar'])
  },
  {
    sportName: 'Softball',
    seoH1: 'Softball Radar Guns & Pitch Speed Measurement',
    seoMetaTitle: 'Softball Radar Guns | Professional Speed Measurement',
    seoMetaDescription: 'Accurate softball radar guns for measuring pitch speed and exit velocity. Ideal for fastpitch and slowpitch softball coaches, scouts, and players.',
    seoPrimaryKeyword: 'softball radar gun',
    seoSecondaryKeywords: JSON.stringify(['fastpitch radar', 'softball speed gun', 'pitch velocity meter', 'slowpitch radar']),
    seoLongTailKeywords: JSON.stringify(['fastpitch softball radar gun', 'softball pitching speed measurement', 'professional softball velocity tracker']),
    seoHiddenKeywords: JSON.stringify(['windmill pitch speed', 'softball batting speed', 'fastpitch velocity'])
  },
  {
    sportName: 'Racing',
    seoH1: 'Racing Speed Measurement Systems & Radar Guns',
    seoMetaTitle: 'Racing Radar Guns | Vehicle Speed Measurement Systems',
    seoMetaDescription: 'Professional racing speed measurement systems for track events, drag racing, and motorsports. Accurate vehicle velocity tracking for timing and safety.',
    seoPrimaryKeyword: 'racing radar gun',
    seoSecondaryKeywords: JSON.stringify(['vehicle speed radar', 'motorsports timing', 'track speed measurement', 'drag racing radar']),
    seoLongTailKeywords: JSON.stringify(['professional racing speed gun', 'motorsports velocity measurement', 'track timing radar system']),
    seoHiddenKeywords: JSON.stringify(['lap speed tracking', 'race car velocity', 'speedway radar'])
  },
  {
    sportName: 'Tennis',
    seoH1: 'Tennis Serve Speed Radar Guns & Measurement Systems',
    seoMetaTitle: 'Tennis Radar Guns | Serve Speed Measurement',
    seoMetaDescription: 'Professional tennis radar guns for measuring serve speed and ball velocity. Used by coaches, players, and tournaments for performance analysis.',
    seoPrimaryKeyword: 'tennis radar gun',
    seoSecondaryKeywords: JSON.stringify(['serve speed radar', 'tennis ball speed', 'velocity measurement', 'tennis speed gun']),
    seoLongTailKeywords: JSON.stringify(['professional tennis serve radar', 'tennis ball velocity measurement', 'serve speed tracking system']),
    seoHiddenKeywords: JSON.stringify(['ace speed measurement', 'tennis training radar', 'court speed tracking'])
  },
  {
    sportName: 'Soccer',
    seoH1: 'Soccer Speed Measurement & Radar Gun Systems',
    seoMetaTitle: 'Soccer Radar Guns | Shot & Player Speed Measurement',
    seoMetaDescription: 'Professional soccer radar guns for measuring shot speed, player velocity, and ball speed. Essential for training, scouting, and performance analysis.',
    seoPrimaryKeyword: 'soccer radar gun',
    seoSecondaryKeywords: JSON.stringify(['shot speed radar', 'soccer ball speed', 'player velocity', 'football speed gun']),
    seoLongTailKeywords: JSON.stringify(['professional soccer speed measurement', 'soccer shot velocity radar', 'player speed tracking system']),
    seoHiddenKeywords: JSON.stringify(['goal kick speed', 'soccer training radar', 'striker velocity'])
  },
  {
    sportName: 'Hockey',
    seoH1: 'Hockey Shot Speed Radar Guns & Measurement Systems',
    seoMetaTitle: 'Hockey Radar Guns | Shot Speed Measurement',
    seoMetaDescription: 'Professional hockey radar guns for measuring shot speed and puck velocity. Used by NHL teams, coaches, and players for skill development.',
    seoPrimaryKeyword: 'hockey radar gun',
    seoSecondaryKeywords: JSON.stringify(['shot speed radar', 'puck velocity', 'hockey speed gun', 'slap shot radar']),
    seoLongTailKeywords: JSON.stringify(['professional hockey shot radar', 'NHL shot speed measurement', 'hockey velocity tracking system']),
    seoHiddenKeywords: JSON.stringify(['slap shot speed', 'wrist shot velocity', 'hockey training radar'])
  },
  {
    sportName: 'Cricket',
    seoH1: 'Cricket Bowling Speed Radar Guns & Measurement',
    seoMetaTitle: 'Cricket Radar Guns | Bowling Speed Measurement',
    seoMetaDescription: 'Professional cricket radar guns for measuring bowling speed and ball velocity. Trusted by international cricket teams, coaches, and academies.',
    seoPrimaryKeyword: 'cricket radar gun',
    seoSecondaryKeywords: JSON.stringify(['bowling speed radar', 'cricket ball speed', 'velocity measurement', 'cricket speed gun']),
    seoLongTailKeywords: JSON.stringify(['professional cricket bowling radar', 'cricket ball velocity measurement', 'bowling speed tracking system']),
    seoHiddenKeywords: JSON.stringify(['fast bowling speed', 'spin bowling velocity', 'cricket training radar'])
  },
  {
    sportName: 'Lacrosse',
    seoH1: 'Lacrosse Shot Speed Radar Guns & Measurement Systems',
    seoMetaTitle: 'Lacrosse Radar Guns | Shot Speed Measurement',
    seoMetaDescription: 'Professional lacrosse radar guns for measuring shot speed and ball velocity. Essential for player development, recruiting, and performance tracking.',
    seoPrimaryKeyword: 'lacrosse radar gun',
    seoSecondaryKeywords: JSON.stringify(['shot speed radar', 'lacrosse ball speed', 'velocity measurement', 'lacrosse speed gun']),
    seoLongTailKeywords: JSON.stringify(['professional lacrosse shot radar', 'lacrosse velocity measurement', 'shot speed tracking system']),
    seoHiddenKeywords: JSON.stringify(['lacrosse shooting speed', 'stick velocity', 'lacrosse training radar'])
  },
  {
    sportName: 'Golf',
    seoH1: 'Golf Swing Speed Radar Guns & Ball Speed Measurement',
    seoMetaTitle: 'Golf Radar Guns | Swing & Ball Speed Measurement',
    seoMetaDescription: 'Professional golf radar guns for measuring swing speed, ball velocity, and club head speed. Used by instructors, players, and club fitters.',
    seoPrimaryKeyword: 'golf radar gun',
    seoSecondaryKeywords: JSON.stringify(['swing speed radar', 'ball speed measurement', 'club head speed', 'golf speed gun']),
    seoLongTailKeywords: JSON.stringify(['professional golf swing radar', 'golf ball velocity measurement', 'club fitting speed system']),
    seoHiddenKeywords: JSON.stringify(['driver swing speed', 'golf training radar', 'launch monitor alternative'])
  },
  {
    sportName: 'Volleyball',
    seoH1: 'Volleyball Serve & Spike Speed Radar Guns',
    seoMetaTitle: 'Volleyball Radar Guns | Serve Speed Measurement',
    seoMetaDescription: 'Professional volleyball radar guns for measuring serve speed, spike velocity, and ball speed. Ideal for coaches, players, and training facilities.',
    seoPrimaryKeyword: 'volleyball radar gun',
    seoSecondaryKeywords: JSON.stringify(['serve speed radar', 'spike velocity', 'volleyball speed gun', 'ball speed measurement']),
    seoLongTailKeywords: JSON.stringify(['professional volleyball serve radar', 'volleyball spike speed measurement', 'serve velocity tracking system']),
    seoHiddenKeywords: JSON.stringify(['jump serve speed', 'volleyball training radar', 'attack velocity'])
  },
  {
    sportName: 'Jai Alai',
    seoH1: 'Jai Alai Ball Speed Radar Guns & Measurement Systems',
    seoMetaTitle: 'Jai Alai Radar Guns | Ball Speed Measurement',
    seoMetaDescription: 'Professional radar guns for measuring Jai Alai ball speed - the fastest ball sport in the world. Accurate velocity tracking for players and facilities.',
    seoPrimaryKeyword: 'jai alai radar gun',
    seoSecondaryKeywords: JSON.stringify(['pelota speed radar', 'jai alai ball speed', 'velocity measurement', 'fronton radar']),
    seoLongTailKeywords: JSON.stringify(['professional jai alai speed radar', 'pelota velocity measurement', 'fastest ball sport radar']),
    seoHiddenKeywords: JSON.stringify(['cesta throw speed', 'jai alai training', 'pelota velocity'])
  },
  {
    sportName: 'Squash',
    seoH1: 'Squash Ball Speed Radar Guns & Measurement Systems',
    seoMetaTitle: 'Squash Radar Guns | Ball Speed Measurement',
    seoMetaDescription: 'Professional squash radar guns for measuring ball speed and shot velocity. Used by coaches, players, and training facilities worldwide.',
    seoPrimaryKeyword: 'squash radar gun',
    seoSecondaryKeywords: JSON.stringify(['ball speed radar', 'squash shot speed', 'velocity measurement', 'squash speed gun']),
    seoLongTailKeywords: JSON.stringify(['professional squash speed radar', 'squash ball velocity measurement', 'shot speed tracking system']),
    seoHiddenKeywords: JSON.stringify(['squash training radar', 'court speed measurement', 'racquet velocity'])
  },
  {
    sportName: 'Racquetball',
    seoH1: 'Racquetball Speed Radar Guns & Ball Velocity Measurement',
    seoMetaTitle: 'Racquetball Radar Guns | Ball Speed Measurement',
    seoMetaDescription: 'Professional racquetball radar guns for measuring ball speed and shot velocity. Essential for training, competition, and performance analysis.',
    seoPrimaryKeyword: 'racquetball radar gun',
    seoSecondaryKeywords: JSON.stringify(['ball speed radar', 'racquetball shot speed', 'velocity measurement', 'racquetball speed gun']),
    seoLongTailKeywords: JSON.stringify(['professional racquetball speed radar', 'racquetball velocity measurement', 'shot speed tracking system']),
    seoHiddenKeywords: JSON.stringify(['serve speed measurement', 'racquetball training radar', 'court velocity'])
  },
  {
    sportName: 'Handball',
    seoH1: 'Handball Shot Speed Radar Guns & Measurement Systems',
    seoMetaTitle: 'Handball Radar Guns | Shot Speed Measurement',
    seoMetaDescription: 'Professional handball radar guns for measuring shot speed and ball velocity. Used by teams, coaches, and players for performance tracking.',
    seoPrimaryKeyword: 'handball radar gun',
    seoSecondaryKeywords: JSON.stringify(['shot speed radar', 'handball ball speed', 'velocity measurement', 'handball speed gun']),
    seoLongTailKeywords: JSON.stringify(['professional handball shot radar', 'handball velocity measurement', 'shot speed tracking system']),
    seoHiddenKeywords: JSON.stringify(['jump shot speed', 'handball training radar', 'goalkeeper velocity'])
  },
  {
    sportName: 'Pickleball',
    seoH1: 'Pickleball Serve & Shot Speed Radar Guns',
    seoMetaTitle: 'Pickleball Radar Guns | Serve Speed Measurement',
    seoMetaDescription: 'Professional pickleball radar guns for measuring serve speed and shot velocity. Perfect for coaches, players, and training facilities.',
    seoPrimaryKeyword: 'pickleball radar gun',
    seoSecondaryKeywords: JSON.stringify(['serve speed radar', 'pickleball shot speed', 'velocity measurement', 'pickleball speed gun']),
    seoLongTailKeywords: JSON.stringify(['professional pickleball speed radar', 'pickleball velocity measurement', 'serve speed tracking system']),
    seoHiddenKeywords: JSON.stringify(['dink shot speed', 'pickleball training radar', 'paddle velocity'])
  },
  {
    sportName: 'Badminton',
    seoH1: 'Badminton Smash Speed Radar Guns & Measurement',
    seoMetaTitle: 'Badminton Radar Guns | Smash Speed Measurement',
    seoMetaDescription: 'Professional badminton radar guns for measuring smash speed and shuttlecock velocity. Used by international players, coaches, and academies.',
    seoPrimaryKeyword: 'badminton radar gun',
    seoSecondaryKeywords: JSON.stringify(['smash speed radar', 'shuttlecock speed', 'velocity measurement', 'badminton speed gun']),
    seoLongTailKeywords: JSON.stringify(['professional badminton smash radar', 'shuttlecock velocity measurement', 'smash speed tracking system']),
    seoHiddenKeywords: JSON.stringify(['jump smash speed', 'badminton training radar', 'racket velocity'])
  },
  {
    sportName: 'Wiffle Ball',
    seoH1: 'Wiffle Ball Pitch Speed Radar Guns & Measurement',
    seoMetaTitle: 'Wiffle Ball Radar Guns | Pitch Speed Measurement',
    seoMetaDescription: 'Professional wiffle ball radar guns for measuring pitch speed and ball velocity. Perfect for tournaments, leagues, and backyard competitions.',
    seoPrimaryKeyword: 'wiffle ball radar gun',
    seoSecondaryKeywords: JSON.stringify(['pitch speed radar', 'wiffle ball speed', 'velocity measurement', 'wiffle speed gun']),
    seoLongTailKeywords: JSON.stringify(['professional wiffle ball radar', 'wiffle ball velocity measurement', 'pitch speed tracking system']),
    seoHiddenKeywords: JSON.stringify(['wiffle ball tournament', 'backyard baseball radar', 'wiffle pitching speed'])
  },
  {
    sportName: 'Law Enforcement Traffic Control',
    seoH1: 'Police Traffic Radar Guns & Speed Enforcement Systems',
    seoMetaTitle: 'Police Radar Guns | Traffic Speed Enforcement',
    seoMetaDescription: 'Professional law enforcement radar guns for traffic speed enforcement and vehicle monitoring. Trusted by police departments nationwide since 1991.',
    seoPrimaryKeyword: 'police radar gun',
    seoSecondaryKeywords: JSON.stringify(['traffic radar', 'speed enforcement', 'vehicle speed detection', 'law enforcement radar']),
    seoLongTailKeywords: JSON.stringify(['professional police traffic radar', 'law enforcement speed gun', 'traffic speed enforcement system']),
    seoHiddenKeywords: JSON.stringify(['speed trap radar', 'traffic control equipment', 'vehicle velocity detection'])
  },
  {
    sportName: 'Warehouse & Industrial Safety',
    seoH1: 'Industrial Speed Monitoring & Warehouse Safety Radar',
    seoMetaTitle: 'Warehouse Radar Systems | Industrial Speed Monitoring',
    seoMetaDescription: 'Professional speed monitoring radar for warehouse safety and industrial vehicle control. Prevent accidents with accurate forklift and equipment speed tracking.',
    seoPrimaryKeyword: 'warehouse speed radar',
    seoSecondaryKeywords: JSON.stringify(['industrial safety radar', 'forklift speed monitor', 'warehouse safety system', 'vehicle speed control']),
    seoLongTailKeywords: JSON.stringify(['warehouse forklift speed monitoring', 'industrial safety speed radar', 'facility vehicle speed control']),
    seoHiddenKeywords: JSON.stringify(['forklift safety radar', 'warehouse accident prevention', 'industrial speed limit'])
  },
  {
    sportName: 'Drag Racing',
    seoH1: 'Drag Racing Speed Measurement & Timing Systems',
    seoMetaTitle: 'Drag Racing Radar Guns | Speed Measurement Systems',
    seoMetaDescription: 'Professional drag racing speed measurement systems for accurate velocity tracking and timing. Essential for drag strips, racers, and motorsports events.',
    seoPrimaryKeyword: 'drag racing radar',
    seoSecondaryKeywords: JSON.stringify(['drag strip timing', 'speed measurement', 'vehicle velocity radar', 'drag racing speed gun']),
    seoLongTailKeywords: JSON.stringify(['professional drag racing speed radar', 'drag strip velocity measurement', 'quarter mile timing system']),
    seoHiddenKeywords: JSON.stringify(['trap speed measurement', 'drag racing timing', 'quarter mile radar'])
  },
  {
    sportName: 'Karting',
    seoH1: 'Karting Speed Measurement & Lap Timing Radar Systems',
    seoMetaTitle: 'Karting Radar Guns | Speed Measurement Systems',
    seoMetaDescription: 'Professional karting speed measurement systems for accurate velocity tracking and performance analysis. Used by karting tracks and racing teams.',
    seoPrimaryKeyword: 'karting radar gun',
    seoSecondaryKeywords: JSON.stringify(['kart speed radar', 'lap timing system', 'karting velocity', 'go-kart speed gun']),
    seoLongTailKeywords: JSON.stringify(['professional karting speed radar', 'go-kart velocity measurement', 'karting track timing system']),
    seoHiddenKeywords: JSON.stringify(['kart racing speed', 'karting performance tracking', 'lap speed measurement'])
  },
  {
    sportName: 'Motocross',
    seoH1: 'Motocross Speed Measurement & Jump Tracking Radar',
    seoMetaTitle: 'Motocross Radar Guns | Speed Measurement Systems',
    seoMetaDescription: 'Professional motocross speed measurement systems for tracking velocity, jump distance, and performance metrics. Essential for riders and training facilities.',
    seoPrimaryKeyword: 'motocross radar gun',
    seoSecondaryKeywords: JSON.stringify(['motorcycle speed radar', 'jump speed measurement', 'motocross velocity', 'dirt bike speed gun']),
    seoLongTailKeywords: JSON.stringify(['professional motocross speed radar', 'motorcycle velocity measurement', 'motocross jump tracking system']),
    seoHiddenKeywords: JSON.stringify(['dirt bike speed tracking', 'motocross training radar', 'jump velocity measurement'])
  },
  {
    sportName: 'Skiing',
    seoH1: 'Skiing Speed Measurement & Downhill Velocity Radar',
    seoMetaTitle: 'Skiing Radar Guns | Speed Measurement Systems',
    seoMetaDescription: 'Professional skiing speed measurement systems for tracking downhill velocity and performance. Used by ski resorts, racers, and training facilities.',
    seoPrimaryKeyword: 'skiing radar gun',
    seoSecondaryKeywords: JSON.stringify(['downhill speed radar', 'ski velocity measurement', 'slope speed tracking', 'skiing speed gun']),
    seoLongTailKeywords: JSON.stringify(['professional skiing speed radar', 'downhill ski velocity measurement', 'ski racing speed system']),
    seoHiddenKeywords: JSON.stringify(['ski race timing', 'slope speed measurement', 'alpine skiing radar'])
  },
  {
    sportName: 'Snowboarding',
    seoH1: 'Snowboarding Speed Measurement & Velocity Tracking',
    seoMetaTitle: 'Snowboarding Radar Guns | Speed Measurement Systems',
    seoMetaDescription: 'Professional snowboarding speed measurement systems for tracking velocity and performance. Perfect for resorts, riders, and training facilities.',
    seoPrimaryKeyword: 'snowboarding radar gun',
    seoSecondaryKeywords: JSON.stringify(['snowboard speed radar', 'velocity measurement', 'slope speed tracking', 'snowboarding speed gun']),
    seoLongTailKeywords: JSON.stringify(['professional snowboarding speed radar', 'snowboard velocity measurement', 'slope speed tracking system']),
    seoHiddenKeywords: JSON.stringify(['snowboard racing speed', 'halfpipe velocity', 'snowboarding training radar'])
  },
  {
    sportName: 'Cycling',
    seoH1: 'Cycling Speed Measurement & Velocity Tracking Radar',
    seoMetaTitle: 'Cycling Radar Guns | Speed Measurement Systems',
    seoMetaDescription: 'Professional cycling speed measurement systems for tracking velocity and performance. Used by teams, coaches, and training facilities worldwide.',
    seoPrimaryKeyword: 'cycling radar gun',
    seoSecondaryKeywords: JSON.stringify(['bike speed radar', 'cycling velocity', 'speed measurement', 'bicycle speed gun']),
    seoLongTailKeywords: JSON.stringify(['professional cycling speed radar', 'bicycle velocity measurement', 'cycling performance tracking']),
    seoHiddenKeywords: JSON.stringify(['bike racing speed', 'cycling training radar', 'velodrome speed tracking'])
  },
  {
    sportName: 'Track & Field',
    seoH1: 'Track & Field Speed Measurement & Sprint Timing Radar',
    seoMetaTitle: 'Track & Field Radar Guns | Speed Measurement Systems',
    seoMetaDescription: 'Professional track and field speed measurement systems for sprint timing, velocity tracking, and performance analysis. Used by coaches and athletes worldwide.',
    seoPrimaryKeyword: 'track and field radar',
    seoSecondaryKeywords: JSON.stringify(['sprint speed radar', 'running velocity', 'track timing system', 'athlete speed measurement']),
    seoLongTailKeywords: JSON.stringify(['professional track speed radar', 'sprint velocity measurement', 'track and field timing system']),
    seoHiddenKeywords: JSON.stringify(['100m dash speed', 'sprint training radar', 'running velocity tracking'])
  }
];

console.log('Starting sport SEO data population...');

for (const sport of sportSEOData) {
  try {
    // Update existing sport description with SEO data
    const result = await db
      .update(schema.sportDescriptions)
      .set({
        seoH1: sport.seoH1,
        seoMetaTitle: sport.seoMetaTitle,
        seoMetaDescription: sport.seoMetaDescription,
        seoPrimaryKeyword: sport.seoPrimaryKeyword,
        seoSecondaryKeywords: sport.seoSecondaryKeywords,
        seoLongTailKeywords: sport.seoLongTailKeywords,
        seoHiddenKeywords: sport.seoHiddenKeywords,
        updatedAt: new Date()
      })
      .where(eq(schema.sportDescriptions.sportName, sport.sportName));
    
    console.log(`✓ Updated SEO data for ${sport.sportName}`);
  } catch (error) {
    console.error(`✗ Failed to update ${sport.sportName}:`, error.message);
  }
}

console.log('\nSport SEO data population complete!');
await connection.end();
