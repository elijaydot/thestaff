# ElevenLabs Scribe Token Function

## Overview
Generates temporary authentication tokens for ElevenLabs speech-to-text transcription service. Ensures secure access and prevents token exposure on the client side.

## Endpoint
- **Function**: `elevenlabs-scribe-token`
- **URL**: `{SUPABASE_URL}/functions/v1/elevenlabs-scribe-token`
- **Method**: `POST`
- **Authentication**: Required (Bearer token)

## Purpose

This function acts as a secure intermediary between the client app and ElevenLabs API:
- Generates temporary tokens server-side
- Prevents API key exposure in browser
- Handles rate limiting and quotas
- Logs usage for billing purposes

## Request Schema

```typescript
interface ScribeTokenRequest {
  action: "get-token" | "validate" | "revoke";
  duration?: number;  // Hours (default: 1, max: 24)
}
```

## Actions

### Get Token (get-token)
Retrieves a new temporary token for voice transcription.

```bash
curl -X POST https://your-supabase.functions.co/elevenlabs-scribe-token \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "get-token",
    "duration": 1
  }'
```

### Validate (validate)
Checks if a token is valid and active.

```bash
curl -X POST https://your-supabase.functions.co/elevenlabs-scribe-token \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "validate"
  }'
```

### Revoke (revoke)
Revokes a token before expiration (for logout/cleanup).

```bash
curl -X POST https://your-supabase.functions.co/elevenlabs-scribe-token \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "revoke"
  }'
```

## Response Schema

```typescript
interface ScribeTokenResponse {
  action: string;
  token?: string;              // Temporary token
  expiresIn?: number;          // Seconds until expiration
  expiresAt?: string;          // ISO timestamp
  isValid?: boolean;           // For validate action
  message?: string;            // Success/error message
  success: boolean;
}
```

## Example Response - Get Token

```json
{
  "action": "get-token",
  "token": "tmp_elevenlabs_abc123def456...",
  "expiresIn": 3600,
  "expiresAt": "2026-02-10T14:00:00Z",
  "message": "Token generated successfully",
  "success": true
}
```

## Usage in Client

```typescript
// 1. Get token from your function
const response = await fetch(
  `${SUPABASE_URL}/functions/v1/elevenlabs-scribe-token`,
  {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${userToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ action: 'get-token', duration: 1 }),
  }
);

const { token, expiresIn } = await response.json();

// 2. Use token with ElevenLabs API
const scribeClient = new ElevenLabs({
  apiKey: token,
  baseUrl: 'https://api.elevenlabs.io/v1',
});

// 3. Refresh token before expiration
setTimeout(() => {
  refreshToken();
}, (expiresIn - 60) * 1000); // Refresh 60 seconds before expiry
```

## Error Handling

| Status | Error | Cause |
|--------|-------|-------|
| 401 | UNAUTHORIZED | Missing or invalid token |
| 400 | Invalid action | action not in ["get-token", "validate", "revoke"] |
| 400 | Invalid duration | duration > 24 or < 0.25 |
| 429 | Rate limited | Too many token requests |
| 500 | Token generation failed | Third-party service error |

## Rate Limits

- **Token Requests**: 60 per hour per user
- **Active Tokens**: Max 5 concurrent tokens per user
- **Duration**: 1 minute to 24 hours

## Security Features

### Token Isolation
- Tokens are scoped to individual users
- Cannot be used to access account data
- Limited to speech-to-text operations only

### Expiration
- Default: 1 hour
- Auto-revokes on expiration
- Server validates expiration

### Logging
- All token operations logged
- Usage tracked for billing
- Anomalies flagged

## Implementation Example

```typescript
async function getElevenLabsToken() {
  try {
    const response = await fetch(
      `${process.env.SUPABASE_URL}/functions/v1/elevenlabs-scribe-token`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${userToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'get-token',
          duration: 1,
        }),
      }
    );

    if (!response.ok) {
      throw new Error('Failed to get token');
    }

    const { token, expiresIn } = await response.json();
    
    // Store token and expiration
    sessionStorage.setItem('elevenlabs_token', token);
    sessionStorage.setItem('elevenlabs_expires', Date.now() + (expiresIn * 1000));
    
    return token;
  } catch (error) {
    console.error('Token error:', error);
    throw error;
  }
}
```

## ElevenLabs Integration

### Configuration

```typescript
import { ElevenLabsClient } from '@elevenlabs/node';

async function initializeElevenLabsClient() {
  const token = await getElevenLabsToken();
  
  return new ElevenLabsClient({
    apiKey: token,
    timeout: 30000,
  });
}
```

### Supported Operations

Once authenticated with token:
- **Speech-to-Text**: Transcribe audio to text
- **Audio Processing**: Query available models
- **Streaming**: Real-time transcription

## Examples

### React Hook Implementation

```typescript
function useElevenLabsAuth() {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [expiresIn, setExpiresIn] = useState<number>(0);

  useEffect(() => {
    const fetchToken = async () => {
      setLoading(true);
      try {
        const response = await fetch(
          `${process.env.SUPABASE_URL}/functions/v1/elevenlabs-scribe-token`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${userToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ action: 'get-token' }),
          }
        );
        const data = await response.json();
        setToken(data.token);
        setExpiresIn(data.expiresIn);
      } catch (error) {
        console.error('Failed to get token:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchToken();
  }, []);

  return { token, loading, expiresIn };
}
```

## Testing

```bash
# Get new token
curl -X POST https://your-supabase.functions.co/elevenlabs-scribe-token \
  -H "Authorization: Bearer YOUR_VALID_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "get-token",
    "duration": 1
  }'

# Validate token
curl -X POST https://your-supabase.functions.co/elevenlabs-scribe-token \
  -H "Authorization: Bearer YOUR_VALID_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "validate"
  }'
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Token expired | Call get-token again before duration expires |
| Auth failed | Check user JWT token is valid |
| Rate limited | Wait 1 minute before requesting new token |
| "Invalid action" | Verify action spelling and is in allowed list |

## Best Practices

1. **Auto-refresh**: Refresh token 1 minute before expiry
2. **Error handling**: Gracefully handle expired tokens
3. **Single token**: Keep only one active token per session
4. **Revoke on logout**: Call revoke action on session end
5. **Duration**: Use 1-hour duration for most sessions

## Database Schema

Token metadata stored in `voice_tokens` table:
- `id` (UUID, Primary Key)
- `user_id` (UUID, Foreign Key)
- `token_hash` (VARCHAR) - For lookups
- `created_at` (TIMESTAMP)
- `expires_at` (TIMESTAMP)
- `is_valid` (BOOLEAN)
- `source` (VARCHAR) - Application identifier

## Cost Considerations

- Each token generation: $0.001 (minimal)
- ElevenLabs speech-to-text: $0.30 per 1M characters
- Tokens don't consume credits until used
