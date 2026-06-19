import { getDb } from '../server/db.ts';
import { applicationNotes, applicationNoteSections } from '../drizzle/schema.ts';
import { eq, sql } from 'drizzle-orm';

const sectionTemplates = {
  'Construction Site Safety': [
    {
      title: 'Protecting Workers and Motorists',
      content: 'Construction zones present unique safety challenges with heavy equipment, workers on foot, and changing traffic patterns. Our speed measurement systems help enforce reduced speed limits in work zones, protecting both construction personnel and passing motorists. Real-time speed feedback encourages compliance without requiring dedicated enforcement staff.'
    },
    {
      title: 'Temporary and Permanent Installation Options',
      content: 'Construction sites benefit from both portable radar displays that can move with work zones and semi-permanent installations for long-term projects. Solar-powered options eliminate the need for electrical infrastructure, while trailer-mounted units provide maximum flexibility for changing site conditions.'
    },
    {
      title: 'Documentation and Compliance',
      content: 'Data logging capabilities provide documentation of traffic speeds through construction zones, supporting safety compliance requirements and helping identify high-risk periods. This objective data can be valuable for project managers, safety coordinators, and regulatory reporting.'
    }
  ],
  'Parking Lot Safety': [
    {
      title: 'Reducing Parking Lot Accidents',
      content: 'Parking lots see frequent pedestrian-vehicle conflicts, with shoppers, employees, and delivery vehicles sharing the same space. Our radar speed displays encourage drivers to slow down in these high-risk areas, reducing the likelihood of accidents and creating a safer environment for customers and staff.'
    },
    {
      title: 'Flexible Deployment for High-Traffic Areas',
      content: 'Portable radar units can be positioned at parking lot entrances, near store fronts, or in areas with high pedestrian traffic. The visible speed feedback reminds drivers to maintain safe speeds without creating an enforcement atmosphere that might deter customers.'
    },
    {
      title: 'Liability Risk Reduction',
      content: 'Property owners and managers use speed measurement systems to demonstrate proactive safety measures, potentially reducing liability exposure. The data collected can document traffic patterns and show due diligence in maintaining safe conditions for visitors.'
    }
  ],
  'School Zone Safety': [
    {
      title: 'Protecting Students and Families',
      content: 'School zones require heightened awareness during arrival and dismissal times when children are present. Our radar speed displays provide immediate feedback to drivers, encouraging compliance with reduced school zone speed limits. The visible presence of speed monitoring equipment creates a safety-conscious environment around educational facilities.'
    },
    {
      title: 'Automated Speed Limit Changes',
      content: 'Advanced radar display systems can automatically adjust displayed speed limits based on time of day, showing standard limits during non-school hours and reduced limits during active school times. This automation ensures appropriate speed messaging without manual intervention.'
    },
    {
      title: 'Community Safety Partnership',
      content: 'Schools, PTAs, and local authorities use our speed measurement systems as part of comprehensive school safety programs. The data collected helps identify problem times and locations, supporting decisions about crossing guard placement, traffic control measures, and parent communication about safe driving practices.'
    }
  ],
  'Private Road & Community Safety': [
    {
      title: 'Private Road Speed Management',
      content: 'Private roads in residential communities, business parks, and gated developments benefit from traffic calming measures without requiring public law enforcement. Our radar speed displays provide effective speed reduction through driver awareness, creating safer conditions for residents, employees, and visitors.'
    },
    {
      title: 'No Public Enforcement Required',
      content: 'Private property owners can implement speed monitoring systems without involving police or public traffic enforcement. The radar displays provide automated speed feedback 24/7, encouraging compliance through awareness rather than citations. This approach is particularly effective in communities where residents and regular visitors quickly learn to moderate their speed.'
    },
    {
      title: 'Customizable for Community Needs',
      content: 'Private road speed systems can be customized with community branding, specific messaging, and speed thresholds appropriate for the environment. Data collection helps property managers understand traffic patterns and demonstrate the effectiveness of safety investments to residents or tenants.'
    }
  ]
};

async function main() {
  const db = await getDb();
  
  // Get all applications
  const allApps = await db.select().from(applicationNotes);
  
  for (const app of allApps) {
    // Check if this app has sections
    const sections = await db.select().from(applicationNoteSections).where(eq(applicationNoteSections.applicationNoteId, app.id));
    
    if (sections.length > 0) {
      console.log(`✓ ${app.title} already has ${sections.length} sections`);
      continue;
    }
    
    // Find matching template
    const template = sectionTemplates[app.title];
    
    if (!template) {
      console.log(`⚠️  No template found for: ${app.title}`);
      continue;
    }
    
    // Insert sections
    for (let i = 0; i < template.length; i++) {
      await db.insert(applicationNoteSections).values({
        applicationNoteId: app.id,
        title: template[i].title,
        content: template[i].content,
        displayOrder: i + 1
      });
    }
    
    console.log(`✓ Populated ${template.length} H2 sections for: ${app.title}`);
  }
  
  console.log('\n✅ All application H2 sections populated successfully');
}

main().catch(console.error);
