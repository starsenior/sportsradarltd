import { describe, it, expect, beforeAll } from 'vitest';
import { storagePut } from './s3-storage';
import * as fs from 'fs';
import * as path from 'path';

describe('Local File Storage', () => {
  it('should upload a file and return a valid URL', async () => {
    const testData = 'Test image data for S3 upload';
    const testKey = 'test-uploads/test-image.txt';
    
    const result = await storagePut(testKey, testData, 'text/plain');
    
    expect(result).toHaveProperty('key');
    expect(result).toHaveProperty('url');
    expect(result.key).toBe(testKey);
    expect(result.url).toMatch(/^https?:\/\//); // Should be a valid URL
  }, 30000); // 30 second timeout for upload

  it('should handle Buffer data', async () => {
    const buffer = Buffer.from('Buffer test data');
    const testKey = 'test-uploads/buffer-test.bin';
    
    const result = await storagePut(testKey, buffer, 'application/octet-stream');
    
    expect(result.key).toBe(testKey);
    expect(result.url).toMatch(/^https?:\/\//);
  }, 30000);

  it('should handle Uint8Array data', async () => {
    const uint8 = new Uint8Array([72, 101, 108, 108, 111]); // "Hello"
    const testKey = 'test-uploads/uint8-test.bin';
    
    const result = await storagePut(testKey, uint8, 'application/octet-stream');
    
    expect(result.key).toBe(testKey);
    expect(result.url).toMatch(/^https?:\/\//);
  }, 30000);

  it('should handle image upload simulation', async () => {
    // Simulate a small PNG image (1x1 transparent pixel)
    const pngData = Buffer.from([
      0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
      0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
      0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
      0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4,
      0x89, 0x00, 0x00, 0x00, 0x0A, 0x49, 0x44, 0x41,
      0x54, 0x78, 0x9C, 0x63, 0x00, 0x01, 0x00, 0x00,
      0x05, 0x00, 0x01, 0x0D, 0x0A, 0x2D, 0xB4, 0x00,
      0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE,
      0x42, 0x60, 0x82
    ]);
    
    const testKey = 'application-notes/test-upload.png';
    
    const result = await storagePut(testKey, pngData, 'image/png');
    
    expect(result.key).toBe(testKey);
    expect(result.url).toMatch(/^https?:\/\//);
    
    // Verify the URL is accessible
    const response = await fetch(result.url);
    expect(response.ok).toBe(true);
  }, 30000);
});
