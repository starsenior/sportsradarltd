/**
 * Local File System Storage
 * Stores uploaded files on the server's local disk instead of S3
 * Files are served directly through Apache/Nginx
 */

import * as fs from 'fs';
import * as path from 'path';
import { promisify } from 'util';
import { ENV } from './_core/env';

const writeFile = promisify(fs.writeFile);
const mkdir = promisify(fs.mkdir);

// Base directory for uploads (relative to project root)
const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');

// Base URL for serving files
const getBaseUrl = (): string => {
  // Use BASE_URL from environment if set and is a proper URL
  if (ENV.baseUrl && ENV.baseUrl.startsWith('http')) {
    return ENV.baseUrl;
  }
  // In production, use the actual domain
  if (process.env.NODE_ENV === 'production') {
    return 'https://sportsradarltd.com';
  }
  // In development/test, use localhost
  const port = process.env.PORT || process.env.VITE_PORT || '3001';
  return `http://localhost:${port}`;
};

/**
 * Ensure directory exists, create if it doesn't
 */
async function ensureDirectory(dirPath: string): Promise<void> {
  try {
    await mkdir(dirPath, { recursive: true });
  } catch (error: any) {
    // Ignore error if directory already exists
    if (error.code !== 'EEXIST') {
      throw error;
    }
  }
}

/**
 * Save file to local storage
 * @param relKey - Relative path for the file (e.g., 'products/image.jpg')
 * @param data - File data as Buffer, Uint8Array, or string
 * @param contentType - MIME type of the file
 * @returns Object with file key and public URL
 */
export async function storagePut(
  relKey: string,
  data: Buffer | Uint8Array | string,
  contentType: string = 'application/octet-stream'
): Promise<{ key: string; url: string }> {
  // Sanitize the key to prevent directory traversal
  const sanitizedKey = relKey.replace(/\.\./g, '').replace(/^\/+/, '');
  
  // Full file path on disk
  const filePath = path.join(UPLOADS_DIR, sanitizedKey);
  
  // Ensure the directory exists
  const fileDir = path.dirname(filePath);
  await ensureDirectory(fileDir);
  
  // Convert data to Buffer if needed
  let buffer: Buffer;
  if (typeof data === 'string') {
    buffer = Buffer.from(data, 'utf-8');
  } else if (data instanceof Uint8Array) {
    buffer = Buffer.from(data);
  } else {
    buffer = data;
  }
  
  // Write file to disk
  await writeFile(filePath, buffer);
  
  // Generate public URL
  const baseUrl = getBaseUrl();
  const publicUrl = `${baseUrl}/uploads/${sanitizedKey}`;
  
  return {
    key: sanitizedKey,
    url: publicUrl,
  };
}

/**
 * Get public URL for a stored file
 * @param relKey - Relative path for the file
 * @param expiresIn - Not used for local storage (kept for compatibility)
 * @returns Object with file key and public URL
 */
export async function storageGet(
  relKey: string,
  expiresIn?: number
): Promise<{ key: string; url: string }> {
  const sanitizedKey = relKey.replace(/\.\./g, '').replace(/^\/+/, '');
  const baseUrl = getBaseUrl();
  const publicUrl = `${baseUrl}/uploads/${sanitizedKey}`;
  
  return {
    key: sanitizedKey,
    url: publicUrl,
  };
}

/**
 * Delete a file from local storage
 * @param relKey - Relative path for the file
 */
export async function storageDelete(relKey: string): Promise<void> {
  const sanitizedKey = relKey.replace(/\.\./g, '').replace(/^\/+/, '');
  const filePath = path.join(UPLOADS_DIR, sanitizedKey);
  
  try {
    await promisify(fs.unlink)(filePath);
  } catch (error: any) {
    // Ignore error if file doesn't exist
    if (error.code !== 'ENOENT') {
      console.error(`Failed to delete file ${relKey}:`, error);
    }
  }
}

/**
 * Initialize storage system
 * Creates necessary directories on server startup
 */
export async function initializeStorage(): Promise<void> {
  const directories = [
    'products',
    'media-library',
    'reviews',
    'registrations',
    'application-notes',
    'application-sections',
    'product-images',
    'generated',
    'invoices',
    'packing-slips',
  ];
  
  for (const dir of directories) {
    const dirPath = path.join(UPLOADS_DIR, dir);
    await ensureDirectory(dirPath);
  }
  
  console.log('✅ Local storage initialized:', UPLOADS_DIR);
}
