import { useMemo } from 'react';
import { GRATITUDE_VERSES_DATA } from '@/data/verses';
import { BibleVersion } from '@/types/gratitude';

const KEYWORD_TO_VERSES: Record<string, string[]> = {
  anxious: ['Philippians 4:6', 'Psalm 46:1'],
  fear: ['Psalm 23:4', 'Joshua 1:9'],
  healing: ['Psalm 147:7', 'James 1:17'],
  family: ['Colossians 3:15', 'Psalm 100:4'],
  provision: ['Psalm 23:1', 'Psalm 107:1'],
  work: ['Colossians 3:17', 'Ephesians 5:20'],
  grateful: ['1 Thessalonians 5:18', 'Psalm 100:4'],
  thanks: ['1 Thessalonians 5:18', 'Psalm 100:4', 'Psalm 107:1'],
  victory: ['2 Corinthians 2:14', 'Psalm 28:7'],
  prayer: ['Philippians 4:6', 'Philemon 1:4'],
  joy: ['Psalm 34:1', 'Psalm 95:2'],
  hope: ['Romans 12:12', 'Isaiah 40:31'],
  peace: ['Colossians 3:15', 'Philippians 4:6'],
  stress: ['Philippians 4:6', 'Psalm 46:1'],
  gratefulness: ['1 Thessalonians 5:18', 'Psalm 100:4'],
  thankful: ['1 Thessalonians 5:18', 'Psalm 107:1'],
  friendship: ['Colossians 3:15', 'Psalm 100:4'],
  children: ['Psalm 100:4', 'Colossians 3:15'],
};

const KEYWORD_ROOTS = Object.keys(KEYWORD_TO_VERSES);

export type GratitudeVerseSuggestion = {
  reference: string;
  text: string;
};

function normalizeToken(token: string) {
  return token
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

export function useGratitudeVerseSuggestions(
  content: string,
  maxSuggestions = 3,
  preferredVersion: BibleVersion = 'ESV',
) {
  return useMemo(() => {
    if (!content.trim()) return [] as GratitudeVerseSuggestion[];

    const words = content
      .split(/\s+/)
      .map(normalizeToken)
      .filter(Boolean);

    const matchedReferences = new Set<string>();
    for (const word of words) {
      const rootKeyword = KEYWORD_ROOTS.find((root) => {
        if (word === root) return true;
        if (word.startsWith(root)) return true;
        if (root.startsWith(word) && word.length >= 4) return true;
        return false;
      });

      const refs = rootKeyword ? KEYWORD_TO_VERSES[rootKeyword] : undefined;
      if (!refs) continue;
      refs.forEach((r) => matchedReferences.add(r));
      if (matchedReferences.size >= maxSuggestions) break;
    }

    if (matchedReferences.size === 0) {
      return [] as GratitudeVerseSuggestion[];
    }

    return Array.from(matchedReferences)
      .slice(0, maxSuggestions)
      .map((reference) => {
        const verse = GRATITUDE_VERSES_DATA.find((v) => v.reference === reference);
        return {
          reference,
          text: verse?.versions[preferredVersion] || verse?.versions.ESV || 'Verse text unavailable.',
        };
      });
  }, [content, maxSuggestions, preferredVersion]);
}
