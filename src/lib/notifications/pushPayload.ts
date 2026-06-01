export type PushNotificationType =
  | 'challenge'
  | 'day_completed'
  | 'member_joined'
  | 'prayer'
  | 'prayer_followup'
  | 'entry'
  | 'daily_reminder'
  | 'letter'
  | 'achievement'
  | 'group_update'
  | 'group_join_request'
  | 'group_request_approved'
  | 'group_request_declined'
  | 'family'
  | 'broadcast'
  | 'announcement'
  | 'update'
  | 'encouragement';

export interface ParsedPushPayload {
  notificationId: string | null;
  campaignId: string | null;
  type: PushNotificationType | null;
  targetRoute: string | null;
  targetId: string | null;
}

const KNOWN_TYPES = new Set<PushNotificationType>([
  'challenge',
  'day_completed',
  'member_joined',
  'prayer',
  'prayer_followup',
  'entry',
  'daily_reminder',
  'letter',
  'achievement',
  'group_update',
  'group_join_request',
  'group_request_approved',
  'group_request_declined',
  'family',
  'broadcast',
  'announcement',
  'update',
  'encouragement',
]);

function pickString(source: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }
  return null;
}

export function parsePushPayload(payload: unknown): ParsedPushPayload {
  if (!payload || typeof payload !== 'object') {
    return {
      notificationId: null,
      campaignId: null,
      type: null,
      targetRoute: null,
      targetId: null,
    };
  }

  const asRecord = payload as Record<string, unknown>;
  const typeValue = pickString(asRecord, ['type', 'notificationType', 'notification_type']);
  const type = typeValue && KNOWN_TYPES.has(typeValue as PushNotificationType)
    ? (typeValue as PushNotificationType)
    : null;

  return {
    notificationId: pickString(asRecord, ['notificationId', 'notification_id', 'id']),
    campaignId: pickString(asRecord, ['campaignId', 'campaign_id']),
    type,
    targetRoute: pickString(asRecord, ['targetRoute', 'target_route', 'route']),
    targetId: pickString(asRecord, ['targetId', 'target_id']),
  };
}

function resolveRouteFromType(type: PushNotificationType | null, targetId: string | null): string {
  switch (type) {
    case 'challenge':
    case 'day_completed':
    case 'member_joined':
      return targetId ? `/challenges/${encodeURIComponent(targetId)}` : '/challenges';
    case 'prayer':
    case 'prayer_followup':
      return '/prayers';
    case 'entry':
    case 'daily_reminder':
      return '/entries';
    case 'letter':
      return targetId ? `/letters?letterId=${encodeURIComponent(targetId)}` : '/letters';
    case 'achievement':
      return '/achievements';
    case 'group_update':
    case 'group_join_request':
    case 'group_request_approved':
    case 'group_request_declined':
    case 'family':
      return '/family';
    default:
      return '/notifications';
  }
}

export function resolvePushTargetRoute(payload: unknown): string {
  const parsed = parsePushPayload(payload);
  const route = parsed.targetRoute || resolveRouteFromType(parsed.type, parsed.targetId);
  const routeWithSlash = route.startsWith('/') ? route : `/${route}`;
  const [path, query] = routeWithSlash.split('?', 2);
  const params = new URLSearchParams(query || '');

  if (!params.has('source')) {
    params.set('source', 'push');
  }

  if (parsed.type && !params.has('pushType')) {
    params.set('pushType', parsed.type);
  }

  if (parsed.targetId && !params.has('targetId')) {
    params.set('targetId', parsed.targetId);
  }

  if (parsed.notificationId && !params.has('notificationId')) {
    params.set('notificationId', parsed.notificationId);
  }

  const serialized = params.toString();
  return serialized ? `${path}?${serialized}` : path;
}
