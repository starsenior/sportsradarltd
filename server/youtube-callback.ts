import { Request, Response } from 'express';
import * as youtube from './youtube';
import { getDb } from './db';
import { siteSettings } from '../drizzle/schema';
import { eq } from 'drizzle-orm';

/**
 * Handle YouTube OAuth callback
 * This endpoint receives the authorization code from Google and exchanges it for tokens
 */
export async function handleYouTubeCallback(req: Request, res: Response) {
  try {
    const { code, error } = req.query;

    if (error) {
      return res.status(400).send(`
        <html>
          <body>
            <h1>Authorization Failed</h1>
            <p>Error: ${error}</p>
            <p><a href="/admin/settings">Return to Settings</a></p>
          </body>
        </html>
      `);
    }

    if (!code || typeof code !== 'string') {
      return res.status(400).send('Missing authorization code');
    }

    // Get credentials from database
    const db = await getDb();
    if (!db) {
      return res.status(500).send('Database not available');
    }

    const clientIdSettings = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.settingKey, 'youtube_client_id'))
      .limit(1);

    const clientSecretSettings = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.settingKey, 'youtube_client_secret'))
      .limit(1);

    const clientId = clientIdSettings[0]?.settingValue;
    const clientSecret = clientSecretSettings[0]?.settingValue;

    if (!clientId || !clientSecret) {
      return res.status(400).send('YouTube API credentials not configured');
    }

    // Get the redirect URI from the request (works for both dev and production)
    const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'https';
    const host = req.headers['x-forwarded-host'] || req.headers.host || 'www.sportsradarltd.com';
    const redirectUri = `${protocol}://${host}/api/youtube/callback`;

    // Exchange code for tokens
    const credentials = {
      clientId,
      clientSecret,
      redirectUri,
    };

    const tokens = await youtube.exchangeCodeForTokens(credentials, code);

    // Store tokens in database
    await db
      .insert(siteSettings)
      .values({
        settingKey: 'youtube_access_token',
        settingValue: tokens.accessToken,
        description: 'YouTube API Access Token',
      })
      .onDuplicateKeyUpdate({
        set: {
          settingValue: tokens.accessToken,
        },
      });

    await db
      .insert(siteSettings)
      .values({
        settingKey: 'youtube_refresh_token',
        settingValue: tokens.refreshToken,
        description: 'YouTube API Refresh Token',
      })
      .onDuplicateKeyUpdate({
        set: {
          settingValue: tokens.refreshToken,
        },
      });

    // Success page
    res.send(`
      <html>
        <head>
          <style>
            body {
              font-family: system-ui, -apple-system, sans-serif;
              max-width: 600px;
              margin: 50px auto;
              padding: 20px;
              text-align: center;
            }
            .success {
              color: #22c55e;
              font-size: 48px;
              margin-bottom: 20px;
            }
            h1 {
              color: #1f2937;
              margin-bottom: 10px;
            }
            p {
              color: #6b7280;
              margin-bottom: 30px;
            }
            a {
              display: inline-block;
              background: #2563eb;
              color: white;
              padding: 12px 24px;
              border-radius: 8px;
              text-decoration: none;
              font-weight: 500;
            }
            a:hover {
              background: #1d4ed8;
            }
          </style>
        </head>
        <body>
          <div class="success">✓</div>
          <h1>YouTube Authorization Successful!</h1>
          <p>Your YouTube account has been connected. You can now upload videos to YouTube from the admin panel.</p>
          <a href="/admin/settings">Return to Settings</a>
          <script>
            // Auto-close window after 3 seconds if opened in popup
            if (window.opener) {
              setTimeout(() => {
                window.opener.postMessage({ type: 'youtube_auth_success' }, '*');
                window.close();
              }, 3000);
            }
          </script>
        </body>
      </html>
    `);
  } catch (error) {
    console.error('YouTube callback error:', error);
    res.status(500).send(`
      <html>
        <body>
          <h1>Authorization Error</h1>
          <p>${error instanceof Error ? error.message : 'Unknown error'}</p>
          <p><a href="/admin/settings">Return to Settings</a></p>
        </body>
      </html>
    `);
  }
}
