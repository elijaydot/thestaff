export const DEFAULT_YV_VERSION_ID = 3034;

type VersionLike = {
  id?: number;
  abbreviation?: string;
  localized_abbreviation?: string;
};

export function resolveYouVersionVersionId(
  versions: VersionLike[] | undefined,
  preferredVersion: string,
): number {
  const normalized = preferredVersion.trim().toUpperCase();

  const match = (versions || []).find((version) => {
    const abbreviation = String(version?.abbreviation || "").toUpperCase();
    const localized = String(version?.localized_abbreviation || "").toUpperCase();
    return abbreviation === normalized || localized === normalized;
  });

  return typeof match?.id === "number" ? match.id : DEFAULT_YV_VERSION_ID;
}