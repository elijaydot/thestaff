import { useState, useEffect } from 'react';
import { getDailyVerseReference, fetchVerseText, BibleVersion } from '@/data/verses';

export function useDailyVerse(version: BibleVersion = 'ESV') {
  const [data, setData] = useState<{ text: string; reference: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      try {
        setIsLoading(true);
        // Get the reference for today (rotates through local + extra list)
        const reference = getDailyVerseReference();
        
        // Fetch the text (checks local cache -> ESV API -> Free API)
        const text = await fetchVerseText(reference, version);
        
        if (isMounted) {
          setData({ reference, text });
          setError(null);
        }
      } catch (err) {
        if (isMounted) {
          console.error(err);
          setError('Could not load verse');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    load();

    return () => { isMounted = false; };
  }, [version]);

  return { data, isLoading, error };
}