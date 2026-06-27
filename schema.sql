-- ============================================================
-- SMSGo Supabase Schema v2
-- Run this in Supabase SQL Editor
-- ============================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- 1. Helper function: is_admin()
-- ============================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admins WHERE id = auth.uid()
  );
$$;

-- ============================================================
-- 2. profiles (auto-created on signup via trigger)
-- ============================================================
CREATE TABLE IF NOT EXISTS profiles (
  id         UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name  TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own profile" ON profiles;
CREATE POLICY "Users can read own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Admins can read all profiles" ON profiles;
CREATE POLICY "Admins can read all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (is_admin());

DROP POLICY IF EXISTS "Admins can insert profiles" ON profiles;
CREATE POLICY "Admins can insert profiles"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admins can update profiles" ON profiles;
CREATE POLICY "Admins can update profiles"
  ON profiles FOR UPDATE
  TO authenticated
  USING (is_admin());

DROP POLICY IF EXISTS "Admins can delete profiles" ON profiles;
CREATE POLICY "Admins can delete profiles"
  ON profiles FOR DELETE
  TO authenticated
  USING (is_admin());

-- Trigger: auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- 3. admins
-- ============================================================
CREATE TABLE IF NOT EXISTS admins (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE admins ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow admin to read their row" ON admins;
CREATE POLICY "Allow admin to read their row"
  ON admins FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Admins can read admins table" ON admins;
CREATE POLICY "Admins can read admins table"
  ON admins FOR SELECT
  TO authenticated
  USING (is_admin());

-- ============================================================
-- 4. access_keys (license keys)
-- ============================================================
CREATE TABLE IF NOT EXISTS access_keys (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key_code     TEXT NOT NULL UNIQUE,
  user_id      UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  expires_at   TIMESTAMPTZ NOT NULL,
  is_active    BOOLEAN DEFAULT true,
  created_at   TIMESTAMPTZ DEFAULT now(),
  activated_at TIMESTAMPTZ
);

ALTER TABLE access_keys ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own activated keys" ON access_keys;
CREATE POLICY "Users can read own activated keys"
  ON access_keys FOR SELECT
  USING (
    id IN (
      SELECT access_key_id FROM license_activations
      WHERE user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Admins can read all keys" ON access_keys;
CREATE POLICY "Admins can read all keys"
  ON access_keys FOR SELECT
  TO authenticated
  USING (is_admin());

DROP POLICY IF EXISTS "Admins can insert keys" ON access_keys;
CREATE POLICY "Admins can insert keys"
  ON access_keys FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admins can update keys" ON access_keys;
CREATE POLICY "Admins can update keys"
  ON access_keys FOR UPDATE
  TO authenticated
  USING (is_admin());

DROP POLICY IF EXISTS "Admins can delete keys" ON access_keys;
CREATE POLICY "Admins can delete keys"
  ON access_keys FOR DELETE
  TO authenticated
  USING (is_admin());

-- ============================================================
-- 5. license_activations (links user + key + device)
-- ============================================================
CREATE TABLE IF NOT EXISTS license_activations (
  id                 UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  access_key_id      UUID NOT NULL UNIQUE REFERENCES access_keys(id) ON DELETE CASCADE,
  user_id            UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_fingerprint TEXT NOT NULL,
  activated_at       TIMESTAMPTZ DEFAULT now(),
  last_seen_at       TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE license_activations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own license activations" ON license_activations;
CREATE POLICY "Users can read own license activations"
  ON license_activations FOR SELECT
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can insert own license activations" ON license_activations;
CREATE POLICY "Users can insert own license activations"
  ON license_activations FOR INSERT
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update own license activations" ON license_activations;
CREATE POLICY "Users can update own license activations"
  ON license_activations FOR UPDATE
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Admins can read all activations" ON license_activations;
CREATE POLICY "Admins can read all activations"
  ON license_activations FOR SELECT
  TO authenticated
  USING (is_admin());

-- ============================================================
-- 6. license_cache (revocation status, admin-only writes)
-- ============================================================
CREATE TABLE IF NOT EXISTS license_cache (
  key_id     UUID PRIMARY KEY REFERENCES access_keys(id) ON DELETE CASCADE,
  revoked    BOOLEAN DEFAULT false,
  revoked_at TIMESTAMPTZ,
  reason     TEXT,
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE license_cache ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own license cache" ON license_cache;
CREATE POLICY "Users can read own license cache"
  ON license_cache FOR SELECT
  USING (
    key_id IN (
      SELECT access_key_id FROM license_activations
      WHERE user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Admins can read all license cache" ON license_cache;
CREATE POLICY "Admins can read all license cache"
  ON license_cache FOR SELECT
  TO authenticated
  USING (is_admin());

-- ============================================================
-- 7. Indexes
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_admins_id ON public.admins(id);

CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON public.profiles(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_access_keys_key_code ON public.access_keys(key_code);
CREATE INDEX IF NOT EXISTS idx_access_keys_user_id ON public.access_keys(user_id);
CREATE INDEX IF NOT EXISTS idx_access_keys_created_at ON public.access_keys(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_access_keys_expires_at ON public.access_keys(expires_at);
CREATE INDEX IF NOT EXISTS idx_access_keys_is_active ON public.access_keys(is_active);
CREATE INDEX IF NOT EXISTS idx_access_keys_status ON public.access_keys(user_id, expires_at);

CREATE INDEX IF NOT EXISTS idx_license_activations_fingerprint ON public.license_activations(device_fingerprint);
CREATE INDEX IF NOT EXISTS idx_license_activations_user_id ON public.license_activations(user_id);
CREATE INDEX IF NOT EXISTS idx_license_activations_access_key_id ON public.license_activations(access_key_id);
CREATE INDEX IF NOT EXISTS idx_license_activations_activated_at ON public.license_activations(activated_at DESC);
CREATE INDEX IF NOT EXISTS idx_license_activations_composite ON public.license_activations(user_id, access_key_id, activated_at DESC);

-- ============================================================
-- 8. RPC Functions
-- ============================================================

-- 8a. get_dashboard_stats() — single RPC for entire dashboard
CREATE OR REPLACE FUNCTION public.get_dashboard_stats()
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_now timestamptz := now();
  v_is_admin boolean;
  result json;
BEGIN
  SELECT EXISTS(SELECT 1 FROM public.admins WHERE id = auth.uid()) INTO v_is_admin;
  IF NOT v_is_admin THEN
    RAISE EXCEPTION 'Access denied: admin role required';
  END IF;

  SELECT json_build_object(
    'stats', json_build_object(
      'total_users', (SELECT count(*) FROM public.profiles),
      'total_keys', (SELECT count(*) FROM public.access_keys),
      'available_keys', (
        SELECT count(*) FROM public.access_keys
        WHERE user_id IS NULL AND expires_at > v_now
      ),
      'bound_keys', (
        SELECT count(*) FROM public.access_keys
        WHERE user_id IS NOT NULL AND expires_at > v_now
      ),
      'expired_keys', (
        SELECT count(*) FROM public.access_keys
        WHERE expires_at <= v_now
      ),
      'total_devices', (
        SELECT count(DISTINCT device_fingerprint)
        FROM public.license_activations
      )
    ),
    'recent_registrations', (
      SELECT COALESCE(json_agg(sub), '[]'::json) FROM (
        SELECT p.id, p.full_name, p.created_at
        FROM public.profiles p
        ORDER BY p.created_at DESC
        LIMIT 5
      ) sub
    ),
    'recent_activations', (
      SELECT COALESCE(json_agg(sub), '[]'::json) FROM (
        SELECT
          la.access_key_id,
          la.user_id,
          la.device_fingerprint,
          la.activated_at,
          ak.key_code
        FROM public.license_activations la
        JOIN public.access_keys ak ON ak.id = la.access_key_id
        ORDER BY la.activated_at DESC
        LIMIT 5
      ) sub
    )
  ) INTO result;

  RETURN result;
END;
$$;

-- 8b. get_user_emails(uids uuid[]) — batch fetch emails from auth.users
CREATE OR REPLACE FUNCTION public.get_user_emails(uids uuid[])
RETURNS json
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT COALESCE(json_object_agg(id, email), '{}'::json)
  FROM auth.users
  WHERE id = ANY(uids);
$$;

-- 8c. unbind_key(p_key_id uuid) — remove user assignment + activations
CREATE OR REPLACE FUNCTION public.unbind_key(p_key_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_is_admin boolean;
  v_key record;
  v_result json;
BEGIN
  SELECT EXISTS(SELECT 1 FROM public.admins WHERE id = auth.uid()) INTO v_is_admin;
  IF NOT v_is_admin THEN
    RAISE EXCEPTION 'Access denied: admin role required';
  END IF;

  SELECT * INTO v_key FROM public.access_keys WHERE id = p_key_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Key not found';
  END IF;

  IF v_key.user_id IS NULL THEN
    RAISE EXCEPTION 'Key is not bound to any user';
  END IF;

  DELETE FROM public.license_activations WHERE access_key_id = p_key_id;
  DELETE FROM public.license_cache WHERE key_id = p_key_id;

  UPDATE public.access_keys
  SET user_id = NULL, activated_at = NULL
  WHERE id = p_key_id
  RETURNING row_to_json(access_keys.*) INTO v_result;

  RETURN v_result;
END;
$$;

-- 8d. renew_key(p_key_id uuid, p_new_expiration timestamptz)
CREATE OR REPLACE FUNCTION public.renew_key(
  p_key_id uuid,
  p_new_expiration timestamptz
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_is_admin boolean;
  v_key record;
BEGIN
  SELECT EXISTS(SELECT 1 FROM public.admins WHERE id = auth.uid()) INTO v_is_admin;
  IF NOT v_is_admin THEN
    RAISE EXCEPTION 'Access denied: admin role required';
  END IF;

  IF p_new_expiration <= now() THEN
    RAISE EXCEPTION 'Expiration must be in the future';
  END IF;

  UPDATE public.access_keys
  SET expires_at = p_new_expiration
  WHERE id = p_key_id
  RETURNING row_to_json(access_keys.*) INTO v_key;

  IF v_key IS NULL THEN
    RAISE EXCEPTION 'Key not found';
  END IF;

  RETURN v_key;
END;
$$;
