import { createClient } from '@supabase/supabase-js';

export interface Env {
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  /** Full Firebase service-account JSON, configured as a Cloudflare secret. */
  FCM_SERVICE_ACCOUNT_JSON: string;
}

const FCM_SCOPE = 'https://www.googleapis.com/auth/firebase.messaging';
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

let cachedAccessToken: string | null = null;
let cachedAccessTokenExpiresAt = 0;

type ServiceAccount = {
  project_id: string;
  client_email: string;
  private_key: string;
};

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function encodeJsonBase64Url(value: unknown): string {
  return base64UrlEncode(new TextEncoder().encode(JSON.stringify(value)));
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const base64 = pem
    .replace(/\\n/g, '\n')
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s/g, '');
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

async function getFcmAccessToken(account: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (cachedAccessToken && cachedAccessTokenExpiresAt > now + 60) return cachedAccessToken;

  const header = encodeJsonBase64Url({ alg: 'RS256', typ: 'JWT' });
  const claims = encodeJsonBase64Url({
    iss: account.client_email,
    scope: FCM_SCOPE,
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  });
  const unsignedJwt = `${header}.${claims}`;
  const signingKey = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(account.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    signingKey,
    new TextEncoder().encode(unsignedJwt),
  );
  const assertion = `${unsignedJwt}.${base64UrlEncode(new Uint8Array(signature))}`;
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  const tokenResult = (await tokenResponse.json()) as {
    access_token?: string;
    expires_in?: number;
    error_description?: string;
  };
  if (!tokenResponse.ok || !tokenResult.access_token) {
    throw new Error(tokenResult.error_description || 'Could not authorize with Google');
  }

  cachedAccessToken = tokenResult.access_token;
  cachedAccessTokenExpiresAt = now + (tokenResult.expires_in || 3600);
  return cachedAccessToken;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS_HEADERS });

    const url = new URL(request.url);
    if (url.pathname !== '/api/notify-batch' || request.method !== 'POST') {
      return jsonResponse({ service: 'Palash Classes FCM Topic Broadcaster', status: 'ready' });
    }

    try {
      const authHeader = request.headers.get('Authorization');
      if (!authHeader?.startsWith('Bearer ')) return jsonResponse({ error: 'Unauthorized' }, 401);

      const token = authHeader.slice('Bearer '.length).trim();
      const { batch_id, title, body, data } = (await request.json()) as {
        batch_id?: string;
        title?: string;
        body?: string;
        data?: Record<string, unknown>;
      };
      if (!batch_id || !title || !body) {
        return jsonResponse({ error: 'Missing batch_id, title, or body parameter' }, 400);
      }
      if (data && Object.values(data).some((value) => typeof value !== 'string')) {
        return jsonResponse({ error: 'All notification data values must be strings' }, 400);
      }

      const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
        global: { headers: { Authorization: `Bearer ${token}` } },
      });
      const {
        data: { user: caller },
        error: authError,
      } = await supabase.auth.getUser(token);
      if (authError || !caller) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
      }

      const { data: userProfile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', caller.id)
        .single();
      if (profileError || !userProfile || !['admin', 'teacher'].includes(userProfile.role)) {
        return jsonResponse({ error: 'Forbidden: Only instructors and admins can broadcast alerts.' }, 403);
      }

      const account = JSON.parse(env.FCM_SERVICE_ACCOUNT_JSON) as ServiceAccount;
      if (!account.project_id || !account.client_email || !account.private_key) {
        throw new Error('Firebase service-account secret is missing required fields');
      }

      const accessToken = await getFcmAccessToken(account);
      const fcmResponse = await fetch(
        `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(account.project_id)}/messages:send`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            message: {
              topic: `batch_${batch_id}`,
              notification: { title, body },
              data: (data || {}) as Record<string, string>,
              android: { priority: 'high' },
            },
          }),
        },
      );
      const fcmResult = await fcmResponse.json().catch(() => ({}));
      if (!fcmResponse.ok) {
        return jsonResponse({ error: 'FCM rejected the notification', details: fcmResult }, 502);
      }
      return jsonResponse({ success: true, fcm: fcmResult });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Notification broadcast failed';
      return jsonResponse({ error: message }, 500);
    }
  },
};
