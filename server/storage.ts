/**
 * Local File Storage
 * Stores files on the server's local disk in the public/uploads directory
 * Files are publicly accessible via direct URLs
 */

// Re-export all functions from local storage module
export { storagePut, storageGet, storageDelete, initializeStorage } from './s3-storage';
