"use server";

import { extractEntityProfile } from "@/lib/crawler";
import type { EntityProfile } from "@/lib/schemas";

export async function extractProductEntityProfile(
  targetUrl: string,
  userHintBrand?: string,
  userHintCategory?: string,
  userHintCompetitors: string[] = []
): Promise<EntityProfile> {
  if (!targetUrl || !targetUrl.trim()) {
    throw new Error("Target product URL is required.");
  }
  return extractEntityProfile(targetUrl, userHintBrand, userHintCategory, userHintCompetitors);
}
