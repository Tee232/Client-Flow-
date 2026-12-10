-- Links the two existing Supabase Auth demo users to one ClientFlow workspace.
-- Run setup-all.sql first, then create the Auth users in the Supabase Dashboard.
-- This seed only reads existing Auth users and does not alter Auth records.

DO $$
DECLARE
  v_owner_user_id UUID;
  v_member_user_id UUID;
  v_workspace_id UUID := 'a2000000-0000-4000-8000-000000000001';
BEGIN
  SELECT id
  INTO v_owner_user_id
  FROM auth.users
  WHERE lower(email) = 'creativeowner@clientflow.com';

  SELECT id
  INTO v_member_user_id
  FROM auth.users
  WHERE lower(email) = 'teammember@clientflow.com';

  IF v_owner_user_id IS NULL THEN
    RAISE EXCEPTION 'Create creativeowner@clientflow.com in Supabase Auth before running this seed';
  END IF;

  IF v_member_user_id IS NULL THEN
    RAISE EXCEPTION 'Create teammember@clientflow.com in Supabase Auth before running this seed';
  END IF;

  IF v_owner_user_id = v_member_user_id THEN
    RAISE EXCEPTION 'The owner and member demo emails must belong to different Auth users';
  END IF;

  INSERT INTO public.profiles (id, full_name, email, role)
  SELECT
    auth_user.id,
    COALESCE(NULLIF(auth_user.raw_user_meta_data ->> 'full_name', ''), 'Alex Morgan'),
    lower(auth_user.email),
    'owner'
  FROM auth.users AS auth_user
  WHERE auth_user.id = v_owner_user_id
  ON CONFLICT (id) DO UPDATE
  SET full_name = EXCLUDED.full_name,
      email = EXCLUDED.email,
      role = EXCLUDED.role;

  INSERT INTO public.profiles (id, full_name, email, role)
  SELECT
    auth_user.id,
    COALESCE(NULLIF(auth_user.raw_user_meta_data ->> 'full_name', ''), 'Jordan Lee'),
    lower(auth_user.email),
    'member'
  FROM auth.users AS auth_user
  WHERE auth_user.id = v_member_user_id
  ON CONFLICT (id) DO UPDATE
  SET full_name = EXCLUDED.full_name,
      email = EXCLUDED.email,
      role = EXCLUDED.role;

  INSERT INTO public.workspaces (id, name)
  VALUES (v_workspace_id, 'ClientFlow Studio')
  ON CONFLICT (id) DO UPDATE
  SET name = EXCLUDED.name;

  INSERT INTO public.workspace_members (workspace_id, user_id, role, job_title)
  VALUES
    (v_workspace_id, v_owner_user_id, 'Owner', 'Creative Director'),
    (v_workspace_id, v_member_user_id, 'Member', 'Senior Brand Designer')
  ON CONFLICT (workspace_id, user_id) DO UPDATE
  SET role = EXCLUDED.role,
      job_title = EXCLUDED.job_title;

  INSERT INTO public.projects (
    id,
    v_workspace_id,
    name,
    client_name,
    description,
    status,
    progress,
    start_date,
    due_date,
    assigned_to
  )
  VALUES (
    'a3000000-0000-4000-8000-000000000001',
    workspace_id,
    'Northstar brand refresh',
    'Northstar Coffee',
    'Refresh the visual identity and launch-ready brand assets.',
    'In progress',
    0,
    CURRENT_DATE,
    CURRENT_DATE + 30,
    v_member_user_id
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.project_assignments (project_id, user_id)
  VALUES ('a3000000-0000-4000-8000-000000000001', v_member_user_id)
  ON CONFLICT (project_id, user_id) DO NOTHING;

  INSERT INTO public.project_milestones (
    id, project_id, name, description, target_date, status
  )
  VALUES (
    'a4000000-0000-4000-8000-000000000001',
    'a3000000-0000-4000-8000-000000000001',
    'Visual direction',
    'Explore and confirm the updated brand direction.',
    CURRENT_DATE + 14,
    'In progress'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.project_deliverables (
    id,
    project_id,
    milestone_id,
    title,
    description,
    assignee_user_id,
    due_date,
    status
  )
  VALUES (
    'a5000000-0000-4000-8000-000000000001',
    'a3000000-0000-4000-8000-000000000001',
    'a4000000-0000-4000-8000-000000000001',
    'Present the first moodboard',
    'Share visual references, a colour direction, and a concise rationale.',
    v_member_user_id,
    CURRENT_DATE + 10,
    'In progress'
  )
  ON CONFLICT (id) DO NOTHING;
END;
$$;
