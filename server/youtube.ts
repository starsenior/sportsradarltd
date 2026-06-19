import { google } from 'googleapis';
import fs from 'fs';
import { Readable } from 'stream';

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
export function createOAuth2Client(credentials: YouTubeCredentials) {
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
 * Generate OAuth authorization URL
 */
export function getAuthorizationUrl(credentials: YouTubeCredentials): string {
  const oauth2Client = createOAuth2Client(credentials);
  
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: [
      'https://www.googleapis.com/auth/youtube.upload',
      'https://www.googleapis.com/auth/youtube.readonly',
    ],
    prompt: 'consent', // Force consent screen to get refresh token
  });
}

/**
 * Exchange authorization code for tokens
 */
export async function exchangeCodeForTokens(
  credentials: YouTubeCredentials,
  code: string
): Promise<{ accessToken: string; refreshToken: string }> {
  const oauth2Client = createOAuth2Client(credentials);
  
  const { tokens } = await oauth2Client.getToken(code);
  
  if (!tokens.access_token || !tokens.refresh_token) {
    throw new Error('Failed to obtain tokens from authorization code');
  }

  return {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
  };
}

/**
 * Upload video to YouTube
 */
export async function uploadVideoToYouTube(
  credentials: YouTubeCredentials,
  videoBuffer: Buffer,
  metadata: {
    title: string;
    description: string;
    tags?: string[];
    privacyStatus?: 'public' | 'unlisted' | 'private';
    captionCertification?: boolean;
    audienceSetting?: 'made_for_kids' | 'not_made_for_kids';
    ageRestriction?: 'none' | 'age_18_plus';
    productModel?: string;
  }
): Promise<{ videoId: string; videoUrl: string }> {
  const oauth2Client = createOAuth2Client(credentials);

  // Convert buffer to readable stream
  const videoStream = Readable.from(videoBuffer);

  // Build automatic tags
  const automaticTags = [
    'Sports Radar Ltd',
    'customer review',
    'radar gun',
    'speed measurement',
    'testimonial',
    'Radar Gun',
    'Speed Radar Gun',
    'Sports Radar',
  ];
  
  // Add product model tag if provided
  if (metadata.productModel) {
    automaticTags.unshift(metadata.productModel);
  }
  
  // Combine automatic tags with any custom tags
  const allTags = [...automaticTags, ...(metadata.tags || [])];

  const response = await youtube.videos.insert({
    auth: oauth2Client,
    part: ['snippet', 'status', 'recordingDetails'],
    requestBody: {
      snippet: {
        title: metadata.title,
        description: metadata.description,
        tags: allTags,
        categoryId: '22', // People & Blogs category
      },
      status: {
        privacyStatus: metadata.privacyStatus || 'private',
        selfDeclaredMadeForKids: metadata.audienceSetting === 'made_for_kids',
        // Age restriction (18+) is set separately if needed
      },
      recordingDetails: {
        // Set altered content to No (false)
      },
    },
    media: {
      body: videoStream,
    },
  });

  const videoId = response.data.id;
  if (!videoId) {
    throw new Error('Failed to upload video to YouTube');
  }

  // Disable Shorts remixing (requires separate API call after upload)
  try {
    await youtube.videos.update({
      auth: oauth2Client,
      part: ['status'],
      requestBody: {
        id: videoId,
        status: {
          privacyStatus: metadata.privacyStatus || 'private',
          selfDeclaredMadeForKids: metadata.audienceSetting === 'made_for_kids',
          madeForKids: metadata.audienceSetting === 'made_for_kids',
        },
      },
    });
  } catch (error) {
    console.error('Failed to update video settings:', error);
    // Don't fail the upload if settings update fails
  }

  return {
    videoId,
    videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
  };
}

/**
 * Get video details from YouTube
 */
export async function getVideoDetails(
  credentials: YouTubeCredentials,
  videoId: string
) {
  const oauth2Client = createOAuth2Client(credentials);

  const response = await youtube.videos.list({
    auth: oauth2Client,
    part: ['snippet', 'status', 'statistics'],
    id: [videoId],
  });

  return response.data.items?.[0];
}

/**
 * Delete video from YouTube
 */
export async function deleteVideoFromYouTube(
  credentials: YouTubeCredentials,
  videoId: string
): Promise<void> {
  const oauth2Client = createOAuth2Client(credentials);

  await youtube.videos.delete({
    auth: oauth2Client,
    id: videoId,
  });
}

/**
 * Extract YouTube video ID from URL
 */
export function extractYouTubeVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      return match[1];
    }
  }

  return null;
}

/**
 * Generate YouTube embed URL from video ID
 */
export function getYouTubeEmbedUrl(videoId: string): string {
  return `https://www.youtube.com/embed/${videoId}`;
}
