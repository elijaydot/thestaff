import { describe, expect, it } from "vitest";
import { toUsfmReference } from "@/lib/usfm";

describe("toUsfmReference", () => {
  it("converts single verse references", () => {
    expect(toUsfmReference("John 3:16")).toBe("JHN.3.16");
    expect(toUsfmReference("1 Thessalonians 5:18")).toBe("1TH.5.18");
  });

  it("converts verse ranges and chapter-only references", () => {
    expect(toUsfmReference("Psalm 23:1-6")).toBe("PSA.23.1-6");
    expect(toUsfmReference("Genesis 1")).toBe("GEN.1");
  });

  it("returns null for unknown books or malformed references", () => {
    expect(toUsfmReference("NotABook 1:1")).toBeNull();
    expect(toUsfmReference("John three:sixteen")).toBeNull();
    expect(toUsfmReference("")).toBeNull();
  });
});
