import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: "Authentication required" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Create client with user's auth header for JWT validation
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const token = authHeader.replace('Bearer ', '');
    const { data: claimsData, error: claimsError } = await supabaseAuth.auth.getClaims(token);

    if (claimsError || !claimsData?.claims) {
      console.error("JWT validation failed:", claimsError);
      return new Response(JSON.stringify({ error: "Invalid authentication token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = claimsData.claims.sub;
    console.log("Authenticated user:", userId);

    // Use service role client for database queries
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { year } = await req.json();
    const targetYear = year || new Date().getFullYear();
    
    // Fetch user's entries for the year
    const startDate = `${targetYear}-01-01`;
    const endDate = `${targetYear}-12-31`;
    
    const { data: entries, error: entriesError } = await supabase
      .from('gratitude_entries')
      .select('*')
      .eq('user_id', userId)
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: true });

    if (entriesError) {
      throw new Error(`Failed to fetch entries: ${entriesError.message}`);
    }

    if (!entries || entries.length === 0) {
      return new Response(JSON.stringify({
        year: targetYear,
        totalEntries: 0,
        message: "No entries found for this year. Start journaling to see your annual summary!"
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Calculate statistics
    const totalEntries = entries.length;
    
    // Category breakdown
    const categoryStats: Record<string, number> = {};
    entries.forEach(entry => {
      const categories = entry.categories || [];
      categories.forEach((cat: string) => {
        categoryStats[cat] = (categoryStats[cat] || 0) + 1;
      });
    });
    const topCategories = Object.entries(categoryStats)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count, percentage: Math.round((count / totalEntries) * 100) }));

    // Monthly breakdown
    const monthlyStats: Record<number, number> = {};
    entries.forEach(entry => {
      const month = new Date(entry.date).getMonth();
      monthlyStats[month] = (monthlyStats[month] || 0) + 1;
    });
    
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                        'July', 'August', 'September', 'October', 'November', 'December'];
    const monthlyBreakdown = Object.entries(monthlyStats)
      .map(([month, count]) => ({ 
        month: parseInt(month), 
        name: monthNames[parseInt(month)], 
        count 
      }))
      .sort((a, b) => a.month - b.month);
    
    const bestMonth = monthlyBreakdown.reduce((max, m) => m.count > max.count ? m : max, monthlyBreakdown[0]);

    // Prayer stats
    const prayerRequests = entries.filter(e => e.is_prayer_request);
    const answeredPrayers = prayerRequests.filter(e => e.is_answered);

    // Streak calculation
    let longestStreak = 0;
    let currentStreak = 0;
    let prevDate: Date | null = null;
    
    const uniqueDates = [...new Set(entries.map(e => e.date))].sort();
    for (const dateStr of uniqueDates) {
      const date = new Date(dateStr);
      if (prevDate) {
        const diff = (date.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24);
        if (diff === 1) {
          currentStreak++;
        } else {
          longestStreak = Math.max(longestStreak, currentStreak);
          currentStreak = 1;
        }
      } else {
        currentStreak = 1;
      }
      prevDate = date;
    }
    longestStreak = Math.max(longestStreak, currentStreak);

    // Days with entries
    const daysWithEntries = uniqueDates.length;
    const totalDaysInYear = targetYear === new Date().getFullYear() 
      ? Math.floor((Date.now() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1
      : 365;
    const consistencyRate = Math.round((daysWithEntries / totalDaysInYear) * 100);

    // Word cloud data - top words
    const wordCounts: Record<string, number> = {};
    const stopWords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'is', 'was', 'are', 'were', 'been', 'be', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'must', 'shall', 'can', 'need', 'dare', 'ought', 'used', 'i', 'me', 'my', 'myself', 'we', 'our', 'ours', 'ourselves', 'you', 'your', 'yours', 'yourself', 'yourselves', 'he', 'him', 'his', 'himself', 'she', 'her', 'hers', 'herself', 'it', 'its', 'itself', 'they', 'them', 'their', 'theirs', 'themselves', 'what', 'which', 'who', 'whom', 'this', 'that', 'these', 'those', 'am', 'been', 'being', 'having', 'doing', 'so', 'than', 'too', 'very', 'just', 'also', 'now', 'today', 'thankful', 'grateful', 'thank', 'thanks', 'god', 'lord']);
    
    entries.forEach(entry => {
      const words = (entry.content || '').toLowerCase()
        .replace(/[^\w\s]/g, '')
        .split(/\s+/)
        .filter((word: string) => word.length > 3 && !stopWords.has(word));
      
      words.forEach((word: string) => {
        wordCounts[word] = (wordCounts[word] || 0) + 1;
      });
    });
    
    const topWords = Object.entries(wordCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([word, count]) => ({ word, count }));

    // Generate AI summary
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    let aiSummary = "";
    
    if (LOVABLE_API_KEY) {
      const sampleEntries = entries
        .filter((_, i) => i % Math.ceil(entries.length / 10) === 0)
        .slice(0, 10)
        .map(e => e.content?.substring(0, 100))
        .join("; ");

      const prompt = `Write a beautiful, personal 3-4 sentence year-in-review summary for someone's ${targetYear} gratitude journal with these stats:
- ${totalEntries} gratitude entries over ${daysWithEntries} days
- Top themes: ${topCategories.slice(0, 3).map(c => c.name).join(', ')}
- ${prayerRequests.length} prayers recorded, ${answeredPrayers.length} answered
- Longest streak: ${longestStreak} days
- Best month: ${bestMonth.name} with ${bestMonth.count} entries
- Sample gratitudes: ${sampleEntries}

Be warm, celebratory, and include a relevant Scripture verse about faithfulness or gratitude. Make it feel like a blessing.`;

      try {
        const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${LOVABLE_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "google/gemini-3-flash-preview",
            messages: [
              { role: "system", content: "You are a warm, encouraging spiritual companion celebrating someone's year of gratitude." },
              { role: "user", content: prompt },
            ],
            max_tokens: 400,
            temperature: 0.8,
          }),
        });

        if (aiResponse.ok) {
          const data = await aiResponse.json();
          aiSummary = data.choices?.[0]?.message?.content || "";
        }
      } catch (e) {
        console.warn("AI summary failed:", e);
      }
    }

    return new Response(JSON.stringify({
      year: targetYear,
      totalEntries,
      daysWithEntries,
      consistencyRate,
      longestStreak,
      topCategories,
      monthlyBreakdown,
      bestMonth,
      prayers: {
        total: prayerRequests.length,
        answered: answeredPrayers.length,
        answerRate: prayerRequests.length > 0 
          ? Math.round((answeredPrayers.length / prayerRequests.length) * 100) 
          : 0
      },
      topWords,
      aiSummary,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Error in annual-wrapped function:", error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : "An unexpected error occurred" 
    }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
