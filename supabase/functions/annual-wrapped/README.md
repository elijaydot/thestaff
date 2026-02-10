# Annual Wrapped Function

## Overview
Generates an annual year-in-review summary of a user's gratitude journey with AI-generated narratives and statistics.

## Endpoint
- **Function**: `annual-wrapped`
- **URL**: `{SUPABASE_URL}/functions/v1/annual-wrapped`
- **Method**: `POST`
- **Authentication**: Required (Bearer token)

## Request Schema

```typescript
interface WrappedRequest {
  year: number;        // Year to generate wrapped for (e.g., 2025)
  userId: string;      // User ID (from auth)
  includePhotos?: boolean;  // Include photos in wrapped (default: false)
}
```

## Response Schema

```typescript
interface WrappedResponse {
  year: number;
  totalEntries: number;
  daysWithEntries: number;
  currentStreak: number;
  longestStreak: number;
  topCategories: Array<{ name: string; count: number }>;
  prayerRequests: number;
  answeredPrayers: number;
  bestMonth: { name: string; count: number };
  aiSummary: string;      // AI-generated year review
  insights: string[];     // Key insights from the year
  generatedAt: string;    // ISO timestamp
}
```

## Example Request

```bash
curl -X POST https://your-supabase.functions.co/annual-wrapped \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "year": 2025,
    "userId": "user-123",
    "includePhotos": true
  }'
```

## Example Response

```json
{
  "year": 2025,
  "totalEntries": 156,
  "daysWithEntries": 128,
  "currentStreak": 12,
  "longestStreak": 45,
  "topCategories": [
    { "name": "Relationships", "count": 48 },
    { "name": "Provision", "count": 42 },
    { "name": "Spiritual Growth", "count": 38 }
  ],
  "prayerRequests": 24,
  "answeredPrayers": 18,
  "bestMonth": { "name": "March", "count": 18 },
  "aiSummary": "In 2025, your gratitude journey revealed a deepening appreciation for family and God's faithfulness. With 156 entries spanning 128 days, you discovered that your core themes centered on relationships and provision...",
  "insights": [
    "Your streak peaked at 45 consecutive days in spring",
    "Prayer requests have a 75% answered rate",
    "Most grateful in relationships and spiritual growth categories"
  ],
  "generatedAt": "2026-01-01T00:00:00Z"
}
```

## Features

### AI-Generated Narratives
- Personalized year-in-review summary
- Contextual encouragement based on patterns
- Relevant Scripture reference
- Celebration of achievements

### Statistics Collected
- Total entries and days active
- Streak information (current, longest)
- Category breakdown
- Prayer request statistics
- Monthly trends

### Insight Generation
- Key milestones reached
- Pattern discoveries
- Growth observations
- Spiritual reflections

## Error Handling

| Status | Error | Cause |
|--------|-------|-------|
| 401 | UNAUTHORIZED | Missing or invalid token |
| 404 | Year not found | No entries for requested year |
| 400 | Invalid year | Year parameter invalid |
| 429 | Rate limited | User already generated wrapped recently |
| 500 | AI service error | Third-party API failure |

## Rate Limits
- 1 wrapped per user per day (24h cooldown)
- 100 requests per hour globally

## Implementation Example

```typescript
async function generateAnnualWrapped(year: number) {
  const response = await fetch(
    `${process.env.SUPABASE_URL}/functions/v1/annual-wrapped`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userToken}`,
      },
      body: JSON.stringify({
        year,
        userId: user.id,
        includePhotos: true,
      }),
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to generate wrapped');
  }

  const wrapped = await response.json();
  return wrapped;
}
```

## Use Cases

1. **New Year Celebration**: Generate wrapped on Dec 31 or Jan 1
2. **Anniversary Check-in**: Generate on app anniversary
3. **Milestone Review**: Generate when reaching certain entry counts
4. **Sharing**: Export wrapped for social sharing

## Caching

- Client-side cache: 7 days (regenerate weekly for users)
- Server-side: Generated wrapped cached for 24h per user

## Testing

```bash
# Generate current year wrapped
curl -X POST https://your-supabase.functions.co/annual-wrapped \
  -H "Authorization: Bearer YOUR_VALID_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "year": 2025,
    "userId": "your-user-id"
  }'

# Generate previous year
curl -X POST https://your-supabase.functions.co/annual-wrapped \
  -H "Authorization: Bearer YOUR_VALID_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "year": 2024,
    "userId": "your-user-id"
  }'
```

## Database Queries

The function performs the following queries:
1. Count total entries for year
2. Get unique dates with entries
3. Calculate current/longest streak
4. Group entries by category
5. Filter prayer requests/answered prayers
6. Find best performing month
7. Extract sample entries for context

## Performance

- **Query Time**: ~500-1000ms (depending on entry count)
- **AI Generation**: ~2-3s
- **Total Response Time**: ~3-5s

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "Year not found" | Ensure entries exist for the year |
| "Rate limited" | Wait 24 hours for next wrapped |
| "AI service error" | Retry after 1 minute |
| Timeout (>10s) | Check entry count (too many may slow query) |
