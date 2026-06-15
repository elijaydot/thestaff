import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { GRATITUDE_CHALLENGES } from '@/data/challenges';

export interface ChallengeTemplateTask {
  id: string;
  dayNumber: number;
  taskText: string;
}

export interface ChallengeTemplate {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  durationDays: number;
  icon: string | null;
  theme: string | null;
  status: 'draft' | 'published' | 'archived';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  tasks: ChallengeTemplateTask[];
}

type ChallengeTaskRow = {
  id: string;
  day_number: number;
  task_text: string;
};

type ChallengeTemplateRow = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  duration_days: number;
  icon: string | null;
  theme: string | null;
  status: 'draft' | 'published' | 'archived';
  is_active: boolean;
  created_at: string;
  updated_at: string;
  challenge_template_tasks?: unknown;
};

function isTaskRow(value: unknown): value is ChallengeTaskRow {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return typeof row.id === 'string' && typeof row.day_number === 'number' && typeof row.task_text === 'string';
}

function isTemplateRow(value: unknown): value is ChallengeTemplateRow {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === 'string' &&
    typeof row.slug === 'string' &&
    typeof row.name === 'string' &&
    typeof row.duration_days === 'number' &&
    typeof row.status === 'string' &&
    typeof row.is_active === 'boolean' &&
    typeof row.created_at === 'string' &&
    typeof row.updated_at === 'string'
  );
}

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function mapTemplate(row: ChallengeTemplateRow): ChallengeTemplate {
  const tasksRaw = Array.isArray(row.challenge_template_tasks) ? row.challenge_template_tasks : [];
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description ?? null,
    durationDays: row.duration_days,
    icon: row.icon ?? null,
    theme: row.theme ?? null,
    status: row.status,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    tasks: tasksRaw
      .filter(isTaskRow)
      .map((task) => ({
        id: task.id,
        dayNumber: task.day_number,
        taskText: task.task_text,
      }))
      .sort((a: ChallengeTemplateTask, b: ChallengeTemplateTask) => a.dayNumber - b.dayNumber),
  };
}

export function useChallengeTemplates() {
  const [templates, setTemplates] = useState<ChallengeTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    const { data, error: queryError } = await supabase
      .from('challenge_templates' as never)
      .select('id, slug, name, description, duration_days, icon, theme, status, is_active, created_at, updated_at, challenge_template_tasks(id, day_number, task_text)')
      .eq('status', 'published')
      .eq('is_active', true)
      .order('updated_at', { ascending: false });

    if (queryError) {
      setError(queryError.message);
      setTemplates([]);
      setLoading(false);
      return;
    }

    setTemplates((data ?? []).filter(isTemplateRow).map(mapTemplate));
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { templates, loading, error, reload: load };
}

export function useAdminChallengeTemplates() {
  const { user } = useAuth();
  const [templates, setTemplates] = useState<ChallengeTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    const { data, error: queryError } = await supabase
      .from('challenge_templates' as never)
      .select('id, slug, name, description, duration_days, icon, theme, status, is_active, created_at, updated_at, challenge_template_tasks(id, day_number, task_text)')
      .order('updated_at', { ascending: false });

    if (queryError) {
      setError(queryError.message);
      setTemplates([]);
      setLoading(false);
      return;
    }

    setTemplates((data ?? []).filter(isTemplateRow).map(mapTemplate));
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const createTemplate = useCallback(async (input: {
    name: string;
    description?: string;
    durationDays: number;
    icon?: string;
    theme?: string;
    tasks: string[];
  }) => {
    const slug = toSlug(input.name);

    const { data: template, error: templateError } = await supabase
      .from('challenge_templates' as never)
      .insert({
        slug,
        name: input.name.trim(),
        description: input.description?.trim() || null,
        duration_days: input.durationDays,
        icon: input.icon?.trim() || null,
        theme: input.theme?.trim() || null,
        status: 'draft',
        is_active: true,
        created_by: user?.id ?? null,
        updated_by: user?.id ?? null,
      })
      .select('id')
      .single();

    if (templateError) throw templateError;

    const normalizedTasks = input.tasks.map((task) => task.trim()).filter(Boolean);
    if (normalizedTasks.length > 0) {
      const rows = normalizedTasks.map((taskText, index) => ({
        template_id: template.id,
        day_number: index + 1,
        task_text: taskText,
      }));

      const { error: tasksError } = await supabase.from('challenge_template_tasks' as never).insert(rows as unknown as never);
      if (tasksError) throw tasksError;
    }

    await load();
  }, [load, user?.id]);

  const updateTemplate = useCallback(async (
    id: string,
    input: {
      name: string;
      description?: string;
      durationDays: number;
      icon?: string;
      theme?: string;
      tasks: string[];
    },
  ) => {
    const slug = toSlug(input.name);

    const { error: templateError } = await supabase
      .from('challenge_templates' as never)
      .update({
        slug,
        name: input.name.trim(),
        description: input.description?.trim() || null,
        duration_days: input.durationDays,
        icon: input.icon?.trim() || null,
        theme: input.theme?.trim() || null,
        updated_by: user?.id ?? null,
      })
      .eq('id', id);

    if (templateError) throw templateError;

    const { error: deleteTasksError } = await supabase
      .from('challenge_template_tasks' as never)
      .delete()
      .eq('template_id', id);

    if (deleteTasksError) throw deleteTasksError;

    const normalizedTasks = input.tasks.map((task) => task.trim()).filter(Boolean);
    if (normalizedTasks.length > 0) {
      const rows = normalizedTasks.map((taskText, index) => ({
        template_id: id,
        day_number: index + 1,
        task_text: taskText,
      }));

      const { error: tasksError } = await supabase
        .from('challenge_template_tasks' as never)
        .insert(rows as unknown as never);

      if (tasksError) throw tasksError;
    }

    await load();
  }, [load, user?.id]);

  const setTemplateStatus = useCallback(async (id: string, status: ChallengeTemplate['status']) => {
    const { error: updateError } = await supabase
      .from('challenge_templates' as never)
      .update({ status, updated_by: user?.id ?? null })
      .eq('id', id);

    if (updateError) throw updateError;
    await load();
  }, [load, user?.id]);

  const setTemplateActive = useCallback(async (id: string, isActive: boolean) => {
    const { error: updateError } = await supabase
      .from('challenge_templates' as never)
      .update({ is_active: isActive, updated_by: user?.id ?? null })
      .eq('id', id);

    if (updateError) throw updateError;
    await load();
  }, [load, user?.id]);

  const counts = useMemo(() => {
    return {
      total: templates.length,
      draft: templates.filter((t) => t.status === 'draft').length,
      published: templates.filter((t) => t.status === 'published').length,
      archived: templates.filter((t) => t.status === 'archived').length,
    };
  }, [templates]);

  const importFromStaticCatalog = useCallback(async () => {
    for (const challenge of GRATITUDE_CHALLENGES) {
      const { data: template, error: upsertError } = await supabase
        .from('challenge_templates' as never)
        .upsert({
          slug: toSlug(challenge.id),
          name: challenge.title,
          description: challenge.description,
          duration_days: challenge.duration,
          icon: challenge.icon,
          theme: challenge.theme,
          status: 'published',
          is_active: true,
          created_by: user?.id ?? null,
          updated_by: user?.id ?? null,
        } as unknown as never, { onConflict: 'slug' })
        .select('id')
        .single();

      if (upsertError) throw upsertError;

      const { error: clearTasksError } = await supabase
        .from('challenge_template_tasks' as never)
        .delete()
        .eq('template_id', template.id);

      if (clearTasksError) throw clearTasksError;

      const taskRows = challenge.dailyTasks.map((taskText, index) => ({
        template_id: template.id,
        day_number: index + 1,
        task_text: taskText,
      }));

      if (taskRows.length > 0) {
        const { error: insertTasksError } = await supabase
          .from('challenge_template_tasks' as never)
          .insert(taskRows as unknown as never);

        if (insertTasksError) throw insertTasksError;
      }
    }

    await load();
  }, [load, user?.id]);

  return {
    templates,
    counts,
    loading,
    error,
    reload: load,
    createTemplate,
    updateTemplate,
    importFromStaticCatalog,
    publishTemplate: (id: string) => setTemplateStatus(id, 'published'),
    archiveTemplate: (id: string) => setTemplateStatus(id, 'archived'),
    unpublishTemplate: (id: string) => setTemplateStatus(id, 'draft'),
    toggleTemplateActive: setTemplateActive,
  };
}
