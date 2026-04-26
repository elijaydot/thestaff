import type { BibleVersion } from "@/types/gratitude";

export const SUPPORTED_BIBLE_VERSIONS: readonly BibleVersion[] = [
  "ESV",
  "NIV",
  "KJV",
  "NKJV",
  "NLT",
  "NASB",
  "MSG",
  "AMP",
  "AMPC",
  "TPT",
  "BSB",
  "ASV",
  "GNT",
  "NRSV",
  "CSB",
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
  GNT: "GNT (Good News Translation)",
  NRSV: "NRSV (New Revised Standard Version)",
  CSB: "CSB (Christian Standard Bible)",
};

const VERSION_ALIASES: Record<string, BibleVersion> = {
  "AMPLIFIED": "AMP",
  "AMPLIFIED BIBLE": "AMP",
  "AMP CLASSIC": "AMPC",
  "AMPLIFIED CLASSIC": "AMPC",
  "GOOD NEWS": "GNT",
  "GOOD NEWS TRANSLATION": "GNT",
  "GOOD NEWS BIBLE": "GNT",
  "KING JAMES": "KJV",
  "NEW INTERNATIONAL VERSION": "NIV",
  "NEW KING JAMES VERSION": "NKJV",
  "NEW LIVING TRANSLATION": "NLT",
  "NEW AMERICAN STANDARD BIBLE": "NASB",
  "THE PASSION TRANSLATION": "TPT",
  "CHRISTIAN STANDARD BIBLE": "CSB",
};

export const BIBLE_TRANSLATIONS: { value: BibleVersion; label: string }[] =
  SUPPORTED_BIBLE_VERSIONS.map((value) => ({ value, label: VERSION_LABELS[value] }));

export function normalizePreferredBibleVersion(value?: string | null): BibleVersion {
  if (!value) return DEFAULT_BIBLE_VERSION;
  const upper = value.toUpperCase().trim();
  const alias = VERSION_ALIASES[upper];
  if (alias) return alias;
  const compact = upper.replace(/\s+/g, " ") as BibleVersion;
  const upperVersion = compact as BibleVersion;
  return SUPPORTED_BIBLE_VERSIONS.includes(upperVersion) ? upperVersion : DEFAULT_BIBLE_VERSION;
}
