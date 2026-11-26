// Supabase Edge Function: accept-invitation
// Validates a hashed invitation token, checks Pending status and expiry,
// creates Team Member workspace membership, and marks the invitation Accepted.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function jsonResponse(body: Record<string, unknown>, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

async function sha256Hex(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: 'Server configuration missing' }, 500);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey);

  let token = '';
  let fullName = '';
  let password = '';

  if (req.method === 'GET') {
    token = new URL(req.url).searchParams.get('token')?.trim() ?? '';
  } else if (req.method === 'POST') {
    try {
      const body = (await req.json()) as {
        token?: string;
        fullName?: string;
        password?: string;
      };
      token = body.token?.trim() ?? '';
      fullName = body.fullName?.trim() ?? '';
      password = body.password ?? '';
    } catch {
      return jsonResponse({ error: 'Invalid JSON payload' }, 400);
    }
  } else {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  if (!token) {
    return jsonResponse({ error: 'Invitation token is required' }, 400);
  }

  const tokenHash = await sha256Hex(token);

  const { data: invite, error: lookupError } = await adminClient
    .from('invitations')
    .select('id, workspace_id, email, role, status, expires_at, workspaces ( name )')
    .eq('token_hash', tokenHash)
    .maybeSingle();

  if (lookupError || !invite) {
    return jsonResponse({ error: 'Invitation not found or invalid' }, 404);
  }

  if (invite.status === 'Revoked') {
    return jsonResponse({ error: 'This invitation has been revoked' }, 410);
  }
  if (invite.status === 'Accepted') {
    return jsonResponse({ error: 'This invitation has already been accepted' }, 409);
  }
  if (invite.status === 'Expired' || new Date(invite.expires_at) <= new Date()) {
    if (invite.status === 'Pending') {
      await adminClient
        .from('invitations')
        .update({ status: 'Expired' })
        .eq('id', invite.id);
    }
    return jsonResponse({ error: 'This invitation has expired' }, 410);
  }

  const workspaceObj = Array.isArray(invite.workspaces)
    ? invite.workspaces[0]
    : invite.workspaces;
  const workspaceName = workspaceObj?.name ?? 'ClientFlow Workspace';

  if (req.method === 'GET') {
    return jsonResponse(
      {
        valid: true,
        email: invite.email,
        role: invite.role,
        workspaceName,
        expiresAt: invite.expires_at,
      },
      200
    );
  }

  // POST: complete invitation acceptance
  let { data: profile } = await adminClient
    .from('profiles')
    .select('id')
    .ilike('email', invite.email)
    .maybeSingle();

  if (!profile) {
    if (!fullName || password.length < 8) {
      return jsonResponse(
        { error: 'Full name and a password of at least 8 characters are required' },
        400
      );
    }

    const { data: authCreated, error: createUserError } =
      await adminClient.auth.admin.createUser({
        email: invite.email,
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName },
      });

    if (createUserError || !authCreated.user) {
      return jsonResponse({ error: 'Unable to create invited user account' }, 500);
    }

    const { error: profileInsertError } = await adminClient.from('profiles').insert({
      id: authCreated.user.id,
      full_name: fullName,
      email: invite.email,
    });

    if (profileInsertError) {
      return jsonResponse({ error: 'Unable to create user profile' }, 500);
    }

    profile = { id: authCreated.user.id };
  }

  const { error: memberError } = await adminClient.from('workspace_members').upsert(
    {
      workspace_id: invite.workspace_id,
      user_id: profile.id,
      role: 'Member',
    },
    { onConflict: 'workspace_id,user_id' }
  );

  if (memberError) {
    return jsonResponse({ error: 'Unable to add member to workspace' }, 500);
  }

  const { error: acceptError } = await adminClient
    .from('invitations')
    .update({ status: 'Accepted' })
    .eq('id', invite.id);

  if (acceptError) {
    return jsonResponse({ error: 'Unable to finalize invitation status' }, 500);
  }

  return jsonResponse({ accepted: true, workspaceName, email: invite.email }, 200);
});
