// Supabase Edge Function: create-invitation
// Enforces Workspace Owner authorization, creates a hashed Pending Member invitation,
// and delivers the invitation email via Resend.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INVITATION_EXPIRY_DAYS = 7;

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

function generateSecureToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const resendApiKey = Deno.env.get('RESEND_API_KEY');
  const resendFrom = Deno.env.get('RESEND_FROM_EMAIL') ?? 'ClientFlow <onboarding@resend.dev>';
  const appOrigin = Deno.env.get('APP_ORIGIN') ?? 'http://localhost:5173';

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: 'Server configuration missing' }, 500);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return jsonResponse({ error: 'Authentication required' }, 401);
  }
  const jwt = authHeader.replace('Bearer ', '');

  const adminClient = createClient(supabaseUrl, serviceRoleKey);

  // 1. Verify caller identity from JWT
  const {
    data: { user },
    error: authError,
  } = await adminClient.auth.getUser(jwt);

  if (authError || !user) {
    return jsonResponse({ error: 'Invalid or expired session' }, 401);
  }

  // 2. Parse and validate request payload
  let payload: { workspaceId?: string; email?: string; role?: string };
  try {
    payload = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON payload' }, 400);
  }

  const workspaceId = payload.workspaceId?.trim();
  const normalizedEmail = payload.email?.trim().toLowerCase() ?? '';

  if (!workspaceId || !EMAIL_PATTERN.test(normalizedEmail)) {
    return jsonResponse({ error: 'Valid workspaceId and email are required' }, 400);
  }

  if (payload.role && payload.role !== 'Member') {
    return jsonResponse({ error: 'V1 invitations are restricted to Team Members only' }, 400);
  }

  // 3. Verify workspace membership & Owner role in trusted DB records
  const { data: membership, error: membershipError } = await adminClient
    .from('workspace_members')
    .select('workspaces ( name )')
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (membershipError || !membership) {
    return jsonResponse({ error: 'You do not belong to this workspace' }, 403);
  }

  const { data: profile, error: profileError } = await adminClient
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError || profile?.role !== 'owner') {
    return jsonResponse({ error: 'Only Workspace Owners can invite members' }, 403);
  }

  // 4. Prevent duplicate active member or pending invitation
  const { data: existingProfile } = await adminClient
    .from('profiles')
    .select('id')
    .ilike('email', normalizedEmail)
    .maybeSingle();

  if (existingProfile) {
    const { data: existingMember } = await adminClient
      .from('workspace_members')
      .select('id')
      .eq('workspace_id', workspaceId)
      .eq('user_id', existingProfile.id)
      .maybeSingle();

    if (existingMember) {
      return jsonResponse({ error: 'This user is already a workspace member' }, 409);
    }
  }

  const { data: pendingInvite } = await adminClient
    .from('invitations')
    .select('id, expires_at')
    .eq('workspace_id', workspaceId)
    .ilike('email', normalizedEmail)
    .eq('status', 'Pending')
    .maybeSingle();

  if (pendingInvite) {
    if (new Date(pendingInvite.expires_at) > new Date()) {
      return jsonResponse({ error: 'A pending invitation already exists for this email' }, 409);
    }
    await adminClient
      .from('invitations')
      .update({ status: 'Expired' })
      .eq('id', pendingInvite.id);
  }

  // 5. Create invitation storing only SHA-256 hash of token
  const rawToken = generateSecureToken();
  const tokenHash = await sha256Hex(rawToken);
  const expiresAt = new Date(
    Date.now() + INVITATION_EXPIRY_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  const { data: created, error: insertError } = await adminClient
    .from('invitations')
    .insert({
      workspace_id: workspaceId,
      email: normalizedEmail,
      role: 'Member',
      invited_by: user.id,
      token_hash: tokenHash,
      status: 'Pending',
      expires_at: expiresAt,
    })
    .select('id, workspace_id, email, role, invited_by, status, expires_at, created_at')
    .single();

  if (insertError || !created) {
    return jsonResponse({ error: 'Failed to create invitation' }, 500);
  }

  // 6. Send email via Resend
  const workspaceObj = Array.isArray(membership.workspaces)
    ? membership.workspaces[0]
    : membership.workspaces;
  const workspaceName = workspaceObj?.name ?? 'ClientFlow';
  const acceptUrl = `${appOrigin}/invitations/accept?token=${encodeURIComponent(rawToken)}`;

  if (resendApiKey) {
    const emailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: resendFrom,
        to: [normalizedEmail],
        subject: `You're invited to join ${workspaceName} on ClientFlow`,
        html: `<p>You have been invited to join <strong>${workspaceName}</strong> as a Team Member.</p><p><a href="${acceptUrl}">Accept Invitation</a></p><p>This invitation expires in ${INVITATION_EXPIRY_DAYS} days.</p>`,
      }),
    });

    if (!emailRes.ok) {
      return jsonResponse(
        {
          invitation: created,
          emailDelivered: false,
          warning: 'Invitation created, but email delivery failed.',
        },
        201
      );
    }
  }

  return jsonResponse({ invitation: created, emailDelivered: Boolean(resendApiKey) }, 201);
});
