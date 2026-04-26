import { describe, expect, it } from "vitest";
import {
  BIBLE_TRANSLATIONS,
  DEFAULT_BIBLE_VERSION,
  SUPPORTED_BIBLE_VERSIONS,
  normalizePreferredBibleVersion,
} from "@/lib/bibleVersions";

describe("bibleVersions", () => {
  it("normalizes missing and unsupported versions to default", () => {
    expect(normalizePreferredBibleVersion(undefined)).toBe(DEFAULT_BIBLE_VERSION);
    expect(normalizePreferredBibleVersion("ESV")).toBe("ESV");
    expect(normalizePreferredBibleVersion("random")).toBe(DEFAULT_BIBLE_VERSION);
  });

  it("keeps supported versions", () => {
    expect(normalizePreferredBibleVersion("niv")).toBe("NIV");
    expect(normalizePreferredBibleVersion("BSB")).toBe("BSB");
    expect(normalizePreferredBibleVersion("gnt")).toBe("GNT");
  });

  it("normalizes human-readable aliases", () => {
    expect(normalizePreferredBibleVersion("Amplified Bible")).toBe("AMP");
    expect(normalizePreferredBibleVersion("Good News Translation")).toBe("GNT");
    expect(normalizePreferredBibleVersion("New International Version")).toBe("NIV");
  });

  it("publishes only supported translations", () => {
    const values = BIBLE_TRANSLATIONS.map((x) => x.value);
    expect(values).toEqual([...SUPPORTED_BIBLE_VERSIONS]);
  });
});
