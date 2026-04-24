import type { BibleVersion } from "@/types/gratitude";

export const SUPPORTED_BIBLE_VERSIONS: readonly BibleVersion[] = [
  "NIV",
  "KJV",
  "AMP",
  "AMPC",
  "TPT",
  "BSB",
  "ASV",
];

export const DEFAULT_BIBLE_VERSION: BibleVersion = "BSB";

const VERSION_LABELS: Record<BibleVersion, string> = {
  ESV: "ESV (English Standard Version)",
  NIV: "NIV (New International Version)",
  KJV: "KJV (King James Version)",
  NKJV: "NKJV (New King James Version)",
  NLT: "NLT (New Living Translation)",
  NASB: "NASB (New American Standard)",
  MSG: "MSG (The Message)",
  AMP: "AMP (Amplified Bible)",
  AMPC: "AMPC (Amplified Classic)",
  TPT: "TPT (The Passion Translation)",
  BSB: "BSB (Berean Standard Bible)",
  ASV: "ASV (American Standard Version)",
};

export const BIBLE_TRANSLATIONS: { value: BibleVersion; label: string }[] =
  SUPPORTED_BIBLE_VERSIONS.map((value) => ({ value, label: VERSION_LABELS[value] }));

export function normalizePreferredBibleVersion(value?: string | null): BibleVersion {
  if (!value) return DEFAULT_BIBLE_VERSION;
  const upper = value.toUpperCase() as BibleVersion;
  return SUPPORTED_BIBLE_VERSIONS.includes(upper) ? upper : DEFAULT_BIBLE_VERSION;
}
