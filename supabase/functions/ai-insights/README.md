# AI Insights Function

## Overview
Generates AI-powered insights about a user's gratitude entries using pattern analysis and personalized reflection.

## Endpoint
- **Function**: `ai-insights`
- **URL**: `{SUPABASE_URL}/functions/v1/ai-insights`
- **Method**: `POST`
- **Authentication**: Required (Bearer token)

## Request Schema

```typescript
interface InsightRequest {
  type: "weekly_summary" | "pattern_analysis" | "personalized_encouragement" | "spiritual_reflection";
  entries: Array<{
    content: string;
    date: string;
    categories: string[];
    isPrayerRequest: boolean;
    isAnswered: boolean;
  }>;
  streakDays?: number;
  totalEntries?: number;
}
```

## Insight Types

### 1. Weekly Summary
Generates a brief summary of the past week's gratitude entries with key themes.
- **Use Case**: Weekly recap
- **Best With**: 7-30 entries
- **Response**: 2-3 sentence summary with identified themes

### 2. Pattern Analysis
Analyzes patterns in gratitude categories and themes over time.
- **Use Case**: Understanding gratitude trends
- **Best With**: 14+ entries
- **Response**: Pattern discovery with category breakdown

### 3. Personalized Encouragement
Provides spiritual encouragement based on user's gratitude journey.
- **Use Case**: Motivation and reflection
- **Best With**: 10+ entries
- **Response**: Personalized message with relevant Scripture

### 4. Spiritual Reflection
Offers deep spiritual reflection on the user's prayer requests and answered prayers.
- **Use Case**: Spiritual growth
- **Best With**: 5+ prayer entries
- **Response**: Meditation points + Scripture reference + reflection question

## Example Request

```bash
curl -X POST https://your-supabase.functions.co/ai-insights \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "type": "weekly_summary",
    "entries": [
      {
        "content": "Grateful for family time",
        "date": "2026-02-10",
        "categories": ["Relationships"],
        "isPrayerRequest": false,
        "isAnswered": false
      }
    ],
    "streakDays": 10,
    "totalEntries": 45
  }'
```

## Response Schema

```typescript
{
  "insight": string;
  "type": string;
  "generatedAt": string;
  "confidence": number;
}
```

## Error Handling

| Status | Error | Cause |
|--------|-------|-------|
| 401 | UNAUTHORIZED | Missing or invalid token |
| 400 | Invalid insight type | type is not in allowed list |
| 400 | Entries must be an array | entries param incorrect |
| 400 | Too many entries provided (max 100) | entries.length > 100 |
| 400 | Invalid entry content | Missing or malformed entry |
| 429 | Rate limited | Too many requests |
| 500 | AI service error | Third-party API failure |

## Rate Limits
- 50 requests per hour per user
- 5 concurrent requests

## Security

- **Input Validation**: All entries are sanitized
- **Content Length**: Max 1000 chars per entry
- **Categories**: Max 5 categories, 50 chars each
- **Token Verification**: All requests must include valid JWT

## Implementation Example

```typescript
async function getAIInsight(type: InsightType, entries: GratitudeEntry[]) {
  const response = await fetch(
    `${process.env.SUPABASE_URL}/functions/v1/ai-insights`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userToken}`,
      },
      body: JSON.stringify({
        type,
        entries: entries.map(e => ({
          content: e.content,
          date: e.date,
          categories: e.categories,
          isPrayerRequest: e.isPrayerRequest,
          isAnswered: e.isAnswered,
        })),
        streakDays: streak.currentStreak,
        totalEntries: entries.length,
      }),
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to generate insight');
  }

  return await response.json();
}
```

## Maintenance

- **AI Model**: Google Gemini 3 Flash Preview
- **Fallback**: Default encouragement if AI unavailable
- **Caching**: Client-side caching recommended (24h)

## Testing

```bash
# Test with invalid token
curl -X POST https://your-supabase.functions.co/ai-insights \
  -H "Authorization: Bearer invalid_token" \
  -d '{"type":"weekly_summary","entries":[]}'

# Test with valid request
curl -X POST https://your-supabase.functions.co/ai-insights \
  -H "Authorization: Bearer YOUR_VALID_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{...}'
```
