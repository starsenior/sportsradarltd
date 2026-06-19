import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { products, sportDescriptions } from './drizzle/schema.js';

const connection = await mysql.createConnection(process.env.DATABASE_URL);
const db = drizzle(connection);

// Get all unique sports from products
const allProducts = await db.select().from(products);
const sportsSet = new Set();

allProducts.forEach(p => {
  if (p.sports) {
    try {
      const sports = typeof p.sports === 'string' ? JSON.parse(p.sports) : p.sports;
      if (Array.isArray(sports)) {
        sports.forEach(sport => sportsSet.add(sport));
      }
    } catch (e) {
      // Skip invalid JSON
    }
  }
});

const allSports = Array.from(sportsSet).sort();

// Get all sport descriptions
const allDescriptions = await db.select().from(sportDescriptions);
const descriptionsMap = new Map(allDescriptions.map(d => [d.sportName, d.description]));

console.log('=== SPORTS WITH MISSING DESCRIPTIONS ===\n');

const missingDescriptions = [];
allSports.forEach(sport => {
  if (!descriptionsMap.has(sport) || !descriptionsMap.get(sport)?.trim()) {
    console.log(`- ${sport}`);
    missingDescriptions.push(sport);
  }
});

if (missingDescriptions.length === 0) {
  console.log('✓ All sports have descriptions');
}

console.log(`\n=== SUMMARY ===`);
console.log(`Total sports: ${allSports.length}`);
console.log(`Sports with descriptions: ${allSports.length - missingDescriptions.length}`);
console.log(`Sports missing descriptions: ${missingDescriptions.length}`);

if (missingDescriptions.length > 0) {
  console.log(`\n=== SPORTS NEEDING DESCRIPTIONS ===`);
  missingDescriptions.forEach(sport => console.log(`- ${sport}`));
}

await connection.end();
