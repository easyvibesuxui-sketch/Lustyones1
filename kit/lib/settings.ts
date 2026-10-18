import "server-only";
import { cache } from "react";
import { sql } from "./db";
import type { Bundles, Pricing, Trial, TierId } from "./plans";

export type ProcessorId = "test" | "ccbill" | "verotel";

export type Settings = {
  site_name: string;
  handle: string;
  tagline: string;
  bio: string;
  avatar_key: string | null;
  cover_key: string | null;
  accent: string;
  tiers: Record<TierId, number>;
  bundles: Bundles;
  trial: Trial;
  processor: ProcessorId;
  processor_config: Record<string, string>;
  descriptor: string;
  support_email: string;
  custodian: string;
  terms: string;
  privacy: string;
  updated_at: Date;
};

// The site's settings, read once per request. Null until the creator has finished /setup.
export const getSettings = cache(async (): Promise<Settings | null> => {
  const [row] = await sql<Settings[]>`select * from settings where id = 1`;
  return row ?? null;
});

export const pricing = (s: Settings): Pricing => ({ tiers: s.tiers, bundles: s.bundles, trial: s.trial });
