import { format, parseISO } from 'date-fns';
import { GratitudeEntry } from '@/types/gratitude';

function escapeCsv(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportToCsv(entries: GratitudeEntry[]): string {
  const headers = [
    'Date',
    'Content',
    'Categories',
    'Scripture Reference',
    'Is Prayer Request',
    'Is Answered',
    'Created At',
  ];

  const rows = entries
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .map((entry) => [
      format(parseISO(entry.date), 'yyyy-MM-dd'),
      escapeCsv(entry.content),
      escapeCsv(entry.categories.join('; ')),
      escapeCsv(entry.scripture?.reference || ''),
      entry.isPrayerRequest ? 'Yes' : 'No',
      entry.isAnswered ? 'Yes' : 'No',
      format(parseISO(entry.createdAt), 'yyyy-MM-dd HH:mm:ss'),
    ]);

  const csvContent = [
    headers.join(','),
    ...rows.map((row) => row.join(',')),
  ].join('\n');

  return csvContent;
}

export function downloadCsv(entries: GratitudeEntry[]) {
  const csv = exportToCsv(entries);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `the-staff-journal-${format(new Date(), 'yyyy-MM-dd')}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
