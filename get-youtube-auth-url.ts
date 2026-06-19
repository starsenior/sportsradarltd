import { getDb } from './server/db';
import { siteSettings } from './drizzle/schema';
import { eq } from 'drizzle-orm';
import { getAuthorizationUrl } from './server/youtube';

async function main() {
  const db = await getDb();
  if (!db) {
    console.error('❌ Database not available');
    process.exit(1);
  }

  // Get YouTube credentials
  const clientIdRow = await db.select().from(siteSettings).where(eq(siteSettings.settingKey, 'youtube_client_id')).limit(1);
  const clientSecretRow = await db.select().from(siteSettings).where(eq(siteSettings.settingKey, 'youtube_client_secret')).limit(1);

  const clientId = clientIdRow[0]?.settingValue;
  const clientSecret = clientSecretRow[0]?.settingValue;

  if (!clientId || !clientSecret) {
    console.error('❌ YouTube API credentials not configured');
    process.exit(1);
  }

  const credentials = {
    clientId,
    clientSecret,
    redirectUri: 'https://www.sportsradarltd.com/api/youtube/callback',
  };

  const authUrl = getAuthorizationUrl(credentials);

  console.log('\n🔗 YouTube Authorization URL:');
  console.log('\n' + authUrl + '\n');
  console.log('📋 Please open this URL in your browser to authorize YouTube access.');
  console.log('After authorization, you will be redirected back to the website.\n');
}

main().catch(console.error);
