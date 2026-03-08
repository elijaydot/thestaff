import { useMemo } from "react";
import { GratitudeEntry } from "@/types/gratitude";
import { cn } from "@/lib/utils";

interface WordCloudProps {
  entries: GratitudeEntry[];
  maxWords?: number;
}

// Common words to exclude
const STOP_WORDS = new Set([
  "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for",
  "of", "with", "by", "from", "as", "is", "was", "are", "were", "been",
  "be", "have", "has", "had", "do", "does", "did", "will", "would", "could",
  "should", "may", "might", "must", "shall", "can", "need", "dare", "ought",
  "used", "i", "me", "my", "myself", "we", "our", "ours", "ourselves", "you",
  "your", "yours", "yourself", "yourselves", "he", "him", "his", "himself",
  "she", "her", "hers", "herself", "it", "its", "itself", "they", "them",
  "their", "theirs", "themselves", "what", "which", "who", "whom", "this",
  "that", "these", "those", "am", "been", "being", "having", "doing", "would",
  "so", "than", "too", "very", "just", "also", "now", "here", "there", "when",
  "where", "why", "how", "all", "each", "every", "both", "few", "more", "most",
  "other", "some", "such", "no", "nor", "not", "only", "own", "same", "than",
  "too", "very", "just", "im", "ive", "dont", "cant", "wont", "about", "today",
  "really", "much", "get", "got", "going", "went", "come", "came", "make", "made",
]);

// Sacred/proper names that should always be capitalized specifically
const SACRED_NAMES: Record<string, string> = {
  god: "God", jesus: "Jesus", christ: "Christ", lord: "Lord",
  holy: "Holy", spirit: "Spirit", father: "Father", savior: "Savior",
  saviour: "Saviour", messiah: "Messiah", creator: "Creator",
  redeemer: "Redeemer", almighty: "Almighty", jehovah: "Jehovah",
  yahweh: "Yahweh", elohim: "Elohim", adonai: "Adonai",
  immanuel: "Immanuel", emmanuel: "Emmanuel", abba: "Abba",
};

function toProperCase(word: string): string {
  const lower = word.toLowerCase();
  if (SACRED_NAMES[lower]) return SACRED_NAMES[lower];
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

export function WordCloud({ entries, maxWords = 30 }: WordCloudProps) {
  const wordData = useMemo(() => {
    const wordCounts: Record<string, number> = {};

    entries.forEach((entry) => {
      const words = entry.content
        .toLowerCase()
        .replace(/[^\w\s]/g, "")
        .split(/\s+/)
        .filter((word) => word.length > 2 && !STOP_WORDS.has(word));

      words.forEach((word) => {
        wordCounts[word] = (wordCounts[word] || 0) + 1;
      });
    });

    const sorted = Object.entries(wordCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, maxWords);

    if (sorted.length === 0) return [];

    const maxCount = sorted[0][1];
    const minCount = sorted[sorted.length - 1][1];
    const range = maxCount - minCount || 1;

    return sorted.map(([word, count]) => ({
      word: toProperCase(word),
      count,
      size: 0.6 + ((count - minCount) / range) * 1.4,
    }));
  }, [entries, maxWords]);
  // Shuffle for visual variety
  const shuffledWords = useMemo(() => {
    if (wordData.length === 0) return [];
    return [...wordData].sort(() => Math.random() - 0.5);
  }, [wordData]);

  if (wordData.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Not enough entries to generate word cloud
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-3 py-4">
      {shuffledWords.map(({ word, count, size }) => (
        <span
          key={word}
          className={cn(
            "transition-all duration-300 hover:scale-110 cursor-default",
            size > 1.5 ? "text-accent font-semibold" :
            size > 1.0 ? "text-foreground font-medium" :
            "text-muted-foreground"
          )}
          style={{ fontSize: `${size}rem` }}
          title={`${word}: ${count} ${count === 1 ? "time" : "times"}`}
        >
          {word}
        </span>
      ))}
    </div>
  );
}
