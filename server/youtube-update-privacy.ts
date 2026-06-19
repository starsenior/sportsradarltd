import { google } from 'googleapis';

const youtube = google.youtube('v3');

interface YouTubeCredentials {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  accessToken?: string;
  refreshToken?: string;
}

/**
 * Create OAuth2 client with credentials
 */
function createOAuth2Client(credentials: YouTubeCredentials) {
  const oauth2Client = new google.auth.OAuth2(
    credentials.clientId,
    credentials.clientSecret,
    credentials.redirectUri
  );

  if (credentials.accessToken && credentials.refreshToken) {
    oauth2Client.setCredentials({
      access_token: credentials.accessToken,
      refresh_token: credentials.refreshToken,
    });
  }

  return oauth2Client;
}

/**
 * Update YouTube video privacy status
 */
export async function updateVideoPrivacy(
  credentials: YouTubeCredentials,
  videoId: string,
  privacyStatus: 'public' | 'unlisted' | 'private'
): Promise<void> {
  const oauth2Client = createOAuth2Client(credentials);

  await youtube.videos.update({
    auth: oauth2Client,
    part: ['status'],
    requestBody: {
      id: videoId,
      status: {
        privacyStatus,
      },
    },
  });
}
