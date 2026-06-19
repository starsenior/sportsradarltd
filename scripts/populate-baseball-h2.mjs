import { getDb } from '../server/db.ts';
import { sportDescriptions, sportSeoSections } from '../drizzle/schema.ts';
import { eq } from 'drizzle-orm';

async function main() {
  const db = await getDb();
  
  // Get Baseball sport description
  const [baseball] = await db.select().from(sportDescriptions).where(eq(sportDescriptions.sportName, 'Baseball'));
  
  if (!baseball) {
    console.error('Baseball sport not found');
    process.exit(1);
  }
  
  console.log('Found Baseball sport:', baseball.id, baseball.sportName);
  
  // Check if sections already exist
  const existing = await db.select().from(sportSeoSections).where(eq(sportSeoSections.sportDescriptionId, baseball.id));
  
  if (existing.length > 0) {
    console.log('Baseball already has', existing.length, 'H2 sections');
    return;
  }
  
  // Insert H2 content sections for Baseball
  const sections = [
    {
      sportDescriptionId: baseball.id,
      heading: 'Professional Baseball Speed Measurement',
      content: 'Sports Radar Ltd provides professional-grade speed measurement systems specifically designed for baseball applications. Our radar guns deliver accurate pitch speed readings for training, scouting, and game analysis. From youth leagues to professional teams, our baseball speed radars help players and coaches track performance and improve pitching velocity.',
      displayOrder: 1
    },
    {
      sportDescriptionId: baseball.id,
      heading: 'Accurate Pitch Speed Detection',
      content: 'Our baseball radar systems use advanced Doppler technology to capture precise pitch speeds from various distances. Whether measuring fastballs, curveballs, or changeups, our equipment provides reliable readings that coaches and scouts depend on for player evaluation and development.',
      displayOrder: 2
    },
    {
      sportDescriptionId: baseball.id,
      heading: 'Training and Performance Analysis',
      content: 'Baseball teams use our speed measurement systems to track pitcher development over time, identify velocity trends, and optimize training programs. The instant feedback helps pitchers understand the effectiveness of their mechanics and make real-time adjustments to improve performance.',
      displayOrder: 3
    }
  ];
  
  for (const section of sections) {
    await db.insert(sportSeoSections).values(section);
    console.log('Inserted section:', section.heading);
  }
  
  console.log('Successfully populated Baseball H2 content sections');
}

main().catch(console.error);
