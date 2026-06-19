import { getDb } from '../server/db.ts';
import { applicationNotes, applicationNoteSections } from '../drizzle/schema.ts';
import { eq } from 'drizzle-orm';

async function main() {
  const db = await getDb();
  
  // Get HOA Traffic Calming application
  const [hoa] = await db.select().from(applicationNotes).where(eq(applicationNotes.slug, 'hoa-traffic-calming'));
  
  if (!hoa) {
    console.error('HOA Traffic Calming application not found');
    process.exit(1);
  }
  
  console.log('Found HOA Traffic Calming application:', hoa.id, hoa.title);
  
  // Check if sections already exist
  const existing = await db.select().from(applicationNoteSections).where(eq(applicationNoteSections.applicationNoteId, hoa.id));
  
  if (existing.length > 0) {
    console.log('HOA Traffic Calming already has', existing.length, 'sections');
    return;
  }
  
  // Insert H2 content sections for HOA Traffic Calming
  const sections = [
    {
      applicationNoteId: hoa.id,
      title: 'Effective Speed Reduction for Residential Communities',
      content: 'Our traffic calming radar displays provide homeowner associations with proven technology to reduce speeding in residential areas. Studies consistently show 20-30% reduction in average vehicle speeds when radar feedback signs are deployed. These systems create safer streets for children, pedestrians, and cyclists without requiring enforcement personnel.',
      displayOrder: 1
    },
    {
      applicationNoteId: hoa.id,
      title: 'Easy Deployment and Flexible Placement',
      content: 'HOA communities benefit from portable, solar-powered radar displays that require no electrical infrastructure. Units can be easily relocated to address problem areas throughout the neighborhood. The professional appearance enhances community image while demonstrating the association\'s commitment to resident safety.',
      displayOrder: 2
    },
    {
      applicationNoteId: hoa.id,
      title: 'Data-Driven Traffic Management',
      content: 'Advanced data logging capabilities allow HOAs to track traffic patterns, identify peak speeding times, and measure the effectiveness of traffic calming efforts. This objective data helps justify the investment to residents and can be shared with local authorities to support additional safety measures.',
      displayOrder: 3
    }
  ];
  
  for (const section of sections) {
    await db.insert(applicationNoteSections).values(section);
    console.log('Inserted section:', section.title);
  }
  
  console.log('Successfully populated HOA Traffic Calming H2 content sections');
}

main().catch(console.error);
