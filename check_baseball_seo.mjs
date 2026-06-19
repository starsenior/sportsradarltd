import { drizzle } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';
import { sportDescriptions, sportSeoSections } from './drizzle/schema.ts';
import { eq } from 'drizzle-orm';

const sqlite = new Database('.data/db.sqlite');
const db = drizzle(sqlite);

// Check Baseball sport description
const baseball = await db.select().from(sportDescriptions).where(eq(sportDescriptions.sport, 'Baseball'));
console.log('Baseball SEO Data:', JSON.stringify(baseball, null, 2));

// Check Baseball H2 sections
const sections = await db.select().from(sportSeoSections).where(eq(sportSeoSections.sport, 'Baseball'));
console.log('\nBaseball H2 Sections:', JSON.stringify(sections, null, 2));

sqlite.close();
