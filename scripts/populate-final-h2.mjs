import { getDb } from '../server/db.ts';
import { applicationNotes, applicationNoteSections } from '../drizzle/schema.ts';
import { eq } from 'drizzle-orm';

const sectionTemplates = {
  'Speedways & Motorsports': [
    {
      title: 'Professional Racing Speed Measurement',
      content: 'Motorsports facilities require accurate speed measurement for timing, safety enforcement, and performance analysis. Our radar systems provide reliable speed data for race officials, pit crews, and safety personnel. From drag strips to road courses, our equipment delivers the precision needed for competitive racing environments.'
    },
    {
      title: 'Pit Lane and Safety Zone Monitoring',
      content: 'Speed enforcement in pit lanes and safety zones is critical for driver and crew safety. Our radar displays provide immediate feedback to drivers entering restricted areas, helping prevent dangerous high-speed incidents in crowded pit areas. The visible speed monitoring encourages compliance without requiring constant official oversight.'
    },
    {
      title: 'Track Day and Amateur Events',
      content: 'Racing facilities hosting track days and amateur events use our speed measurement systems to monitor participant speeds in specific zones, ensuring safe operation for drivers of varying skill levels. The data collection helps track operators identify safety concerns and optimize event management.'
    }
  ],
  'Baseball & Softball': [
    {
      title: 'Pitch Speed Training and Development',
      content: 'Baseball and softball programs use our radar systems to track pitcher development and measure velocity improvements over time. Coaches rely on accurate speed readings to evaluate player progress, adjust training programs, and make informed decisions about pitcher workload and mechanics.'
    },
    {
      title: 'Scouting and Player Evaluation',
      content: 'Professional scouts and college recruiters depend on reliable speed measurement for player evaluation. Our radar guns provide consistent, accurate readings that help identify talent and track performance across different venues and conditions. The portable design allows for easy use at games, showcases, and tryouts.'
    },
    {
      title: 'Game Analysis and Performance Metrics',
      content: 'Teams use pitch speed data as part of comprehensive performance analysis, tracking velocity trends throughout games and seasons. This information helps coaches manage pitcher workload, identify fatigue patterns, and optimize game strategy based on real-time performance metrics.'
    }
  ],
  'Wiffleball & Recreational Leagues': [
    {
      title: 'Recreational League Speed Measurement',
      content: 'Wiffleball and recreational baseball leagues add excitement and competition with speed measurement technology. Our radar systems provide instant feedback that enhances the playing experience, allowing players to track their performance and compete for speed records. The equipment is perfect for league events, tournaments, and casual play.'
    },
    {
      title: 'Tournament and Event Enhancement',
      content: 'League organizers use speed measurement systems to create engaging tournament experiences with speed competitions and performance tracking. The visible speed displays add entertainment value for players and spectators while providing objective data for awards and recognition programs.'
    },
    {
      title: 'Youth Development and Skill Building',
      content: 'Recreational programs use radar feedback to help young players understand their development and set improvement goals. The immediate speed readings make training more engaging and provide tangible metrics that motivate continued participation and skill development in a fun, low-pressure environment.'
    }
  ],
  'Custom & Specialized Applications': [
    {
      title: 'Tailored Speed Measurement Solutions',
      content: 'Every speed measurement challenge is unique, and our team works with customers to develop customized solutions for specialized applications. Whether you need specific mounting configurations, custom display messaging, or integration with existing systems, we can adapt our technology to meet your requirements.'
    },
    {
      title: 'Unique Environment Adaptations',
      content: 'From extreme weather conditions to unusual mounting locations, we provide speed measurement systems configured for challenging environments. Our engineering team evaluates your specific needs and recommends equipment modifications, protective enclosures, or specialized mounting solutions to ensure reliable operation.'
    },
    {
      title: 'Integration and Custom Features',
      content: 'Specialized applications often require integration with other systems or custom features beyond standard offerings. We work with customers to implement data export capabilities, remote monitoring, custom alert thresholds, and other modifications that support unique operational requirements and workflows.'
    }
  ]
};

async function main() {
  const db = await getDb();
  
  for (const [title, sections] of Object.entries(sectionTemplates)) {
    const [app] = await db.select().from(applicationNotes).where(eq(applicationNotes.title, title));
    
    if (!app) {
      console.log(`⚠️  Application not found: ${title}`);
      continue;
    }
    
    // Check if sections already exist
    const existing = await db.select().from(applicationNoteSections).where(eq(applicationNoteSections.applicationNoteId, app.id));
    
    if (existing.length > 0) {
      console.log(`✓ ${app.title} already has ${existing.length} sections`);
      continue;
    }
    
    // Insert sections
    for (let i = 0; i < sections.length; i++) {
      await db.insert(applicationNoteSections).values({
        applicationNoteId: app.id,
        title: sections[i].title,
        content: sections[i].content,
        displayOrder: i + 1
      });
    }
    
    console.log(`✓ Populated ${sections.length} H2 sections for: ${app.title}`);
  }
  
  console.log('\n✅ All remaining application H2 sections populated successfully');
}

main().catch(console.error);
