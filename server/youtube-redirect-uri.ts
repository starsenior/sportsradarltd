/**
 * Get the correct YouTube OAuth redirect URI based on the current environment
 * Works in both development and production (HostGator deployment)
 */
export function getYouTubeRedirectUri(): string {
  // In production, use the production domain
  if (process.env.NODE_ENV === 'production') {
    return 'https://www.sportsradarltd.com/api/youtube/callback';
  }
  
  // In development, use BASE_URL if set, otherwise localhost
  const baseUrl = process.env.BASE_URL;
  if (baseUrl && baseUrl.startsWith('http')) {
    return `${baseUrl}/api/youtube/callback`;
  }
  
  // Fallback to localhost for local development
  const port = process.env.PORT || '3000';
  return `http://localhost:${port}/api/youtube/callback`;
}
