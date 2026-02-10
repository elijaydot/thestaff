# THE STAFF Supabase Functions

## Overview

This directory contains serverless functions powering THE STAFF gratitude journal's AI features, voice transcription, and smart reminders.

## Functions

### 1. [AI Insights](./ai-insights/README.md)
Generates AI-powered insights from gratitude entries.
- **Endpoint**: `/ai-insights`
- **Authentication**: Required
- **Types**: Weekly summary, Pattern analysis, Personalized encouragement, Spiritual reflection
- **Rate Limit**: 50 requests/hour per user

### 2. [Annual Wrapped](./annual-wrapped/README.md)
Creates year-in-review summaries with AI narratives.
- **Endpoint**: `/annual-wrapped`
- **Authentication**: Required
- **Output**: Statistics, insights, AI-generated summary
- **Rate Limit**: 1 per 24 hours per user

### 3. [Smart Reminders](./smart-reminders/README.md)
Schedules AI-optimized gratitude reminders.
- **Endpoint**: `/smart-reminders`
- **Authentication**: Required
- **Features**: Smart frequency, timezone support, test reminders
- **Rate Limit**: 60 requests/hour, max 10 active reminders

### 4. [ElevenLabs Scribe Token](./elevenlabs-scribe-token/README.md)
Generates temporary tokens for voice transcription.
- **Endpoint**: `/elevenlabs-scribe-token`
- **Authentication**: Required
- **Token Duration**: 1 minute to 24 hours
- **Rate Limit**: 60 requests/hour per user

## Quick Start

### 1. Authentication
All functions require a valid Supabase JWT token:

```bash
curl -X POST https://your-supabase.functions.co/api/function-name \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ ... }'
```

### 2. Error Handling
All functions follow standard HTTP status codes:
- **200**: Success
- **400**: Invalid request (check parameters)
- **401**: Authentication failed (invalid token)
- **429**: Rate limited (wait before retrying)
- **500**: Server error (retry after 1 minute)

### 3. Rate Limiting
Each function has specific rate limits. When rate limited:
- Status: 429
- Response includes `Retry-After` header
- Wait before retrying

## Common Errors

### "UNAUTHORIZED"
- The JWT token is missing or invalid
- Solution: Re-authenticate and obtain a valid token

### "Rate limited"
- Too many requests in the time window
- Solution: Wait and try again, or reduce request frequency

### "Invalid input"
- Request parameters don't match schema
- Solution: Check function's README for schema requirements

### "AI service error"
- Third-party API (ElevenLabs, Lovable AI) is failing
- Solution: Retry after 1 minute, check external service status

## Setup & Deployment

### Local Development

```bash
# Start Supabase
supabase start

# Deploy function
supabase functions deploy ai-insights

# Test function
curl -X POST http://localhost:54321/functions/v1/ai-insights \
  -H "Authorization: Bearer YOUR_JWT" \
  -d '{ ... }'
```

### Production Deployment

```bash
# Deploy all functions
supabase functions deploy

# Or specific function
supabase functions deploy ai-insights
```

### Environment Variables

Each function requires:
- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY`: Service role key (for DB queries)
- `LOVABLE_API_KEY`: For AI-powered functions (ai-insights, annual-wrapped)
- `ELEVENLABS_API_KEY`: For voice functions (elevenlabs-scribe-token)

Set in `supabase/config.toml`:

```toml
[functions.ai-insights]
verify_jwt = false  # JWT verification handled in code

[env.production]
AI_INSIGHTS_API_KEY = "your-key"
```

## Integration Examples

### React Hook Usage

```typescript
// useAIInsights.ts
async function generateWeeklyInsight(entries: GratitudeEntry[]) {
  const token = await getSupabaseToken();
  
  const response = await fetch(
    `${SUPABASE_URL}/functions/v1/ai-insights`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        type: 'weekly_summary',
        entries,
        streakDays: 10,
      }),
    }
  );

  return response.json();
}
```

### Error Handling Pattern

```typescript
async function callApiFunction(endpoint: string, payload: any) {
  try {
    const response = await fetch(
      `${SUPABASE_URL}/functions/v1/${endpoint}`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      }
    );

    if (response.status === 429) {
      const retryAfter = response.headers.get('Retry-After');
      console.log(`Rate limited, retry after ${retryAfter}s`);
      throw new Error('RATE_LIMITED');
    }

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'API Error');
    }

    return await response.json();
  } catch (error) {
    console.error('Function call failed:', error);
    throw error;
  }
}
```

## Monitoring & Logging

### View Logs

```bash
# Stream function logs
supabase functions logs ai-insights --follow

# Check specific deployment
supabase functions logs ai-insights --limit 50
```

### Common Log Patterns

- `Auth verification failed`: Check JWT token validity
- `Entries array length exceeded`: Reduce input size
- `AI service error`: Third-party service down
- `Database connection error`: Check network/credentials

## Testing

### Unit Testing

Each function includes test data in its README section. Use for manual testing:

```bash
curl -X POST http://localhost:54321/functions/v1/ai-insights \
  -H "Authorization: Bearer test_token" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "weekly_summary",
    "entries": [
      {
        "content": "Grateful for today",
        "date": "2026-02-10",
        "categories": ["Gratitude"],
        "isPrayerRequest": false,
        "isAnswered": false
      }
    ]
  }'
```

### Integration Testing

Test with real user data:

```bash
# From your frontend
const testPayload = {
  type: 'pattern_analysis',
  entries: userEntries,
  streakDays: currentStreak,
  totalEntries: entryCount,
};

await callApiFunction('ai-insights', testPayload);
```

## Performance Tips

1. **Batch Requests**: Group multiple insights/operations when possible
2. **Cache Results**: Client-side cache AI insights for 24 hours
3. **Limit Entries**: Pass only recent/relevant entries (not all user data)
4. **Lazy Load**: Request AI insights on demand, not on page load
5. **Error Recovery**: Implement fallback UI if functions fail

## Troubleshooting

### Function Timeout

- Symptom: "504 Gateway Timeout"
- Cause: Function takes >60 seconds
- Solution: 
  - Reduce input size
  - Optimize queries
  - Contact support if legitimate use case

### High Latency

- Symptom: Responses take >5 seconds
- Cause: Cold start or network latency
- Solution:
  - Keep function warm: periodic pings
  - Use regional endpoints if available
  - Batch requests

### Authentication Errors

- Symptom: "401 UNAUTHORIZED"
- Causes:
  - Token expired
  - Token missing
  - Token invalid
- Solutions:
  - Refresh token
  - Check header formatting
  - Verify token generation

## Support & Escalation

- **Documentation**: See individual function READMEs
- **Issues**: Check logs with `supabase functions logs [name]`
- **Contact**: Team support channel or GitHub issues

## Related Files

- [Migrations](../migrations/) - Database schema
- [Config](../config.toml) - Function configuration
- [Client Integration](../../src/hooks/useAIInsights.ts) - Frontend usage

## Version History

- **v1.0** (Feb 2026): Initial release
  - AI Insights, Annual Wrapped, Smart Reminders, ElevenLabs Token
  - Full documentation
  - Rate limiting & security

## License

MIT - See root LICENSE file
