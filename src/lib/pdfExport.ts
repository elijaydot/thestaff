import { jsPDF } from 'jspdf';
import { format, parseISO } from 'date-fns';
import { GratitudeEntry } from '@/types/gratitude';
import { saveBlobFile } from '@/lib/fileSave';

const COLORS = {
  primary: [139, 69, 19] as [number, number, number],     // Brown
  accent: [212, 175, 55] as [number, number, number],     // Gold
  text: [44, 24, 16] as [number, number, number],         // Dark brown
  muted: [120, 100, 80] as [number, number, number],      // Muted brown
  background: [250, 247, 242] as [number, number, number] // Cream
};

const CATEGORY_LABELS: Record<string, string> = {
  provision: "🍞 Provision",
  health: "💪 Health",
  relationships: "❤️ Relationships",
  spiritual: "✝️ Spiritual",
  nature: "🌿 Nature",
  work: "💼 Work",
  creativity: "🎨 Creativity",
  learning: "📚 Learning",
  other: "✨ Other"
};

export async function exportToPdf(entries: GratitudeEntry[], title: string = "My Gratitude Journal") {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const contentWidth = pageWidth - (margin * 2);
  let yPosition = margin;

  // Helper function to add a new page if needed
  const checkPageBreak = (neededHeight: number) => {
    if (yPosition + neededHeight > pageHeight - margin) {
      doc.addPage();
      yPosition = margin;
      addPageDecoration();
      return true;
    }
    return false;
  };

  // Add decorative border
  const addPageDecoration = () => {
    doc.setDrawColor(...COLORS.accent);
    doc.setLineWidth(0.5);
    doc.rect(10, 10, pageWidth - 20, pageHeight - 20);
    
    // Corner decorations
    const cornerSize = 8;
    const corners = [
      [10, 10], [pageWidth - 10, 10],
      [10, pageHeight - 10], [pageWidth - 10, pageHeight - 10]
    ];
    
    corners.forEach(([x, y]) => {
      doc.setFillColor(...COLORS.accent);
      doc.circle(x, y, 2, 'F');
    });
  };

  // === COVER PAGE ===
  addPageDecoration();
  
  // Staff symbol (simple cross/staff design)
  doc.setDrawColor(...COLORS.accent);
  doc.setLineWidth(2);
  doc.line(pageWidth / 2, 50, pageWidth / 2, 90);
  doc.line(pageWidth / 2 - 15, 60, pageWidth / 2 + 15, 60);
  
  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28);
  doc.setTextColor(...COLORS.primary);
  doc.text(title, pageWidth / 2, 110, { align: 'center' });
  
  // Subtitle
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(14);
  doc.setTextColor(...COLORS.muted);
  doc.text("A collection of grateful moments", pageWidth / 2, 125, { align: 'center' });
  
  // Scripture quote
  doc.setFontSize(11);
  doc.setFont('helvetica', 'italic');
  const scripture = '"Give thanks to the Lord, for he is good; his love endures forever."';
  doc.text(scripture, pageWidth / 2, 150, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.text("— Psalm 107:1", pageWidth / 2, 158, { align: 'center' });
  
  // Stats box
  const statsY = 180;
  doc.setDrawColor(...COLORS.accent);
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(margin + 20, statsY, contentWidth - 40, 40, 3, 3, 'FD');
  
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...COLORS.text);
  
  const totalEntries = entries.length;
  const prayerEntries = entries.filter(e => e.isPrayerRequest).length;
  const answeredPrayers = entries.filter(e => e.isPrayerRequest && e.isAnswered).length;
  
  const statsText = [
    `${totalEntries} Gratitude Entries`,
    `${prayerEntries} Prayer Requests`,
    `${answeredPrayers} Answered Prayers`
  ];
  
  statsText.forEach((text, i) => {
    doc.text(text, pageWidth / 2, statsY + 12 + (i * 10), { align: 'center' });
  });
  
  // Date range
  if (entries.length > 0) {
    const sortedEntries = [...entries].sort((a, b) => 
      new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    const firstDate = format(parseISO(sortedEntries[0].date), 'MMMM d, yyyy');
    const lastDate = format(parseISO(sortedEntries[sortedEntries.length - 1].date), 'MMMM d, yyyy');
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...COLORS.muted);
    doc.text(`${firstDate} — ${lastDate}`, pageWidth / 2, statsY + 50, { align: 'center' });
  }
  
  // Generated date
  doc.setFontSize(9);
  doc.text(`Generated on ${format(new Date(), 'MMMM d, yyyy')}`, pageWidth / 2, pageHeight - 25, { align: 'center' });

  // === ENTRIES PAGES ===
  // Sort entries by date (newest first)
  const sortedEntries = [...entries].sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  // Group entries by month
  const entriesByMonth = sortedEntries.reduce((acc, entry) => {
    const monthKey = format(parseISO(entry.date), 'MMMM yyyy');
    if (!acc[monthKey]) acc[monthKey] = [];
    acc[monthKey].push(entry);
    return acc;
  }, {} as Record<string, GratitudeEntry[]>);

  // Add each month's entries
  for (const [month, monthEntries] of Object.entries(entriesByMonth)) {
    doc.addPage();
    yPosition = margin;
    addPageDecoration();
    
    // Month header
    doc.setFillColor(...COLORS.primary);
    doc.roundedRect(margin, yPosition, contentWidth, 12, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(255, 255, 255);
    doc.text(month, pageWidth / 2, yPosition + 8.5, { align: 'center' });
    yPosition += 20;
    
    // Entries for this month
    for (const entry of monthEntries) {
      // Estimate height needed for this entry
      const entryDate = format(parseISO(entry.date), 'EEEE, MMMM d, yyyy');
      doc.setFontSize(10);
      const contentLines = doc.splitTextToSize(entry.content, contentWidth - 10);
      const estimatedHeight = 25 + (contentLines.length * 5) + (entry.categories.length > 0 ? 10 : 0) + (entry.scripture ? 15 : 0);
      
      checkPageBreak(estimatedHeight);
      
      // Entry container
      const entryStartY = yPosition;
      
      // Date with icon
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...COLORS.accent);
      doc.text(entryDate, margin + 2, yPosition + 5);
      
      // Prayer indicator
      if (entry.isPrayerRequest) {
        const prayerBadge = entry.isAnswered ? "🙏 Answered" : "🙏 Prayer";
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...COLORS.muted);
        doc.text(prayerBadge, pageWidth - margin - 2, yPosition + 5, { align: 'right' });
      }
      
      yPosition += 10;
      
      // Content
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(...COLORS.text);
      doc.text(contentLines, margin + 2, yPosition + 4);
      yPosition += contentLines.length * 5 + 4;
      
      // Categories
      if (entry.categories.length > 0) {
        doc.setFontSize(8);
        doc.setTextColor(...COLORS.muted);
        const categoryText = entry.categories
          .map(cat => CATEGORY_LABELS[cat.toLowerCase()] || cat)
          .join('  •  ');
        doc.text(categoryText, margin + 2, yPosition + 4);
        yPosition += 8;
      }
      
      // Scripture reference
      if (entry.scripture) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(9);
        doc.setTextColor(...COLORS.accent);
        const ref = entry.scripture;
        const scriptureText = `📖 ${ref.reference || `${ref.book} ${ref.chapter}:${ref.verse}`}`;
        doc.text(scriptureText, margin + 2, yPosition + 4);
        yPosition += 6;
      }
      
      // Separator line
      yPosition += 4;
      doc.setDrawColor(...COLORS.accent);
      doc.setLineWidth(0.2);
      doc.line(margin + 20, yPosition, pageWidth - margin - 20, yPosition);
      yPosition += 8;
    }
  }

  // === ANSWERED PRAYERS SECTION ===
  const answeredPrayersList = entries.filter(e => e.isPrayerRequest && e.isAnswered);
  
  if (answeredPrayersList.length > 0) {
    doc.addPage();
    yPosition = margin;
    addPageDecoration();
    
    // Section Header
    doc.setFillColor(...COLORS.accent);
    doc.roundedRect(margin, yPosition, contentWidth, 12, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(255, 255, 255);
    doc.text("Answered Prayers", pageWidth / 2, yPosition + 8.5, { align: 'center' });
    yPosition += 25;

    for (const entry of answeredPrayersList) {
      const entryDate = format(parseISO(entry.date), 'MMMM d, yyyy');
      
      doc.setFontSize(10);
      const contentLines = doc.splitTextToSize(entry.content, contentWidth - 10);
      const estimatedHeight = 20 + (contentLines.length * 5);
      
      checkPageBreak(estimatedHeight);

      // Date
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...COLORS.primary);
      doc.text(entryDate, margin + 2, yPosition);
      yPosition += 6;

      // Content
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...COLORS.text);
      doc.text(contentLines, margin + 2, yPosition);
      yPosition += (contentLines.length * 5) + 8;
      
      // Separator
      doc.setDrawColor(...COLORS.muted);
      doc.setLineWidth(0.1);
      doc.line(margin + 10, yPosition - 4, pageWidth - margin - 10, yPosition - 4);
    }
  }

  // === FINAL PAGE - CLOSING ===
  doc.addPage();
  addPageDecoration();
  
  // Closing message
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(14);
  doc.setTextColor(...COLORS.primary);
  doc.text("May these moments of gratitude", pageWidth / 2, pageHeight / 2 - 20, { align: 'center' });
  doc.text("remind you of God's faithfulness", pageWidth / 2, pageHeight / 2 - 8, { align: 'center' });
  doc.text("in every season of life.", pageWidth / 2, pageHeight / 2 + 4, { align: 'center' });
  
  // Final scripture
  doc.setFontSize(11);
  doc.setTextColor(...COLORS.muted);
  doc.text('"In everything give thanks."', pageWidth / 2, pageHeight / 2 + 30, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text("— 1 Thessalonians 5:18", pageWidth / 2, pageHeight / 2 + 38, { align: 'center' });

  // Save/share the PDF in a platform-safe way
  const fileName = `the-staff-journal-${format(new Date(), 'yyyy-MM-dd')}.pdf`;
  const pdfBlob = doc.output('blob');
  await saveBlobFile(pdfBlob, fileName, {
    title: 'Export PDF',
    dialogTitle: 'Save PDF file',
    mimeType: 'application/pdf',
  });
  
  return fileName;
}
