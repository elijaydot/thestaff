export const DEFAULT_YV_VERSION_ID = 3034;

const VERSION_ALIASES: Record<string, string> = {
  "AMPLIFIED": "AMP",
  "AMPLIFIED BIBLE": "AMP",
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
};

type VersionLike = {
  id?: number;
  abbreviation?: string;
  localized_abbreviation?: string;
};

export function resolveYouVersionVersionId(
  versions: VersionLike[] | undefined,
  preferredVersion: string,
): number {
  const raw = preferredVersion.trim().toUpperCase();
  const normalized = VERSION_ALIASES[raw] || raw;

  const match = (versions || []).find((version) => {
    const abbreviation = String(version?.abbreviation || "").toUpperCase();
    const localized = String(version?.localized_abbreviation || "").toUpperCase();
    return abbreviation === normalized || localized === normalized;
  });

  return typeof match?.id === "number" ? match.id : DEFAULT_YV_VERSION_ID;
}