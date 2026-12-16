import { createClient } from '@supabase/supabase-js';

export interface Env {
  NOTES_BUCKET: R2Bucket;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS_HEADERS });
    }

    const url = new URL(request.url);

    // 1. SECURE PDF DOWNLOAD ROUTE
    // Validates Supabase JWT against RLS to ensure only enrolled students can download
    if (url.pathname === '/api/download-note' && request.method === 'POST') {
      try {
        const authHeader = request.headers.get('Authorization');
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
          return new Response(
            JSON.stringify({ error: 'Missing or malformed Authorization header' }),
            { status: 401, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
          );
        }

        const token = authHeader.split(' ')[1];
        const { note_id } = (await request.json()) as { note_id: string };

        if (!note_id) {
          return new Response(
            JSON.stringify({ error: 'Missing note_id parameter' }),
            { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
          );
        }

        // Initialize Supabase scoped to the student's JWT token
        const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
          global: { headers: { Authorization: `Bearer ${token}` } },
        });

        // Query notes table. Supabase RLS policy `notes_select_policy`
        // guarantees this query returns 0 rows if student is not enrolled in the batch!
        const { data: note, error: noteErr } = await supabase
          .from('notes')
          .select('id, title, file_r2_key, file_size_bytes, batch_id')
          .eq('id', note_id)
          .single();

        if (noteErr || !note) {
          return new Response(
            JSON.stringify({ error: 'Access denied: You are not enrolled in the batch for this note.' }),
            { status: 403, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
          );
        }

        // Fetch file directly from Cloudflare R2 ($0 egress fees!)
        const object = await env.NOTES_BUCKET.get(note.file_r2_key);
        if (!object) {
          return new Response(
            JSON.stringify({ error: 'File not found in storage bucket' }),
            { status: 404, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
          );
        }

        // Increment download count asynchronously
        await supabase.rpc('increment_note_download', { p_note_id: note_id }).catch(() => {});

        const headers = new Headers();
        object.writeHttpMetadata(headers);
        headers.set('etag', object.httpEtag);
        headers.set('Content-Type', 'application/pdf');
        headers.set(
          'Content-Disposition',
          `inline; filename="${encodeURIComponent(note.title)}.pdf"`
        );
        for (const [k, v] of Object.entries(CORS_HEADERS)) {
          headers.set(k, v);
        }

        return new Response(object.body, { headers });
      } catch (err: any) {
        return new Response(
          JSON.stringify({ error: err.message || 'Internal server error' }),
          { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
        );
      }
    }

    // 2. TEACHER/ADMIN PDF UPLOAD ROUTE
    if (url.pathname === '/api/upload-note' && request.method === 'PUT') {
      try {
        const authHeader = request.headers.get('Authorization');
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
          return new Response(
            JSON.stringify({ error: 'Unauthorized' }),
            { status: 401, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
          );
        }

        const token = authHeader.split(' ')[1];
        const r2Key = url.searchParams.get('key');

        if (!r2Key) {
          return new Response(
            JSON.stringify({ error: 'Missing key query parameter' }),
            { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
          );
        }

        // Verify caller is teacher or admin
        const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
          global: { headers: { Authorization: `Bearer ${token}` } },
        });

        const { data: userProfile, error: profErr } = await supabase
          .from('profiles')
          .select('role')
          .single();

        if (profErr || !userProfile || !['admin', 'teacher'].includes(userProfile.role)) {
          return new Response(
            JSON.stringify({ error: 'Forbidden: Only teachers and admins may upload files.' }),
            { status: 403, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
          );
        }

        // Stream binary upload directly into R2
        await env.NOTES_BUCKET.put(r2Key, request.body, {
          httpMetadata: {
            contentType: request.headers.get('Content-Type') || 'application/pdf',
          },
        });

        return new Response(
          JSON.stringify({ success: true, key: r2Key }),
          { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
        );
      } catch (err: any) {
        return new Response(
          JSON.stringify({ error: err.message }),
          { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
        );
      }
    }

    return new Response(
      JSON.stringify({ service: 'Palash Classes R2 Secure Signer', status: 'operational' }),
      { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    );
  },
};
