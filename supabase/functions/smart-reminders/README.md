# Smart Reminders Function

## Overview
Generates AI-powered smart reminders for gratitude journaling based on user patterns and preferences.

## Endpoint
- **Function**: `smart-reminders`
- **URL**: `{SUPABASE_URL}/functions/v1/smart-reminders`
- **Method**: `POST`
- **Authentication**: Required (Bearer token)

## Request Schema

```typescript
interface SmartRemindersRequest {
  action: "schedule" | "test" | "list";
  userId: string;
  reminderTime?: string;      // HH:mm format (e.g., "09:00")
  timezone?: string;          // IANA timezone (e.g., "America/New_York")
  frequency?: "daily" | "weekly" | "smart";  // smart = AI-optimized
  skipWeekends?: boolean;
}
```

## Actions

### Schedule
Creates a new smart reminder schedule for the user.

```bash
curl -X POST https://your-supabase.functions.co/smart-reminders \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "schedule",
    "userId": "user-123",
    "reminderTime": "09:00",
    "timezone": "America/New_York",
    "frequency": "smart"
  }'
```

### Test
Sends a test reminder to verify configuration is working.

```bash
curl -X POST https://your-supabase.functions.co/smart-reminders \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "test",
    "userId": "user-123"
  }'
```

### List
Retrieves all active reminders for the user.

```bash
curl -X POST https://your-supabase.functions.co/smart-reminders \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "list",
    "userId": "user-123"
  }'
```

## Response Schema

```typescript
interface SmartRemindersResponse {
  action: string;
  reminders?: Array<{
    id: string;
    userId: string;
    reminderTime: string;
    timezone: string;
    frequency: string;
    active: boolean;
    createdAt: string;
    nextReminder: string;
  }>;
  message?: string;
  success: boolean;
}
```

## Example Response

```json
{
  "action": "schedule",
  "message": "Reminder scheduled successfully",
  "success": true,
  "reminders": [{
    "id": "reminder-123",
    "userId": "user-123",
    "reminderTime": "09:00",
    "timezone": "America/New_York",
    "frequency": "smart",
    "active": true,
    "createdAt": "2026-02-10T12:00:00Z",
    "nextReminder": "2026-02-11T14:00:00Z"
  }]
}
```

## Smart Frequency

When `frequency: "smart"` is used, the function:
1. Analyzes user's journaling patterns
2. Identifies optimal reminder times (high engagement periods)
3. Adapts frequency based on:
   - Current streak
   - Time since last entry
   - User's historical behavior
   - Day of week patterns

## Supported Timezones

- IANA format (e.g., "America/New_York", "Europe/London", "Asia/Tokyo")
- UTC/GMT offsets (e.g., "UTC+5:30")

## Error Handling

| Status | Error | Cause |
|--------|-------|-------|
| 400 | Invalid action | action not in ["schedule", "test", "list"] |
| 400 | Invalid reminder time | Time format incorrect |
| 400 | Invalid timezone | Timezone not recognized |
| 401 | UNAUTHORIZED | Missing or invalid token |
| 429 | Rate limited | Too many reminders scheduled |
| 500 | Service error | Database or external service error |

## Features

### AI Optimization
- Learns best times to remind based on engagement
- Skips reminders when streak is secure
- Increases frequency during low-activity periods
- Personalizes based on journal history

### Timezone Support
- Correct time calculations across timezones
- Handles daylight saving time
- Prefers user's local timezone

### Flexibility
- Pause/resume reminders
- Modify reminder time
- Change frequency
- Switch to manual reminders

## Implementation Example

```typescript
async function scheduleSmartReminder(
  reminderTime: string,
  timezone: string,
  frequency: "daily" | "weekly" | "smart" = "smart"
) {
  const response = await fetch(
    `${process.env.SUPABASE_URL}/functions/v1/smart-reminders`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userToken}`,
      },
      body: JSON.stringify({
        action: 'schedule',
        userId: user.id,
        reminderTime,
        timezone,
        frequency,
      }),
    }
  );

  const result = await response.json();
  return result;
}
```

## Testing

```bash
# Test reminder scheduling
curl -X POST https://your-supabase.functions.co/smart-reminders \
  -H "Authorization: Bearer YOUR_VALID_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "schedule",
    "userId": "test-user",
    "reminderTime": "09:00",
    "timezone": "UTC"
  }'

# Send test notification
curl -X POST https://your-supabase.functions.co/smart-reminders \
  -H "Authorization: Bearer YOUR_VALID_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "test",
    "userId": "test-user"
  }'
```

## Database Schema

Reminders stored in `user_reminders` table:
- `id` (UUID, Primary Key)
- `user_id` (UUID, Foreign Key)
- `reminder_time` (TIME)
- `timezone` (VARCHAR)
- `frequency` (ENUM: daily, weekly, smart)
- `active` (BOOLEAN)
- `created_at` (TIMESTAMP)
- `updated_at` (TIMESTAMP)
- `last_sent` (TIMESTAMP)
- `next_scheduled` (TIMESTAMP)

## Notification Methods

Reminders are sent via:
1. **Push Notifications** (Primary) - if user has enabled
2. **Email** (Fallback) - if push unavailable
3. **In-app Banner** (Fallback) - always available

## Rate Limits
- Max 10 active reminders per user
- 100 test reminders per day
- Minimum 5-minute interval between reminders

## Best Practices

1. **Set timezone correctly** - Reminders won't work properly without it
2. **Use smart frequency** - Better engagement than fixed schedules
3. **Test first** - Verify configuration before activating
4. **Pair with notifications** - Enable push notifications for reliability
5. **Respect user preferences** - Allow easy pause/resume

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Reminders not arriving | Check timezone, enable notifications |
| Wrong time | Verify timezone with IANA format |
| Too many reminders | Reduce frequency or enable smart mode |
| "Rate limited" | Wait 1 hour, try fewer reminders |
