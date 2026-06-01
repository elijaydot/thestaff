import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SignJWT, importPKCS8 } from "npm:jose@5.9.6";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type DispatchRequest = {
  notificationId?: string;
  dryRun?: boolean;
};

type NotificationRow = {
  id: string;
  title: string;
  message: string;
  type: string;
  target_user_id: string | null;
  target_route: string | null;
  target_id: string | null;
};

type PushTokenRow = {
  id: string;
  user_id: string;
  token: string;
  platform: "ios" | "android" | "web";
};

type DeliveryStatus = "sent" | "failed" | "skipped";

type DeliveryResult = {
  status: DeliveryStatus;
  provider: string;
  responseCode: number | null;
  error: string | null;
  deactivateToken: boolean;
};

const INVALID_FCM_ERRORS = new Set([
  "InvalidRegistration",
  "NotRegistered",
  "MismatchSenderId",
]);

let cachedApnsJwt: { token: string; expiresAt: number } | null = null;

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function normalizeApnsPrivateKey(rawKey: string) {
  return rawKey.replace(/\\n/g, "\n");
}

async function getApnsJwt() {
  const now = Math.floor(Date.now() / 1000);
  if (cachedApnsJwt && cachedApnsJwt.expiresAt - 30 > now) {
    return cachedApnsJwt.token;
  }

  const teamId = Deno.env.get("APNS_TEAM_ID");
  const keyId = Deno.env.get("APNS_KEY_ID");
  const privateKey = Deno.env.get("APNS_PRIVATE_KEY");

  if (!teamId || !keyId || !privateKey) {
    return null;
  }

  const key = await importPKCS8(normalizeApnsPrivateKey(privateKey), "ES256");
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "ES256", kid: keyId })
    .setIssuer(teamId)
    .setIssuedAt(now)
    .sign(key);

  cachedApnsJwt = {
    token,
    expiresAt: now + 50 * 60,
  };

  return token;
}

function parseResponseBody(text: string) {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

async function sendViaFcm(
  token: string,
  title: string,
  body: string,
  data: Record<string, string>,
): Promise<DeliveryResult> {
  const serverKey = Deno.env.get("FCM_SERVER_KEY");
  if (!serverKey) {
    return {
      status: "skipped",
      provider: "fcm",
      responseCode: null,
      error: "FCM_SERVER_KEY is not configured",
      deactivateToken: false,
    };
  }

  const response = await fetch("https://fcm.googleapis.com/fcm/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `key=${serverKey}`,
    },
    body: JSON.stringify({
      to: token,
      priority: "high",
      notification: { title, body },
      data,
    }),
  });

  const rawText = await response.text();
  const parsed = parseResponseBody(rawText) as
    | { success?: number; failure?: number; results?: Array<{ error?: string }> }
    | string
    | null;

  if (!response.ok) {
    return {
      status: "failed",
      provider: "fcm",
      responseCode: response.status,
      error: typeof parsed === "string" ? parsed : `HTTP ${response.status}`,
      deactivateToken: false,
    };
  }

  const firstError =
    typeof parsed === "object" && parsed && Array.isArray(parsed.results)
      ? parsed.results[0]?.error || null
      : null;

  if (firstError) {
    return {
      status: "failed",
      provider: "fcm",
      responseCode: response.status,
      error: firstError,
      deactivateToken: INVALID_FCM_ERRORS.has(firstError),
    };
  }

  return {
    status: "sent",
    provider: "fcm",
    responseCode: response.status,
    error: null,
    deactivateToken: false,
  };
}

async function sendViaApns(
  token: string,
  title: string,
  body: string,
  data: Record<string, string>,
): Promise<DeliveryResult> {
  const bundleId = Deno.env.get("APNS_BUNDLE_ID");
  if (!bundleId) {
    return {
      status: "skipped",
      provider: "apns",
      responseCode: null,
      error: "APNS_BUNDLE_ID is not configured",
      deactivateToken: false,
    };
  }

  const jwt = await getApnsJwt();
  if (!jwt) {
    return {
      status: "skipped",
      provider: "apns",
      responseCode: null,
      error: "APNS credentials are not configured",
      deactivateToken: false,
    };
  }

  const useSandbox = Deno.env.get("APNS_USE_SANDBOX") === "true";
  const host = useSandbox ? "api.sandbox.push.apple.com" : "api.push.apple.com";

  const response = await fetch(`https://${host}/3/device/${encodeURIComponent(token)}`, {
    method: "POST",
    headers: {
      authorization: `bearer ${jwt}`,
      "apns-topic": bundleId,
      "apns-push-type": "alert",
      "apns-priority": "10",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      aps: {
        alert: {
          title,
          body,
        },
        sound: "default",
      },
      data,
    }),
  });

  const rawText = await response.text();
  const parsed = parseResponseBody(rawText) as
    | { reason?: string }
    | string
    | null;

  if (!response.ok) {
    const reason = typeof parsed === "object" && parsed ? parsed.reason || null : null;
    const deactivateToken =
      response.status === 410 ||
      reason === "BadDeviceToken" ||
      reason === "Unregistered";

    return {
      status: "failed",
      provider: "apns",
      responseCode: response.status,
      error: reason || (typeof parsed === "string" ? parsed : `HTTP ${response.status}`),
      deactivateToken,
    };
  }

  return {
    status: "sent",
    provider: "apns",
    responseCode: response.status,
    error: null,
    deactivateToken: false,
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return jsonResponse({ error: "Authentication required" }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ error: "Missing server configuration" }, 500);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const jwt = authHeader.replace("Bearer ", "").trim();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(jwt);

    if (authError || !user) {
      return jsonResponse({ error: "Invalid authentication token" }, 401);
    }

    const { data: roleRows, error: roleError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .limit(1);

    if (roleError) {
      return jsonResponse({ error: roleError.message }, 500);
    }

    if (!roleRows || roleRows.length === 0) {
      return jsonResponse({ error: "Admin role required" }, 403);
    }

    const body = (await req.json()) as DispatchRequest;
    if (!body.notificationId) {
      return jsonResponse({ error: "notificationId is required" }, 400);
    }

    const dryRun = Boolean(body.dryRun);

    const { data: notification, error: notificationError } = await supabase
      .from("notifications")
      .select("id, title, message, type, target_user_id, target_route, target_id")
      .eq("id", body.notificationId)
      .maybeSingle<NotificationRow>();

    if (notificationError) {
      return jsonResponse({ error: notificationError.message }, 500);
    }

    if (!notification) {
      return jsonResponse({ error: "Notification not found" }, 404);
    }

    const recipientsQuery = supabase
      .from("push_tokens")
      .select("id, user_id, token, platform")
      .eq("is_active", true);

    const { data: tokens, error: tokensError } = notification.target_user_id
      ? await recipientsQuery.eq("user_id", notification.target_user_id)
      : await recipientsQuery;

    if (tokensError) {
      return jsonResponse({ error: tokensError.message }, 500);
    }

    const tokenRows = (tokens || []) as PushTokenRow[];

    const payloadData = {
      notificationId: notification.id,
      type: notification.type,
      targetRoute: notification.target_route || "/notifications",
      targetId: notification.target_id || "",
    };

    const dataAsStrings: Record<string, string> = {
      notificationId: payloadData.notificationId,
      type: payloadData.type,
      targetRoute: payloadData.targetRoute,
      targetId: payloadData.targetId,
    };

    const logs: Array<Record<string, unknown>> = [];
    const deactivateTokenIds: string[] = [];

    let sent = 0;
    let failed = 0;
    let skipped = 0;

    for (const token of tokenRows) {
      let result: DeliveryResult;

      if (dryRun) {
        result = {
          status: "skipped",
          provider: token.platform,
          responseCode: null,
          error: "Dry run",
          deactivateToken: false,
        };
      } else if (token.platform === "android") {
        result = await sendViaFcm(
          token.token,
          notification.title,
          notification.message,
          dataAsStrings,
        );
      } else if (token.platform === "ios") {
        result = await sendViaApns(
          token.token,
          notification.title,
          notification.message,
          dataAsStrings,
        );
      } else {
        result = {
          status: "skipped",
          provider: token.platform,
          responseCode: null,
          error: "Web push delivery is not implemented",
          deactivateToken: false,
        };
      }

      if (result.status === "sent") sent += 1;
      if (result.status === "failed") failed += 1;
      if (result.status === "skipped") skipped += 1;

      if (result.deactivateToken) {
        deactivateTokenIds.push(token.id);
      }

      logs.push({
        notification_id: notification.id,
        push_token_id: token.id,
        user_id: token.user_id,
        platform: token.platform,
        provider: result.provider,
        status: result.status,
        response_code: result.responseCode,
        error_message: result.error,
        payload: payloadData,
      });
    }

    if (logs.length > 0) {
      const { error: logInsertError } = await supabase
        .from("push_delivery_attempts")
        .insert(logs);

      if (logInsertError) {
        console.error("Failed to insert push delivery logs:", logInsertError);
      }
    }

    if (deactivateTokenIds.length > 0) {
      const { error: deactivateError } = await supabase
        .from("push_tokens")
        .update({ is_active: false, last_seen_at: new Date().toISOString() })
        .in("id", deactivateTokenIds);

      if (deactivateError) {
        console.error("Failed to deactivate invalid push tokens:", deactivateError);
      }
    }

    return jsonResponse({
      ok: true,
      notificationId: notification.id,
      recipients: tokenRows.length,
      sent,
      failed,
      skipped,
      deactivatedTokens: deactivateTokenIds.length,
      dryRun,
    });
  } catch (error) {
    console.error("push-dispatch failed:", error);
    return jsonResponse(
      {
        error: error instanceof Error ? error.message : "Unexpected error",
      },
      500,
    );
  }
});
