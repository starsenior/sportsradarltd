import Database from 'better-sqlite3';

const db = new Database('./data.db', { readonly: true });

// Get all application notes
const apps = db.prepare('SELECT id, title, slug FROM application_notes ORDER BY title').all();

console.log('Application Pages:');
console.log('==================\n');

for (const app of apps) {
  // Count sections for each app
  const sections = db.prepare('SELECT COUNT(*) as count FROM application_note_sections WHERE applicationNoteId = ?').get(app.id);
  console.log(`${app.title} (${app.slug})`);
  console.log(`  Sections: ${sections.count}`);
  console.log('');
}

db.close();
