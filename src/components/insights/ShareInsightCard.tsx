 import { useRef, useState, useEffect } from "react";
 import { Share2, Download, X, Loader2 } from "lucide-react";
 import { Button } from "@/components/ui/button";
 import {
   Dialog,
   DialogContent,
   DialogHeader,
   DialogTitle,
 } from "@/components/ui/dialog";
import { useNativeShare } from "@/hooks/useNativeShare";
import { useNativeHaptics } from "@/hooks/useNativeHaptics";
 import { useToast } from "@/hooks/use-toast";
 import staffLogo from "@/assets/staff-logo.png";
 import { saveBlobFile } from "@/lib/fileSave";
 
 interface ShareInsightCardProps {
   insight: string;
   type: string;
   open: boolean;
   onOpenChange: (open: boolean) => void;
 }
 
 const TYPE_LABELS: Record<string, string> = {
   weekly_summary: "Weekly Summary",
   pattern_analysis: "Pattern Analysis",
   personalized_encouragement: "Encouragement",
   spiritual_reflection: "Spiritual Reflection",
 };
 
 const TYPE_COLORS: Record<string, { bg: string; accent: string }> = {
   weekly_summary: { bg: "#FEF3C7", accent: "#D97706" },
   pattern_analysis: { bg: "#DBEAFE", accent: "#2563EB" },
   personalized_encouragement: { bg: "#FCE7F3", accent: "#DB2777" },
   spiritual_reflection: { bg: "#E9D5FF", accent: "#9333EA" },
 };
 
 export function ShareInsightCard({ insight, type, open, onOpenChange }: ShareInsightCardProps) {
   const canvasRef = useRef<HTMLCanvasElement>(null);
   const [generating, setGenerating] = useState(false);
   const [imageUrl, setImageUrl] = useState<string | null>(null);
  const { share } = useNativeShare();
  const { impact } = useNativeHaptics();
  const { toast } = useToast();
 
   useEffect(() => {
     if (open && insight) {
       generateCard();
     }
     return () => {
       if (imageUrl) {
         URL.revokeObjectURL(imageUrl);
       }
     };
   }, [open, insight]);
 
   const wrapText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] => {
     // Remove markdown symbols for cleaner display
     const cleanText = text
       .replace(/^#{1,6}\s*/gm, '')
       .replace(/\*\*(.*?)\*\*/g, '$1')
       .replace(/\*(.*?)\*/g, '$1')
       .replace(/^[-*]\s+/gm, '• ')
       .replace(/\n{3,}/g, '\n\n');
     
     const paragraphs = cleanText.split('\n');
     const lines: string[] = [];
     
     for (const paragraph of paragraphs) {
       if (paragraph.trim() === '') {
         lines.push('');
         continue;
       }
       
       const words = paragraph.split(' ');
       let currentLine = '';
       
       for (const word of words) {
         const testLine = currentLine ? `${currentLine} ${word}` : word;
         const metrics = ctx.measureText(testLine);
         
         if (metrics.width > maxWidth && currentLine) {
           lines.push(currentLine);
           currentLine = word;
         } else {
           currentLine = testLine;
         }
       }
       
       if (currentLine) {
         lines.push(currentLine);
       }
     }
     
     return lines;
   };
 
   const generateCard = async () => {
     const canvas = canvasRef.current;
     if (!canvas) return;
 
     setGenerating(true);
     const ctx = canvas.getContext("2d");
     if (!ctx) return;
 
    const width = 800;
      const padding = 50;
      const colors = TYPE_COLORS[type] || TYPE_COLORS.weekly_summary;
      
      // Measure text to determine height - use temp canvas for measurement
      canvas.width = width;
      canvas.height = 100;
      ctx.font = "18px Georgia, serif";
      const textLines = wrapText(ctx, insight, width - padding * 2);
      const lineHeight = 28;
      
      // Calculate actual height needed for ALL text
      let totalTextHeight = 0;
      for (const line of textLines) {
        totalTextHeight += line === '' ? lineHeight / 2 : lineHeight;
      }
      
      const height = Math.max(500, totalTextHeight + 220);
      
      canvas.width = width;
      canvas.height = height;
      
      // Re-set font after canvas resize (resets context)
      ctx.font = "18px Georgia, serif";
 
     // Background gradient
     const gradient = ctx.createLinearGradient(0, 0, 0, height);
     gradient.addColorStop(0, colors.bg);
     gradient.addColorStop(1, "#FFFFFF");
     ctx.fillStyle = gradient;
     ctx.fillRect(0, 0, width, height);
 
     // Decorative border
     ctx.strokeStyle = colors.accent;
     ctx.lineWidth = 3;
     ctx.strokeRect(20, 20, width - 40, height - 40);
 
     // Inner decorative line
     ctx.strokeStyle = `${colors.accent}40`;
     ctx.lineWidth = 1;
     ctx.strokeRect(30, 30, width - 60, height - 60);
 
     // Type label badge
     const label = TYPE_LABELS[type] || "Insight";
     ctx.font = "bold 14px system-ui, sans-serif";
     const labelWidth = ctx.measureText(label).width + 24;
     
     ctx.fillStyle = colors.accent;
     const badgeX = (width - labelWidth) / 2;
     ctx.beginPath();
     ctx.roundRect(badgeX, 50, labelWidth, 30, 15);
     ctx.fill();
     
     ctx.fillStyle = "#FFFFFF";
     ctx.textAlign = "center";
     ctx.fillText(label, width / 2, 70);
 
     // Insight text
     ctx.font = "18px Georgia, serif";
     ctx.fillStyle = "#374151";
     ctx.textAlign = "left";
     
      let y = 110;
      for (const line of textLines) {
        if (line === '') {
          y += lineHeight / 2;
        } else {
          ctx.fillText(line, padding, y);
          y += lineHeight;
        }
      }
 
     // Load and draw logo
     try {
       const logo = new Image();
       logo.crossOrigin = "anonymous";
       await new Promise((resolve, reject) => {
         logo.onload = resolve;
         logo.onerror = reject;
         logo.src = staffLogo;
       });
 
       const logoSize = 40;
       ctx.drawImage(logo, width - padding - logoSize, height - 70, logoSize, logoSize);
     } catch (e) {
       // Logo load failed — non-critical
     }
 
     // Branding text
     ctx.font = "italic 14px Georgia, serif";
     ctx.fillStyle = colors.accent;
     ctx.textAlign = "left";
     ctx.fillText("THE STAFF • AI Insight", padding, height - 45);
 
     // Date
     ctx.font = "12px system-ui, sans-serif";
     ctx.fillStyle = "#9CA3AF";
     ctx.fillText(new Date().toLocaleDateString("en-US", { 
       month: "long", 
       day: "numeric", 
       year: "numeric" 
     }), padding, height - 25);
 
      // Use blob for better quality and reliable download
      canvas.toBlob((blob) => {
        if (blob) {
          if (imageUrl) URL.revokeObjectURL(imageUrl);
          const url = URL.createObjectURL(blob);
          setImageUrl(url);
        }
        setGenerating(false);
      }, "image/png");
   };
 
  const handleDownload = async () => {
    if (!imageUrl) return;
    impact('light');
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      await saveBlobFile(blob, `the-staff-insight-${Date.now()}.png`, {
        title: 'Insight',
        dialogTitle: 'Save insight image',
        mimeType: 'image/png',
      });
      toast({ title: "Image downloaded!" });
    } catch {
      toast({ title: "Download failed", variant: "destructive" });
    }
  };
 
   const handleShare = async () => {
     if (!imageUrl) return;
     impact('medium');
     
     try {
       const response = await fetch(imageUrl);
       const blob = await response.blob();
       const file = new File([blob], `the-staff-insight-${Date.now()}.png`, { type: "image/png" });
       
       if (navigator.share && navigator.canShare({ files: [file] })) {
         await navigator.share({
           files: [file],
           title: "My AI Insight from The Staff",
           text: "Check out my insight from The Staff Journal ✨",
         });
         toast({ title: "Shared successfully! ✨" });
       } else if (navigator.share) {
         await navigator.share({
           title: "My AI Insight from The Staff",
           text: "Check out my insight from The Staff Journal ✨",
           url: "https://thestaffjournal.app",
         });
         toast({ title: "Shared successfully! ✨" });
       } else {
         // Clipboard fallback
         try {
           await navigator.clipboard.write([
             new ClipboardItem({ "image/png": blob }),
           ]);
           toast({ title: "Image copied to clipboard! 📋" });
         } catch {
           await handleDownload();
         }
       }
     } catch (err: any) {
       if (err?.name !== 'AbortError') {
         await handleDownload();
       }
     }
   };
 
   return (
     <Dialog open={open} onOpenChange={onOpenChange}>
       <DialogContent className="max-w-md">
         <DialogHeader>
           <DialogTitle className="flex items-center gap-2">
             <Share2 className="w-5 h-5 text-accent" />
             Share Insight
           </DialogTitle>
         </DialogHeader>
 
         <div className="space-y-4">
           <canvas ref={canvasRef} className="hidden" />
 
           {generating ? (
             <div className="h-64 flex items-center justify-center">
               <Loader2 className="w-8 h-8 animate-spin text-accent" />
             </div>
           ) : imageUrl ? (
             <div className="rounded-lg overflow-hidden border border-border shadow-lg">
               <img src={imageUrl} alt="Insight card" className="w-full" />
             </div>
           ) : null}
 
           <div className="flex gap-2">
             <Button onClick={handleDownload} variant="outline" className="flex-1 gap-2">
               <Download className="w-4 h-4" />
               Download
             </Button>
             <Button onClick={handleShare} className="flex-1 gap-2">
               <Share2 className="w-4 h-4" />
               Share
             </Button>
           </div>
         </div>
       </DialogContent>
     </Dialog>
   );
 }