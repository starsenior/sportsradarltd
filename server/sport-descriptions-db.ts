import { getDb } from "./db";
import { sportDescriptions, sportSeoSections } from "../drizzle/schema";
import { eq } from "drizzle-orm";

export async function getSportDescription(sportName: string) {
  const db = await getDb();
  if (!db) return null;
  
  const [description] = await db
    .select()
    .from(sportDescriptions)
    .where(eq(sportDescriptions.sportName, sportName))
    .limit(1);
  return description || null;
}

export async function getAllSportDescriptions() {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(sportDescriptions);
}

export async function createSportDescription(data: {
  sportName: string;
  description: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const [result] = await db.insert(sportDescriptions).values(data);
  return result;
}

export async function updateSportDescription(sportName: string, description: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db
    .update(sportDescriptions)
    .set({ description, updatedAt: new Date() })
    .where(eq(sportDescriptions.sportName, sportName));
}

export async function deleteSportDescription(sportName: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db
    .delete(sportDescriptions)
    .where(eq(sportDescriptions.sportName, sportName));
}

export async function updateSportDisplayOrder(id: number, displayOrder: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db
    .update(sportDescriptions)
    .set({ displayOrder, updatedAt: new Date() })
    .where(eq(sportDescriptions.id, id));
}

export async function updateSportSEO(data: {
  sportName: string;
  seoH1?: string;
  seoMetaTitle?: string;
  seoMetaDescription?: string;
  seoPrimaryKeyword?: string;
  seoSecondaryKeywords?: string;
  seoLongTailKeywords?: string;
  seoHiddenKeywords?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const updateData: any = { updatedAt: new Date() };
  
  if (data.seoH1 !== undefined) updateData.seoH1 = data.seoH1;
  if (data.seoMetaTitle !== undefined) updateData.seoMetaTitle = data.seoMetaTitle;
  if (data.seoMetaDescription !== undefined) updateData.seoMetaDescription = data.seoMetaDescription;
  if (data.seoPrimaryKeyword !== undefined) updateData.seoPrimaryKeyword = data.seoPrimaryKeyword;
  if (data.seoSecondaryKeywords !== undefined) updateData.seoSecondaryKeywords = data.seoSecondaryKeywords;
  if (data.seoLongTailKeywords !== undefined) updateData.seoLongTailKeywords = data.seoLongTailKeywords;
  if (data.seoHiddenKeywords !== undefined) updateData.seoHiddenKeywords = data.seoHiddenKeywords;
  
  await db
    .update(sportDescriptions)
    .set(updateData)
    .where(eq(sportDescriptions.sportName, data.sportName));
}

// Sport SEO Sections Management

export async function getSportSEOSections(sportDescriptionId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select()
    .from(sportSeoSections)
    .where(eq(sportSeoSections.sportDescriptionId, sportDescriptionId))
    .orderBy(sportSeoSections.sectionOrder);
}

export async function createSportSEOSection(data: {
  sportDescriptionId: number;
  heading: string;
  content: string;
  sectionOrder: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const [result] = await db.insert(sportSeoSections).values(data);
  return result.insertId;
}

export async function updateSportSEOSection(data: {
  id: number;
  heading?: string;
  content?: string;
  sectionOrder?: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const updateData: any = { updatedAt: new Date() };
  if (data.heading !== undefined) updateData.heading = data.heading;
  if (data.content !== undefined) updateData.content = data.content;
  if (data.sectionOrder !== undefined) updateData.sectionOrder = data.sectionOrder;
  
  await db
    .update(sportSeoSections)
    .set(updateData)
    .where(eq(sportSeoSections.id, data.id));
}

export async function deleteSportSEOSection(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db
    .delete(sportSeoSections)
    .where(eq(sportSeoSections.id, id));
}

export async function reorderSportSEOSections(sections: Array<{ id: number; sectionOrder: number }>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  for (const section of sections) {
    await db
      .update(sportSeoSections)
      .set({ sectionOrder: section.sectionOrder, updatedAt: new Date() })
      .where(eq(sportSeoSections.id, section.id));
  }
}
