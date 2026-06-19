import { connect } from '@tidbcloud/serverless';
import 'dotenv/config';

const conn = connect({ url: process.env.DATABASE_URL });

try {
  const result = await conn.execute(
    'SELECT id, reviewerName, youtubeVideoId, media, videoCaption FROM reviews WHERE reviewerName LIKE "%Andy%"'
  );
  
  console.log('=== Andy Review Data ===');
  if (result.rows.length > 0) {
    const review = result.rows[0];
    console.log('ID:', review.id);
    console.log('Reviewer:', review.reviewerName);
    console.log('YouTube Video ID:', review.youtubeVideoId);
    console.log('Media field:', JSON.stringify(review.media, null, 2));
    console.log('Video Caption:', review.videoCaption);
  } else {
    console.log('No review found for Andy');
  }
} catch (error) {
  console.error('Error:', error);
} finally {
  await conn.close();
}
