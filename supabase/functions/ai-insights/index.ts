import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface GratitudeEntry {
  content: string;
  date: string;
  categories: string[];
  isPrayerRequest: boolean;
  isAnswered: boolean;
}

interface InsightRequest {
  type: "weekly_summary" | "pattern_analysis" | "personalized_encouragement" | "spiritual_reflection";
  entries: GratitudeEntry[];
  streakDays?: number;
  totalEntries?: number;
}

// Input validation and sanitization
function validateAndSanitizeInput(data: InsightRequest): InsightRequest {
  const validTypes = ["weekly_summary", "pattern_analysis", "personalized_encouragement", "spiritual_reflection"];
  
  if (!validTypes.includes(data.type)) {
    throw new Error("Invalid insight type");
  }
  
  if (!Array.isArray(data.entries)) {
    throw new Error("Entries must be an array");
  }
  
  if (data.entries.length > 100) {
    throw new Error("Too many entries provided (max 100)");
  }
  
  // Sanitize each entry
  const sanitizedEntries = data.entries.map(entry => {
    if (!entry.content || typeof entry.content !== 'string') {
      throw new Error("Invalid entry content");
    }
    
    return {
      content: entry.content
        .replace(/[<>]/g, '') // Remove potential injection chars
        .substring(0, 1000) // Enforce max length
        .trim(),
      date: typeof entry.date === 'string' ? entry.date.substring(0, 20) : '',
      categories: Array.isArray(entry.categories) 
        ? entry.categories.slice(0, 5).map(c => String(c).substring(0, 50))
        : [],
      isPrayerRequest: Boolean(entry.isPrayerRequest),
      isAnswered: Boolean(entry.isAnswered),
    };
  });
  
  return {
    type: data.type,
    entries: sanitizedEntries,
    streakDays: typeof data.streakDays === 'number' ? Math.min(data.streakDays, 10000) : 0,
    totalEntries: typeof data.totalEntries === 'number' ? Math.min(data.totalEntries, 100000) : 0,
  };
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ 
        error: "Authentication required",
        code: "UNAUTHORIZED"
      }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify the JWT token
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      console.error("Auth verification failed:", authError);
      return new Response(JSON.stringify({ 
        error: "Invalid authentication token",
        code: "UNAUTHORIZED"
      }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log(`Authenticated user: ${user.id}`);

    // Parse and validate input
    const rawData = await req.json();
    const { type, entries, streakDays, totalEntries } = validateAndSanitizeInput(rawData);
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      console.error("LOVABLE_API_KEY is not configured");
      throw new Error("AI service is not configured");
    }

    console.log(`Processing ${type} insight request with ${entries.length} entries for user ${user.id}`);

    // Build context from entries
    const entrySummary = entries.slice(0, 50).map(e => 
      `[${e.date}] ${e.categories.join(", ")}: ${e.content.substring(0, 100)}${e.isPrayerRequest ? " (Prayer)" : ""}${e.isAnswered ? " ✓Answered" : ""}`
    ).join("\n");

    const categoryBreakdown = entries.reduce((acc, e) => {
      e.categories.forEach(cat => {
        acc[cat] = (acc[cat] || 0) + 1;
      });
      return acc;
    }, {} as Record<string, number>);

    let systemPrompt = "";
    let userPrompt = "";

    switch (type) {
      case "weekly_summary":
        systemPrompt = `You are a warm, spiritually-grounded gratitude journal assistant. Your role is to provide encouraging weekly summaries of the user's gratitude journey. Be conversational, warm, and include relevant Scripture references when appropriate. Keep responses concise (2-3 paragraphs max).`;
        userPrompt = `Please provide a warm weekly summary based on these gratitude entries from the past week:

${entrySummary}

Categories used: ${Object.entries(categoryBreakdown).map(([k, v]) => `${k}: ${v}`).join(", ")}
Current streak: ${streakDays || 0} days
Total entries: ${totalEntries || entries.length}

Highlight patterns, celebrate consistency, and offer gentle encouragement for the week ahead.`;
        break;

      case "pattern_analysis":
        systemPrompt = `You are an insightful analyst helping users discover patterns in their gratitude practice. Be specific, observant, and encouraging. Use bullet points for clarity. Include a relevant Scripture that connects to the patterns you discover.`;
        userPrompt = `Analyze these gratitude entries to discover meaningful patterns:

${entrySummary}

Category distribution: ${Object.entries(categoryBreakdown).map(([k, v]) => `${k}: ${v}`).join(", ")}
Total entries analyzed: ${entries.length}
Streak: ${streakDays || 0} days

Identify:
1. Most prominent themes and what they reveal
2. Time-based patterns (if visible from dates)
3. Growth areas or shifts in focus
4. Connection between prayers and answered prayers`;
        break;

      case "personalized_encouragement":
        systemPrompt = `You are a gentle, encouraging spiritual companion. Provide personalized encouragement based on the user's gratitude journey. Be warm, specific to their entries, and include a Scripture that speaks to their situation. Keep it brief but meaningful (1-2 paragraphs).`;
        userPrompt = `Based on this person's gratitude journey, provide personalized encouragement:

Recent entries:
${entrySummary}

Their focus areas: ${Object.entries(categoryBreakdown).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k).join(", ")}
Current streak: ${streakDays || 0} days
Prayer requests: ${entries.filter(e => e.isPrayerRequest).length}
Answered prayers: ${entries.filter(e => e.isAnswered).length}

Offer specific, heartfelt encouragement based on what you see in their journey.`;
        break;

      case "spiritual_reflection":
        systemPrompt = `You are a thoughtful spiritual guide helping users deepen their gratitude practice. Provide a reflective prompt or meditation based on their recent entries. Include relevant Scripture and a gentle question for reflection. Be contemplative and peaceful in tone.`;
        userPrompt = `Create a spiritual reflection based on this person's gratitude journey:

${entrySummary}

Top themes: ${Object.entries(categoryBreakdown).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} (${v})`).join(", ")}

Provide:
1. A brief meditation or reflection (2-3 sentences)
2. A relevant Scripture with brief context
3. A gentle reflection question for deeper contemplation`;
        break;

      default:
        throw new Error(`Unknown insight type: ${type}`);
    }

    console.log(`Calling Lovable AI for ${type}`);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        max_tokens: 800,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI Gateway error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(JSON.stringify({ 
          error: "AI service is busy. Please try again in a moment.",
          code: "RATE_LIMITED"
        }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      
      if (response.status === 402) {
        return new Response(JSON.stringify({ 
          error: "AI credits exhausted. Please try again later.",
          code: "CREDITS_EXHAUSTED"
        }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const data = await response.json();
    const insight = data.choices?.[0]?.message?.content || "Unable to generate insight at this time.";
    
    console.log(`Successfully generated ${type} insight for user ${user.id}`);

    return new Response(JSON.stringify({ 
      insight,
      type,
      generatedAt: new Date().toISOString(),
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Error in ai-insights function:", error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : "An unexpected error occurred",
      code: "INTERNAL_ERROR"
    }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
