import { connect } from '@tidbcloud/serverless';

const conn = connect({ url: process.env.DATABASE_URL });

const result = await conn.execute('SELECT id, reviewerName, youtubeVideoId, media FROM reviews WHERE reviewerName LIKE "%Andy%"');
console.log('Andy Review Data:');
console.log(JSON.stringify(result.rows, null, 2));

await conn.close();
