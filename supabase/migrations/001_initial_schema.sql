-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Profiles (extends auth.users)
CREATE TABLE public.profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT,
  phone       TEXT,
  name        TEXT,
  avatar_url  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger: auto-create profile on new auth user
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, phone, name)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.phone,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.email)
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Stables
CREATE TABLE public.stables (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  owner_id   UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Stable members (RBAC)
CREATE TABLE public.stable_members (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stable_id  UUID NOT NULL REFERENCES public.stables(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES public.profiles(id),
  role       TEXT NOT NULL CHECK (role IN ('owner', 'manager', 'groom', 'professional')),
  invited_by UUID REFERENCES public.profiles(id),
  joined_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  removed_at TIMESTAMPTZ,
  UNIQUE (stable_id, user_id)
);

-- Invite tokens
CREATE TABLE public.invite_tokens (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stable_id  UUID NOT NULL REFERENCES public.stables(id) ON DELETE CASCADE,
  role       TEXT NOT NULL CHECK (role IN ('owner', 'manager', 'groom', 'professional')),
  token      TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  used_by    UUID REFERENCES public.profiles(id),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '72 hours'),
  used_at    TIMESTAMPTZ
);

-- Indexes
CREATE INDEX idx_stable_members_stable_id ON public.stable_members (stable_id);
CREATE INDEX idx_stable_members_user_id ON public.stable_members (user_id);
CREATE INDEX idx_invite_tokens_token ON public.invite_tokens (token);
CREATE INDEX idx_invite_tokens_stable_id ON public.invite_tokens (stable_id);

-- Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stable_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invite_tokens ENABLE ROW LEVEL SECURITY;

-- Profiles: users can read/update their own profile
CREATE POLICY "profiles_own" ON public.profiles
  FOR ALL USING (auth.uid() = id);

-- Stables: members can read; owner can update
CREATE POLICY "stables_member_read" ON public.stables
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.stable_members sm
      WHERE sm.stable_id = id
        AND sm.user_id = auth.uid()
        AND sm.removed_at IS NULL
    )
  );

CREATE POLICY "stables_owner_write" ON public.stables
  FOR ALL USING (owner_id = auth.uid());

-- stable_members: active members can read; no direct write (use API routes)
CREATE POLICY "stable_members_read" ON public.stable_members
  FOR SELECT USING (
    user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM public.stable_members sm
      WHERE sm.stable_id = stable_id
        AND sm.user_id = auth.uid()
        AND sm.removed_at IS NULL
    )
  );

-- invite_tokens: owner/manager can read tokens for their stable; no client write
CREATE POLICY "invite_tokens_read" ON public.invite_tokens
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.stable_members sm
      WHERE sm.stable_id = invite_tokens.stable_id
        AND sm.user_id = auth.uid()
        AND sm.role IN ('owner', 'manager')
        AND sm.removed_at IS NULL
    )
  );
