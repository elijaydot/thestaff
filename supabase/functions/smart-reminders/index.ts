import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface EntryPattern {
  hour: number;
  dayOfWeek: number;
  count: number;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Authentication required" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Invalid authentication token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch user's entries to analyze patterns
    const { data: entries, error: entriesError } = await supabase
      .from('gratitude_entries')
      .select('created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(100);

    if (entriesError) {
      throw new Error(`Failed to fetch entries: ${entriesError.message}`);
    }

    // Analyze patterns
    const patterns: EntryPattern[] = [];
    const hourCounts: Record<number, number> = {};
    const dayHourCounts: Record<string, number> = {};

    for (const entry of entries || []) {
      const date = new Date(entry.created_at);
      const hour = date.getHours();
      const dayOfWeek = date.getDay();
      
      hourCounts[hour] = (hourCounts[hour] || 0) + 1;
      const key = `${dayOfWeek}-${hour}`;
      dayHourCounts[key] = (dayHourCounts[key] || 0) + 1;
    }

    // Find best times
    const sortedHours = Object.entries(hourCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);

    const bestHours = sortedHours.map(([hour, count]) => ({
      hour: parseInt(hour),
      count,
      label: formatHour(parseInt(hour)),
    }));

    // Find best day-hour combinations
    const sortedDayHours = Object.entries(dayHourCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const bestDayHours = sortedDayHours.map(([key, count]) => {
      const [day, hour] = key.split('-').map(Number);
      return {
        dayOfWeek: day,
        hour,
        count,
        label: `${getDayName(day)} at ${formatHour(hour)}`,
      };
    });

    // Generate AI recommendation
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    let aiRecommendation = "";
    
    if (LOVABLE_API_KEY && entries && entries.length > 10) {
      const prompt = `Based on this user's gratitude journaling patterns:
- Most active hours: ${bestHours.map(h => `${h.label} (${h.count} entries)`).join(', ')}
- Best day/time combinations: ${bestDayHours.slice(0, 3).map(d => `${d.label} (${d.count} entries)`).join(', ')}
- Total entries analyzed: ${entries.length}

Write a short, warm 2-sentence recommendation for the best time to journal. Be specific and encouraging. Include a gentle Scripture reference about timing or faithfulness.`;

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
              { role: "system", content: "You are a gentle, encouraging spiritual companion helping someone optimize their gratitude practice." },
              { role: "user", content: prompt },
            ],
            max_tokens: 200,
            temperature: 0.7,
          }),
        });

        if (aiResponse.ok) {
          const data = await aiResponse.json();
          aiRecommendation = data.choices?.[0]?.message?.content || "";
        }
      } catch (e) {
        console.warn("AI recommendation failed:", e);
      }
    }

    // Calculate suggested reminder time
    const suggestedTime = bestHours.length > 0 
      ? `${String(bestHours[0].hour).padStart(2, '0')}:00`
      : "09:00";

    return new Response(JSON.stringify({
      suggestedTime,
      bestHours,
      bestDayHours,
      totalEntriesAnalyzed: entries?.length || 0,
      aiRecommendation,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Error in smart-reminders function:", error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : "An unexpected error occurred" 
    }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

function formatHour(hour: number): string {
  if (hour === 0) return "12 AM";
  if (hour === 12) return "12 PM";
  if (hour < 12) return `${hour} AM`;
  return `${hour - 12} PM`;
}

function getDayName(day: number): string {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[day];
}
