import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { GRATITUDE_CHALLENGES, GratitudeChallenge } from '@/data/challenges';

type ChallengeTaskRow = {
  day_number: number;
  task_text: string;
};

type ChallengeTemplateRow = {
  slug: string;
  name: string;
  description: string | null;
  duration_days: number;
  icon: string | null;
  theme: string | null;
  challenge_template_tasks?: unknown;
};

function isTaskRow(value: unknown): value is ChallengeTaskRow {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return typeof row.day_number === 'number' && typeof row.task_text === 'string';
}

function isTemplateRow(value: unknown): value is ChallengeTemplateRow {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.slug === 'string' &&
    typeof row.name === 'string' &&
    typeof row.duration_days === 'number'
  );
}

function buildDailyTasks(durationDays: number, tasks: ChallengeTaskRow[]): string[] {
  const sorted = [...tasks].sort((a, b) => a.day_number - b.day_number);
  const byDay = new Map(sorted.map((task) => [task.day_number, task.task_text]));

  const totalDays = Math.max(1, durationDays);
  const output: string[] = [];
  for (let day = 1; day <= totalDays; day += 1) {
    output.push(byDay.get(day) ?? `Practice intentional gratitude for day ${day}.`);
  }
  return output;
}

function mapTemplateToChallenge(row: ChallengeTemplateRow): GratitudeChallenge {
  const tasksRaw = Array.isArray(row.challenge_template_tasks)
    ? row.challenge_template_tasks.filter(isTaskRow)
    : [];

  return {
    id: row.slug,
    title: row.name,
    description: row.description ?? 'A guided gratitude challenge.',
    duration: row.duration_days,
    icon: row.icon ?? '✨',
    theme: row.theme ?? 'Gratitude',
    dailyTasks: buildDailyTasks(row.duration_days, tasksRaw),
  };
}

export function useChallengeCatalog() {
  const [challenges, setChallenges] = useState<GratitudeChallenge[]>(GRATITUDE_CHALLENGES);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<'database' | 'static'>('static');

  useEffect(() => {
    const run = async () => {
      setLoading(true);

      const { data, error } = await supabase
        .from('challenge_templates' as never)
        .select('slug, name, description, duration_days, icon, theme, challenge_template_tasks(day_number, task_text)')
        .eq('status', 'published')
        .eq('is_active', true)
        .order('updated_at', { ascending: false });

      if (error) {
        setChallenges(GRATITUDE_CHALLENGES);
        setSource('static');
        setLoading(false);
        return;
      }

      const mapped = (data ?? []).filter(isTemplateRow).map(mapTemplateToChallenge);
      if (mapped.length > 0) {
        setChallenges(mapped);
        setSource('database');
      } else {
        setChallenges(GRATITUDE_CHALLENGES);
        setSource('static');
      }

      setLoading(false);
    };

    run();
  }, []);

  const challengeMap = useMemo(() => {
    return new Map(challenges.map((challenge) => [challenge.id, challenge]));
  }, [challenges]);

  return { challenges, challengeMap, loading, source };
}
