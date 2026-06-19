import { uploadVideoToYouTube } from './server/youtube.js';
import { getDb } from './server/db.js';
import { apiKeys } from './drizzle/schema.js';
import { eq } from 'drizzle-orm';
import fs from 'fs';

async function main() {
  const videoPath = '/home/ubuntu/upload/AndyUptonTestimonial.mp4';
  
  console.log('Reading video file...');
  const videoBuffer = fs.readFileSync(videoPath);
  console.log(`Video size: ${(videoBuffer.length / 1024 / 1024).toFixed(2)} MB`);
  
  // Get YouTube credentials from database
  console.log('Fetching YouTube credentials...');
  const db = getDb();
  const apiKeyRecord = await db.select().from(apiKeys).where(eq(apiKeys.service, 'youtube')).limit(1);
  
  if (apiKeyRecord.length === 0) {
    throw new Error('YouTube API credentials not found in database');
  }
  
  const credentials = {
    clientId: apiKeyRecord[0].clientId,
    clientSecret: apiKeyRecord[0].clientSecret,
    redirectUri: apiKeyRecord[0].redirectUri,
    accessToken: apiKeyRecord[0].accessToken,
    refreshToken: apiKeyRecord[0].refreshToken
  };
  
  console.log('Uploading to YouTube...');
  const result = await uploadVideoToYouTube(
    credentials,
    videoBuffer,
    {
      title: 'Andy Upton - Sports Radar Ltd Testimonial',
      description: 'Customer testimonial from Andy Upton about Sports Radar Ltd radar guns. Perfect for SR5000 product and Whiffle Ball/Perforated Plastic Ball applications. All products made in America.',
      tags: ['Sports Radar Ltd', 'radar gun', 'testimonial', 'speed measurement', 'SR5000'],
      privacyStatus: 'public'
    }
  );
  
  console.log('Upload successful!');
  console.log('Video ID:', result.videoId);
  console.log('Video URL:', result.videoUrl);
  
  // Update Andy's review in database
  console.log('\nUpdating Andy Upton\'s review in database...');
  const { reviews } = await import('./drizzle/schema.js');
  
  // Find Andy's review
  const andyReview = await db.select().from(reviews).where(eq(reviews.reviewerName, 'Andy Upton')).limit(1);
  
  if (andyReview.length > 0) {
    await db.update(reviews)
      .set({
        youtubeVideoId: result.videoId,
        media: JSON.stringify([result.videoUrl])
      })
      .where(eq(reviews.id, andyReview[0].id));
    
    console.log('✅ Andy\'s review updated with YouTube video!');
    console.log('Review ID:', andyReview[0].id);
  } else {
    console.log('⚠️  Could not find Andy Upton\'s review in database');
  }
  
  process.exit(0);
}

main().catch(error => {
  console.error('Error:', error);
  process.exit(1);
});
