import { FormEvent, useMemo, useState } from 'react';
import { Plus, UploadCloud, Archive, ToggleLeft, ToggleRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useAdminChallengeTemplates } from '@/hooks/useChallengeTemplates';

export function AdminChallengeTemplates() {
  const { toast } = useToast();
  const {
    templates,
    counts,
    loading,
    error,
    createTemplate,
    updateTemplate,
    importFromStaticCatalog,
    publishTemplate,
    archiveTemplate,
    unpublishTemplate,
    toggleTemplateActive,
  } = useAdminChallengeTemplates();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [theme, setTheme] = useState('');
  const [icon, setIcon] = useState('');
  const [durationDays, setDurationDays] = useState(7);
  const [tasksText, setTasksText] = useState('');
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editTheme, setEditTheme] = useState('');
  const [editIcon, setEditIcon] = useState('');
  const [editDurationDays, setEditDurationDays] = useState(7);
  const [editTasksText, setEditTasksText] = useState('');

  const getErrorMessage = (err: unknown) => {
    if (err && typeof err === 'object' && 'message' in err) {
      const maybeMessage = (err as { message?: unknown }).message;
      if (typeof maybeMessage === 'string') return maybeMessage;
    }
    return 'Try again.';
  };

  const sortedTemplates = useMemo(() => {
    return [...templates].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  }, [templates]);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;

    const tasks = tasksText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    try {
      setBusy(true);
      await createTemplate({
        name: name.trim(),
        description: description.trim(),
        durationDays,
        icon: icon.trim(),
        theme: theme.trim(),
        tasks,
      });
      setName('');
      setDescription('');
      setTheme('');
      setIcon('');
      setDurationDays(7);
      setTasksText('');
      toast({ title: 'Template created', description: 'Challenge template saved as draft.' });
    } catch (err: unknown) {
      toast({ title: 'Unable to create template', description: getErrorMessage(err), variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const handleAction = async (action: () => Promise<void>, successTitle: string) => {
    try {
      setBusy(true);
      await action();
      toast({ title: successTitle });
    } catch (err: unknown) {
      toast({ title: 'Action failed', description: getErrorMessage(err), variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const handleStartEdit = (templateId: string) => {
    const template = templates.find((item) => item.id === templateId);
    if (!template) return;

    setEditingId(template.id);
    setEditName(template.name);
    setEditDescription(template.description ?? '');
    setEditTheme(template.theme ?? '');
    setEditIcon(template.icon ?? '');
    setEditDurationDays(template.durationDays);
    setEditTasksText(template.tasks.map((task) => task.taskText).join('\n'));
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditName('');
    setEditDescription('');
    setEditTheme('');
    setEditIcon('');
    setEditDurationDays(7);
    setEditTasksText('');
  };

  const handleSaveEdit = async () => {
    if (!editingId || !editName.trim()) return;
    const tasks = editTasksText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    await handleAction(async () => {
      await updateTemplate(editingId, {
        name: editName.trim(),
        description: editDescription.trim(),
        durationDays: editDurationDays,
        icon: editIcon.trim(),
        theme: editTheme.trim(),
        tasks,
      });
      handleCancelEdit();
    }, 'Template updated');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Total</p><p className="text-2xl font-bold">{counts.total}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Draft</p><p className="text-2xl font-bold">{counts.draft}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Published</p><p className="text-2xl font-bold">{counts.published}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Archived</p><p className="text-2xl font-bold">{counts.archived}</p></CardContent></Card>
      </div>

      <div className="flex justify-end">
        <Button
          variant="outline"
          disabled={busy}
          onClick={() => handleAction(importFromStaticCatalog, 'Static challenges imported')}
        >
          Import Static Challenges
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Plus className="w-4 h-4" /> Create Challenge Template</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
              <Input placeholder="Theme" value={theme} onChange={(e) => setTheme(e.target.value)} />
              <Input placeholder="Icon (emoji)" value={icon} onChange={(e) => setIcon(e.target.value)} />
              <Input
                type="number"
                min={1}
                placeholder="Duration (days)"
                value={durationDays}
                onChange={(e) => setDurationDays(Math.max(1, Number(e.target.value || 1)))}
              />
            </div>
            <Textarea placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
            <Textarea
              placeholder="Tasks (one per line)"
              value={tasksText}
              onChange={(e) => setTasksText(e.target.value)}
              rows={6}
            />
            <Button type="submit" disabled={busy || !name.trim()}>Save Draft</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Templates</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading && <p className="text-sm text-muted-foreground">Loading templates...</p>}
          {!loading && error && <p className="text-sm text-destructive">{error}</p>}
          {!loading && !error && sortedTemplates.length === 0 && <p className="text-sm text-muted-foreground">No templates yet.</p>}

          {!loading && !error && sortedTemplates.map((template) => (
            <div key={template.id} className="border rounded-lg p-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              {editingId === template.id ? (
                <div className="w-full space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
                    <Input value={editTheme} onChange={(e) => setEditTheme(e.target.value)} />
                    <Input value={editIcon} onChange={(e) => setEditIcon(e.target.value)} />
                    <Input
                      type="number"
                      min={1}
                      value={editDurationDays}
                      onChange={(e) => setEditDurationDays(Math.max(1, Number(e.target.value || 1)))}
                    />
                  </div>
                  <Textarea rows={3} value={editDescription} onChange={(e) => setEditDescription(e.target.value)} />
                  <Textarea rows={6} value={editTasksText} onChange={(e) => setEditTasksText(e.target.value)} />
                  <div className="flex gap-2">
                    <Button size="sm" disabled={busy || !editName.trim()} onClick={handleSaveEdit}>Save</Button>
                    <Button size="sm" variant="outline" disabled={busy} onClick={handleCancelEdit}>Cancel</Button>
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <p className="font-medium">{template.name}</p>
                    <p className="text-xs text-muted-foreground">/{template.slug} • {template.durationDays} days • {template.tasks.length} tasks</p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline">{template.status}</Badge>
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => handleStartEdit(template.id)}>
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => handleAction(() => toggleTemplateActive(template.id, !template.isActive), template.isActive ? 'Template disabled' : 'Template enabled')}
                    >
                      {template.isActive ? <ToggleRight className="w-3.5 h-3.5 mr-1" /> : <ToggleLeft className="w-3.5 h-3.5 mr-1" />}
                      {template.isActive ? 'Active' : 'Inactive'}
                    </Button>
                    {template.status !== 'published' && (
                      <Button size="sm" variant="secondary" disabled={busy} onClick={() => handleAction(() => publishTemplate(template.id), 'Template published')}>
                        <UploadCloud className="w-3.5 h-3.5 mr-1" /> Publish
                      </Button>
                    )}
                    {template.status === 'published' && (
                      <Button size="sm" variant="outline" disabled={busy} onClick={() => handleAction(() => unpublishTemplate(template.id), 'Template moved to draft')}>
                        Unpublish
                      </Button>
                    )}
                    {template.status !== 'archived' && (
                      <Button size="sm" variant="destructive" disabled={busy} onClick={() => handleAction(() => archiveTemplate(template.id), 'Template archived')}>
                        <Archive className="w-3.5 h-3.5 mr-1" /> Archive
                      </Button>
                    )}
                  </div>
                </>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
