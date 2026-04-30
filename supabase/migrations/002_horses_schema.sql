-- Horses
CREATE TABLE public.horses (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stable_id      UUID NOT NULL REFERENCES public.stables(id) ON DELETE CASCADE,
  name           TEXT NOT NULL,
  breed          TEXT,
  birth_date     DATE,
  photo_url      TEXT,
  current_status TEXT NOT NULL DEFAULT 'stall'
                 CHECK (current_status IN ('stall', 'turnout', 'riding', 'treadmill')),
  color_tag      TEXT,
  notes          TEXT,
  has_alert      BOOLEAN NOT NULL DEFAULT FALSE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  archived_at    TIMESTAMPTZ
);

-- Horse status audit log (append-only via RLS)
CREATE TABLE public.horse_status_log (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  horse_id    UUID NOT NULL REFERENCES public.horses(id) ON DELETE CASCADE,
  from_status TEXT NOT NULL CHECK (from_status IN ('stall', 'turnout', 'riding', 'treadmill')),
  to_status   TEXT NOT NULL CHECK (to_status IN ('stall', 'turnout', 'riding', 'treadmill')),
  moved_by    UUID NOT NULL REFERENCES public.profiles(id),
  moved_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  note        TEXT
);

-- Indexes
CREATE INDEX idx_horses_stable_id ON public.horses (stable_id);
CREATE INDEX idx_horses_status ON public.horses (stable_id, current_status) WHERE archived_at IS NULL;
CREATE INDEX idx_horse_status_log_horse_id ON public.horse_status_log (horse_id, moved_at DESC);

-- RLS
ALTER TABLE public.horses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.horse_status_log ENABLE ROW LEVEL SECURITY;

-- Horses: active stable members can read; groom/manager/owner can write
CREATE POLICY "horses_member_read" ON public.horses
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.stable_members sm
      WHERE sm.stable_id = horses.stable_id
        AND sm.user_id = auth.uid()
        AND sm.removed_at IS NULL
    )
  );

CREATE POLICY "horses_write" ON public.horses
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.stable_members sm
      WHERE sm.stable_id = horses.stable_id
        AND sm.user_id = auth.uid()
        AND sm.role IN ('owner', 'manager', 'groom')
        AND sm.removed_at IS NULL
    )
  );

-- horse_status_log: members can read; no client write (INSERT via API only)
CREATE POLICY "status_log_read" ON public.horse_status_log
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.horses h
      JOIN public.stable_members sm ON sm.stable_id = h.stable_id
      WHERE h.id = horse_status_log.horse_id
        AND sm.user_id = auth.uid()
        AND sm.removed_at IS NULL
    )
  );
