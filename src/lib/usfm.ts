const BOOK_CODE_MAP: Record<string, string> = {
  genesis: "GEN",
  exodus: "EXO",
  leviticus: "LEV",
  numbers: "NUM",
  deuteronomy: "DEU",
  joshua: "JOS",
  judges: "JDG",
  ruth: "RUT",
  "1 samuel": "1SA",
  "2 samuel": "2SA",
  "1 kings": "1KI",
  "2 kings": "2KI",
  "1 chronicles": "1CH",
  "2 chronicles": "2CH",
  ezra: "EZR",
  nehemiah: "NEH",
  esther: "EST",
  job: "JOB",
  psalm: "PSA",
  psalms: "PSA",
  proverbs: "PRO",
  ecclesiastes: "ECC",
  "song of songs": "SNG",
  "song of solomon": "SNG",
  isaiah: "ISA",
  jeremiah: "JER",
  lamentations: "LAM",
  ezekiel: "EZK",
  daniel: "DAN",
  hosea: "HOS",
  joel: "JOL",
  amos: "AMO",
  obadiah: "OBA",
  jonah: "JON",
  micah: "MIC",
  nahum: "NAM",
  habakkuk: "HAB",
  zephaniah: "ZEP",
  haggai: "HAG",
  zechariah: "ZEC",
  malachi: "MAL",
  matthew: "MAT",
  mark: "MRK",
  luke: "LUK",
  john: "JHN",
  acts: "ACT",
  romans: "ROM",
  "1 corinthians": "1CO",
  "2 corinthians": "2CO",
  galatians: "GAL",
  ephesians: "EPH",
  philippians: "PHP",
  colossians: "COL",
  "1 thessalonians": "1TH",
  "2 thessalonians": "2TH",
  "1 timothy": "1TI",
  "2 timothy": "2TI",
  titus: "TIT",
  philemon: "PHM",
  hebrews: "HEB",
  james: "JAS",
  "1 peter": "1PE",
  "2 peter": "2PE",
  "1 john": "1JN",
  "2 john": "2JN",
  "3 john": "3JN",
  jude: "JUD",
  revelation: "REV",
};

function normalizeBookName(bookName: string): string {
  return bookName.trim().replace(/\s+/g, " ").toLowerCase();
}

function normalizeChapterVerse(chapterVerse: string): string | null {
  const trimmed = chapterVerse.trim();
  if (!trimmed) return null;

  // Supported patterns:
  // 3:16         -> chapter/verse
  // 23:1-6       -> verse range
  // 1            -> entire chapter
  if (!/^\d+(?::\d+(?:-\d+)?)?$/.test(trimmed)) return null;

  if (!trimmed.includes(":")) {
    return trimmed;
  }

  const [chapter, verse] = trimmed.split(":");
  return `${chapter}.${verse}`;
}

/**
 * Converts user-readable references like "John 3:16" to USFM references like "JHN.3.16".
 * Returns null for unsupported or invalid formats.
 */
export function toUsfmReference(reference: string): string | null {
  const trimmed = reference.trim();
  if (!trimmed) return null;

  const match = trimmed.match(/^(.*?)(\d+(?::\d+(?:-\d+)?)?)$/);
  if (!match) return null;

  const [, rawBook, rawChapterVerse] = match;
  const bookCode = BOOK_CODE_MAP[normalizeBookName(rawBook)];
  if (!bookCode) return null;

  const chapterVerse = normalizeChapterVerse(rawChapterVerse);
  if (!chapterVerse) return null;

  return `${bookCode}.${chapterVerse}`;
}
