import { ReactNode, useEffect, useRef, useState } from 'react';
import { Bold, Italic, Underline, List, ListOrdered, Link as LinkIcon, Heading1, Heading2, Quote, Undo2, Redo2, Eye, EyeOff, Image as ImageIcon, Music2, Video, Clapperboard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { sanitizeHtml } from '@/lib/sanitizeHtml';
import { createEmbedHtml } from '@/lib/mediaEmbeds';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  minHeight?: number;
  disabled?: boolean;
}

function applyCommand(command: string, value?: string) {
  document.execCommand(command, false, value);
}

export function RichTextEditor({ value, onChange, className, minHeight = 220, disabled = false }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    if (!editorRef.current) return;
    if (editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || '';
    }
  }, [value]);

  const focusEditor = () => editorRef.current?.focus();

  const updateValue = () => {
    if (!editorRef.current) return;
    onChange(sanitizeHtml(editorRef.current.innerHTML));
  };

  const withFocus = (cb: () => void) => {
    if (disabled) return;
    focusEditor();
    cb();
    updateValue();
  };

  const promptAndLink = () => {
    if (disabled) return;
    const url = window.prompt('Enter URL');
    if (!url) return;
    withFocus(() => applyCommand('createLink', url));
  };

  const promptAndInsertMedia = (title: string) => {
    if (disabled) return;
    const input = window.prompt(title);
    if (!input) return;
    const html = createEmbedHtml(input);
    if (!html) return;
    withFocus(() => applyCommand('insertHTML', html));
  };

  const toolbarBtn = (label: string, icon: ReactNode, onClick: () => void) => (
    <Button type="button" variant="outline" size="sm" className="h-8 px-2" onClick={onClick} title={label} disabled={disabled}>
      {icon}
    </Button>
  );

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex flex-wrap gap-1">
        {toolbarBtn('Bold', <Bold className="w-4 h-4" />, () => withFocus(() => applyCommand('bold')))}
        {toolbarBtn('Italic', <Italic className="w-4 h-4" />, () => withFocus(() => applyCommand('italic')))}
        {toolbarBtn('Underline', <Underline className="w-4 h-4" />, () => withFocus(() => applyCommand('underline')))}
        {toolbarBtn('Heading 1', <Heading1 className="w-4 h-4" />, () => withFocus(() => applyCommand('formatBlock', 'h1')))}
        {toolbarBtn('Heading 2', <Heading2 className="w-4 h-4" />, () => withFocus(() => applyCommand('formatBlock', 'h2')))}
        {toolbarBtn('Bullet List', <List className="w-4 h-4" />, () => withFocus(() => applyCommand('insertUnorderedList')))}
        {toolbarBtn('Numbered List', <ListOrdered className="w-4 h-4" />, () => withFocus(() => applyCommand('insertOrderedList')))}
        {toolbarBtn('Quote', <Quote className="w-4 h-4" />, () => withFocus(() => applyCommand('formatBlock', 'blockquote')))}
        {toolbarBtn('Link', <LinkIcon className="w-4 h-4" />, promptAndLink)}
        {toolbarBtn('Image URL', <ImageIcon className="w-4 h-4" />, () => promptAndInsertMedia('Paste image URL'))}
        {toolbarBtn('Audio URL', <Music2 className="w-4 h-4" />, () => promptAndInsertMedia('Paste audio URL or Spotify link'))}
        {toolbarBtn('Video URL', <Video className="w-4 h-4" />, () => promptAndInsertMedia('Paste video URL or YouTube link'))}
        {toolbarBtn('Embed URL', <Clapperboard className="w-4 h-4" />, () => promptAndInsertMedia('Paste a media URL (YouTube, Spotify, image, audio, video)'))}
        {toolbarBtn('Undo', <Undo2 className="w-4 h-4" />, () => withFocus(() => applyCommand('undo')))}
        {toolbarBtn('Redo', <Redo2 className="w-4 h-4" />, () => withFocus(() => applyCommand('redo')))}
        <Button type="button" variant="secondary" size="sm" className="h-8 ml-auto" onClick={() => setPreview((p) => !p)} disabled={disabled}>
          {preview ? <EyeOff className="w-4 h-4 mr-1" /> : <Eye className="w-4 h-4 mr-1" />}
          {preview ? 'Edit' : 'Preview'}
        </Button>
      </div>

      {preview ? (
        <div className="rounded-md border p-3 prose prose-sm max-w-none dark:prose-invert" dangerouslySetInnerHTML={{ __html: sanitizeHtml(value) }} />
      ) : (
        <div
          ref={editorRef}
          contentEditable={!disabled}
          suppressContentEditableWarning
          onInput={updateValue}
          className="rounded-md border p-3 text-sm leading-6 focus:outline-none focus:ring-2 focus:ring-accent/40 disabled:opacity-60"
          style={{ minHeight }}
          aria-disabled={disabled}
          tabIndex={disabled ? -1 : 0}
        />
      )}
    </div>
  );
}
