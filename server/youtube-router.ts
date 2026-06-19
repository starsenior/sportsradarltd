import { router, adminProcedure } from "./_core/trpc";
import { z } from "zod";
import * as youtube from "./youtube";
import { getDb } from "./db";
import { siteSettings } from "../drizzle/schema";
import { eq } from "drizzle-orm";

/**
 * Get YouTube credentials from database
 */
async function getYouTubeCredentials() {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const settings = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.settingKey, 'youtube_client_id'))
    .limit(1);
  
  const clientId = settings[0]?.settingValue;
  
  const secretSettings = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.settingKey, 'youtube_client_secret'))
    .limit(1);
  
  const clientSecret = secretSettings[0]?.settingValue;
  
  const tokenSettings = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.settingKey, 'youtube_access_token'))
    .limit(1);
  
  const accessToken = tokenSettings[0]?.settingValue;
  
  const refreshSettings = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.settingKey, 'youtube_refresh_token'))
    .limit(1);
  
  const refreshToken = refreshSettings[0]?.settingValue;

  if (!clientId || !clientSecret) {
    throw new Error('YouTube API credentials not configured');
  }

  // Use production URL as default for authorization (Google OAuth requires pre-registered URIs)
  // The callback handler will dynamically match the incoming request
  return {
    clientId,
    clientSecret,
    redirectUri: 'https://www.sportsradarltd.com/api/youtube/callback',
    accessToken,
    refreshToken,
  };
}

export const youtubeRouter = router({
  /**
   * Get YouTube OAuth authorization URL
   */
  getAuthUrl: adminProcedure.query(async () => {
    const credentials = await getYouTubeCredentials();
    const authUrl = youtube.getAuthorizationUrl(credentials);
    return { authUrl };
  }),

  /**
   * Save YouTube API credentials
   */
  saveCredentials: adminProcedure
    .input(
      z.object({
        clientId: z.string(),
        clientSecret: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error('Database not available');
      
      // Upsert client ID
      await db
        .insert(siteSettings)
        .values({
          settingKey: 'youtube_client_id',
          settingValue: input.clientId,
          description: 'YouTube API Client ID',
        })
        .onDuplicateKeyUpdate({
          set: {
            settingValue: input.clientId,
          },
        });

      // Upsert client secret
      await db
        .insert(siteSettings)
        .values({
          settingKey: 'youtube_client_secret',
          settingValue: input.clientSecret,
          description: 'YouTube API Client Secret',
        })
        .onDuplicateKeyUpdate({
          set: {
            settingValue: input.clientSecret,
          },
        });

      return { success: true };
    }),

  /**
   * Get current YouTube credentials status
   */
  getCredentialsStatus: adminProcedure.query(async () => {
    try {
      const credentials = await getYouTubeCredentials();
      return {
        configured: !!credentials.clientId && !!credentials.clientSecret,
        authorized: !!credentials.accessToken && !!credentials.refreshToken,
        clientId: credentials.clientId,
      };
    } catch (error) {
      return {
        configured: false,
        authorized: false,
        clientId: null,
      };
    }
  }),

  /**
   * Upload video to YouTube
   */
  uploadVideo: adminProcedure
    .input(
      z.object({
        videoData: z.string(), // Base64 encoded video
        title: z.string(),
        description: z.string(),
        tags: z.array(z.string()).optional(),
        privacyStatus: z.enum(['public', 'unlisted', 'private']).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const credentials = await getYouTubeCredentials();

      // Convert base64 to buffer
      const videoBuffer = Buffer.from(input.videoData.split(',')[1], 'base64');

      const result = await youtube.uploadVideoToYouTube(credentials, videoBuffer, {
        title: input.title,
        description: input.description,
        tags: input.tags,
        privacyStatus: input.privacyStatus || 'private',
      });

      return result;
    }),

  /**
   * Get video details from YouTube
   */
  getVideoDetails: adminProcedure
    .input(z.object({ videoId: z.string() }))
    .query(async ({ input }) => {
      const credentials = await getYouTubeCredentials();
      const details = await youtube.getVideoDetails(credentials, input.videoId);
      return details;
    }),

  /**
   * Delete video from YouTube
   */
  deleteVideo: adminProcedure
    .input(z.object({ videoId: z.string() }))
    .mutation(async ({ input }) => {
      const credentials = await getYouTubeCredentials();
      await youtube.deleteVideoFromYouTube(credentials, input.videoId);
      return { success: true };
    }),

  /**
   * Export all API credentials (plain text, not hidden)
   */
  exportCredentials: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');

    const allSettings = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.settingKey, 'youtube_client_id'))
      .limit(1);

    const clientId = allSettings[0]?.settingValue || '';

    const secretSettings = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.settingKey, 'youtube_client_secret'))
      .limit(1);

    const clientSecret = secretSettings[0]?.settingValue || '';

    const accessTokenSettings = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.settingKey, 'youtube_access_token'))
      .limit(1);

    const accessToken = accessTokenSettings[0]?.settingValue || '';

    const refreshTokenSettings = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.settingKey, 'youtube_refresh_token'))
      .limit(1);

    const refreshToken = refreshTokenSettings[0]?.settingValue || '';

    return {
      clientId,
      clientSecret,
      accessToken,
      refreshToken,
      redirectUri: 'https://www.sportsradarltd.com/api/youtube/callback',
    };
  }),
});
