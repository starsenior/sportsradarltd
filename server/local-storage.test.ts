import { describe, it, expect, beforeAll } from 'vitest';
import { storagePut, storageGet } from './local-storage';
import * as fs from 'fs';
import * as path from 'path';

describe('Local Storage', () => {
  const testKey = 'test/test-file.txt';
  const testData = 'Hello, World!';
  const testContentType = 'text/plain';

  it('should upload a file and return URL', async () => {
    const result = await storagePut(testKey, testData, testContentType);
    
    expect(result).toHaveProperty('key');
    expect(result).toHaveProperty('url');
    expect(result.key).toBe(testKey);
    expect(result.url).toContain('/uploads/test/test-file.txt');
  });

  it('should save file to disk', async () => {
    await storagePut(testKey, testData, testContentType);
    
    const filePath = path.join(process.cwd(), 'public', 'uploads', testKey);
    const fileExists = fs.existsSync(filePath);
    
    expect(fileExists).toBe(true);
    
    if (fileExists) {
      const fileContent = fs.readFileSync(filePath, 'utf-8');
      expect(fileContent).toBe(testData);
    }
  });

  it('should handle Buffer data', async () => {
    const buffer = Buffer.from('Buffer test data');
    const result = await storagePut('test/buffer-test.bin', buffer, 'application/octet-stream');
    
    expect(result.key).toBe('test/buffer-test.bin');
    expect(result.url).toContain('/uploads/test/buffer-test.bin');
  });

  it('should handle Uint8Array data', async () => {
    const uint8 = new Uint8Array([72, 101, 108, 108, 111]); // "Hello"
    const result = await storagePut('test/uint8-test.bin', uint8, 'application/octet-stream');
    
    expect(result.key).toBe('test/uint8-test.bin');
    expect(result.url).toContain('/uploads/test/uint8-test.bin');
  });

  it('should sanitize keys to prevent directory traversal', async () => {
    const maliciousKey = '../../../etc/passwd';
    const result = await storagePut(maliciousKey, 'test', 'text/plain');
    
    // Should remove ../ and leading slashes
    expect(result.key).not.toContain('..');
    expect(result.key).toBe('etc/passwd');
  });

  it('should get URL for existing file', async () => {
    await storagePut(testKey, testData, testContentType);
    const result = await storageGet(testKey);
    
    expect(result.key).toBe(testKey);
    expect(result.url).toContain('/uploads/test/test-file.txt');
  });

  it('should create nested directories automatically', async () => {
    const nestedKey = 'deep/nested/path/file.txt';
    const result = await storagePut(nestedKey, 'nested test', 'text/plain');
    
    const filePath = path.join(process.cwd(), 'public', 'uploads', nestedKey);
    expect(fs.existsSync(filePath)).toBe(true);
  });
});
