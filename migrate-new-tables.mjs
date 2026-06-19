#!/usr/bin/env node
import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as dotenv from 'dotenv';

dotenv.config();

const connection = await mysql.createConnection(process.env.DATABASE_URL);
const db = drizzle(connection);

console.log('Creating new tables...');

try {
  // Create case_studies table
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS case_studies (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      slug VARCHAR(255) NOT NULL UNIQUE,
      summary TEXT,
      content TEXT NOT NULL,
      featuredImage VARCHAR(512),
      customerName VARCHAR(255),
      industry VARCHAR(128),
      products TEXT,
      isPublished BOOLEAN NOT NULL DEFAULT FALSE,
      publishedAt TIMESTAMP NULL,
      metaTitle VARCHAR(255),
      metaDescription TEXT,
      metaKeywords TEXT,
      createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      createdBy INT
    )
  `);
  console.log('✓ case_studies table created');

  // Create rental_services table
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS rental_services (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      shortDescription TEXT,
      products TEXT,
      pricingInfo TEXT,
      terms TEXT,
      featuredImage VARCHAR(512),
      displayOrder INT NOT NULL DEFAULT 1,
      isPublished BOOLEAN NOT NULL DEFAULT FALSE,
      publishedAt TIMESTAMP NULL,
      metaTitle VARCHAR(255),
      metaDescription TEXT,
      metaKeywords TEXT,
      createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      createdBy INT
    )
  `);
  console.log('✓ rental_services table created');

  // Create blog_posts table
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS blog_posts (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      slug VARCHAR(255) NOT NULL UNIQUE,
      excerpt TEXT,
      content TEXT NOT NULL,
      featuredImage VARCHAR(512),
      author VARCHAR(255),
      authorId INT,
      category VARCHAR(128),
      tags TEXT,
      isPublished BOOLEAN NOT NULL DEFAULT FALSE,
      publishedAt TIMESTAMP NULL,
      metaTitle VARCHAR(255),
      metaDescription TEXT,
      metaKeywords TEXT,
      createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);
  console.log('✓ blog_posts table created');

  // Create social_media_links table
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS social_media_links (
      id INT AUTO_INCREMENT PRIMARY KEY,
      platform VARCHAR(64) NOT NULL,
      url VARCHAR(512) NOT NULL,
      icon VARCHAR(64) NOT NULL,
      displayOrder INT NOT NULL DEFAULT 1,
      isActive BOOLEAN NOT NULL DEFAULT TRUE,
      createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);
  console.log('✓ social_media_links table created');

  console.log('\n✅ All tables created successfully!');
} catch (error) {
  console.error('❌ Migration failed:', error);
  process.exit(1);
} finally {
  await connection.end();
}
