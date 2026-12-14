-- Student Lesson Roadmap, AI Recommendation & Pre-Lesson Vocab tables

-- 1. Global Unified Lesson Catalog
CREATE TABLE public.lesson_catalog (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL UNIQUE,
  cefr_level TEXT NOT NULL CHECK (
    cefr_level IN ('A1', 'A1-A2', 'A2', 'A2-B1', 'B1', 'B1-B2', 'B2', 'B2-C1', 'C1')
  ),
  category TEXT NOT NULL CHECK (
    category IN ('grammar', 'vocab_anytime', 'vocab_seasonal', 'unavailable')
  ),
  grammar_focus TEXT,
  season_months INTEGER[],
  target_vocab JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(target_vocab) = 'array'),
  legacy_keys TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_lesson_catalog_level_category
  ON public.lesson_catalog (cefr_level, category);

CREATE INDEX idx_lesson_catalog_legacy_keys
  ON public.lesson_catalog USING GIN (legacy_keys);

CREATE TRIGGER lesson_catalog_updated_at
  BEFORE UPDATE ON public.lesson_catalog
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

ALTER TABLE public.lesson_catalog ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view lesson catalog"
  ON public.lesson_catalog FOR SELECT
  USING ((SELECT auth.uid()) IS NOT NULL);

CREATE POLICY "Tutors and superadmins can insert lesson catalog"
  ON public.lesson_catalog FOR INSERT
  WITH CHECK (
    public.is_superadmin()
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND p.role = 'tutor'
    )
  );

CREATE POLICY "Tutors and superadmins can update lesson catalog"
  ON public.lesson_catalog FOR UPDATE
  USING (
    public.is_superadmin()
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND p.role = 'tutor'
    )
  )
  WITH CHECK (
    public.is_superadmin()
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND p.role = 'tutor'
    )
  );

CREATE POLICY "Tutors and superadmins can delete lesson catalog"
  ON public.lesson_catalog FOR DELETE
  USING (
    public.is_superadmin()
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND p.role = 'tutor'
    )
  );

-- 2. Student Roadmap Profiles
CREATE TABLE public.student_roadmap_profiles (
  student_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  current_cefr_level TEXT NOT NULL DEFAULT 'B1' CHECK (
    current_cefr_level IN ('A1', 'A1-A2', 'A2', 'A2-B1', 'B1', 'B1-B2', 'B2', 'B2-C1', 'C1')
  ),
  interests TEXT[] NOT NULL DEFAULT '{}',
  recurring_weak_spots TEXT[] NOT NULL DEFAULT '{}',
  teacher_notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER student_roadmap_profiles_updated_at
  BEFORE UPDATE ON public.student_roadmap_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

ALTER TABLE public.student_roadmap_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students can view own roadmap profile"
  ON public.student_roadmap_profiles FOR SELECT
  USING (student_id = (SELECT auth.uid()));

CREATE POLICY "Tutors and superadmins can view connected student roadmap profiles"
  ON public.student_roadmap_profiles FOR SELECT
  USING (
    public.is_superadmin()
    OR EXISTS (
      SELECT 1 FROM public.tutor_students ts
      WHERE ts.tutor_id = (SELECT auth.uid())
        AND ts.student_id = student_roadmap_profiles.student_id
        AND ts.status = 'active'
    )
  );

CREATE POLICY "Tutors and superadmins can insert connected student roadmap profiles"
  ON public.student_roadmap_profiles FOR INSERT
  WITH CHECK (
    public.is_superadmin()
    OR EXISTS (
      SELECT 1 FROM public.tutor_students ts
      WHERE ts.tutor_id = (SELECT auth.uid())
        AND ts.student_id = student_roadmap_profiles.student_id
        AND ts.status = 'active'
    )
  );

CREATE POLICY "Tutors and superadmins can update connected student roadmap profiles"
  ON public.student_roadmap_profiles FOR UPDATE
  USING (
    public.is_superadmin()
    OR EXISTS (
      SELECT 1 FROM public.tutor_students ts
      WHERE ts.tutor_id = (SELECT auth.uid())
        AND ts.student_id = student_roadmap_profiles.student_id
        AND ts.status = 'active'
    )
  )
  WITH CHECK (
    public.is_superadmin()
    OR EXISTS (
      SELECT 1 FROM public.tutor_students ts
      WHERE ts.tutor_id = (SELECT auth.uid())
        AND ts.student_id = student_roadmap_profiles.student_id
        AND ts.status = 'active'
    )
  );

CREATE POLICY "Tutors and superadmins can delete connected student roadmap profiles"
  ON public.student_roadmap_profiles FOR DELETE
  USING (
    public.is_superadmin()
    OR EXISTS (
      SELECT 1 FROM public.tutor_students ts
      WHERE ts.tutor_id = (SELECT auth.uid())
        AND ts.student_id = student_roadmap_profiles.student_id
        AND ts.status = 'active'
    )
  );

-- 3. Student Lesson Logs
CREATE TABLE public.student_lesson_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lesson_id UUID REFERENCES public.lesson_catalog(id) ON DELETE SET NULL,
  custom_title TEXT,
  status TEXT NOT NULL CHECK (status IN ('planned', 'completed', 'skipped')),
  completed_at TIMESTAMPTZ,
  summary_bullets JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(summary_bullets) = 'array'),
  key_corrections JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(key_corrections) = 'array'),
  loose_ends TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT student_lesson_logs_title_or_lesson_check CHECK (
    lesson_id IS NOT NULL OR (custom_title IS NOT NULL AND BTRIM(custom_title) <> '')
  )
);

CREATE INDEX idx_student_lesson_logs_student_status
  ON public.student_lesson_logs (student_id, status, completed_at DESC);

CREATE INDEX idx_student_lesson_logs_lesson_id
  ON public.student_lesson_logs (lesson_id);

CREATE UNIQUE INDEX idx_student_lesson_logs_unique_completed
  ON public.student_lesson_logs (student_id, lesson_id)
  WHERE lesson_id IS NOT NULL AND status = 'completed';

CREATE TRIGGER student_lesson_logs_updated_at
  BEFORE UPDATE ON public.student_lesson_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

ALTER TABLE public.student_lesson_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students can view own lesson logs"
  ON public.student_lesson_logs FOR SELECT
  USING (student_id = (SELECT auth.uid()));

CREATE POLICY "Tutors and superadmins can view connected student lesson logs"
  ON public.student_lesson_logs FOR SELECT
  USING (
    public.is_superadmin()
    OR EXISTS (
      SELECT 1 FROM public.tutor_students ts
      WHERE ts.tutor_id = (SELECT auth.uid())
        AND ts.student_id = student_lesson_logs.student_id
        AND ts.status = 'active'
    )
  );

CREATE POLICY "Tutors and superadmins can insert connected student lesson logs"
  ON public.student_lesson_logs FOR INSERT
  WITH CHECK (
    public.is_superadmin()
    OR EXISTS (
      SELECT 1 FROM public.tutor_students ts
      WHERE ts.tutor_id = (SELECT auth.uid())
        AND ts.student_id = student_lesson_logs.student_id
        AND ts.status = 'active'
    )
  );

CREATE POLICY "Tutors and superadmins can update connected student lesson logs"
  ON public.student_lesson_logs FOR UPDATE
  USING (
    public.is_superadmin()
    OR EXISTS (
      SELECT 1 FROM public.tutor_students ts
      WHERE ts.tutor_id = (SELECT auth.uid())
        AND ts.student_id = student_lesson_logs.student_id
        AND ts.status = 'active'
    )
  )
  WITH CHECK (
    public.is_superadmin()
    OR EXISTS (
      SELECT 1 FROM public.tutor_students ts
      WHERE ts.tutor_id = (SELECT auth.uid())
        AND ts.student_id = student_lesson_logs.student_id
        AND ts.status = 'active'
    )
  );

CREATE POLICY "Tutors and superadmins can delete connected student lesson logs"
  ON public.student_lesson_logs FOR DELETE
  USING (
    public.is_superadmin()
    OR EXISTS (
      SELECT 1 FROM public.tutor_students ts
      WHERE ts.tutor_id = (SELECT auth.uid())
        AND ts.student_id = student_lesson_logs.student_id
        AND ts.status = 'active'
    )
  );

-- 4. Lesson Recommendation Batches
CREATE TABLE public.lesson_recommendation_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  source_lesson_log_id UUID REFERENCES public.student_lesson_logs(id) ON DELETE SET NULL,
  options JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(options) = 'array'),
  student_selected_lesson_id UUID REFERENCES public.lesson_catalog(id) ON DELETE SET NULL,
  tutor_confirmed_lesson_id UUID REFERENCES public.lesson_catalog(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending_vote' CHECK (
    status IN ('pending_vote', 'student_voted', 'confirmed', 'dismissed')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_lesson_rec_batches_student_status
  ON public.lesson_recommendation_batches (student_id, status, created_at DESC);

CREATE INDEX idx_lesson_rec_batches_source_log_id
  ON public.lesson_recommendation_batches (source_lesson_log_id);

CREATE INDEX idx_lesson_rec_batches_student_selected_id
  ON public.lesson_recommendation_batches (student_selected_lesson_id);

CREATE INDEX idx_lesson_rec_batches_tutor_confirmed_id
  ON public.lesson_recommendation_batches (tutor_confirmed_lesson_id);

CREATE OR REPLACE FUNCTION public.enforce_student_recommendation_vote()
RETURNS TRIGGER AS $$
DECLARE
  v_uid UUID := (SELECT auth.uid());
  v_is_tutor_or_admin BOOLEAN;
BEGIN
  IF v_uid IS NULL THEN
    RETURN NEW;
  END IF;

  v_is_tutor_or_admin := public.is_superadmin() OR EXISTS (
    SELECT 1 FROM public.tutor_students ts
    WHERE ts.tutor_id = v_uid
      AND ts.student_id = OLD.student_id
      AND ts.status = 'active'
  );

  IF v_is_tutor_or_admin THEN
    RETURN NEW;
  END IF;

  IF NEW.student_id IS DISTINCT FROM OLD.student_id
     OR NEW.source_lesson_log_id IS DISTINCT FROM OLD.source_lesson_log_id
     OR NEW.options IS DISTINCT FROM OLD.options
     OR NEW.tutor_confirmed_lesson_id IS DISTINCT FROM OLD.tutor_confirmed_lesson_id
     OR OLD.status NOT IN ('pending_vote', 'student_voted')
     OR NEW.status <> 'student_voted'
     OR NEW.student_selected_lesson_id IS NULL THEN
    RAISE EXCEPTION 'Students may only submit or update their own lesson vote before confirmation';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER lesson_recommendation_batches_updated_at
  BEFORE UPDATE ON public.lesson_recommendation_batches
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER lesson_recommendation_batches_enforce_student_vote
  BEFORE UPDATE ON public.lesson_recommendation_batches
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_student_recommendation_vote();

ALTER TABLE public.lesson_recommendation_batches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students can view own recommendation batches"
  ON public.lesson_recommendation_batches FOR SELECT
  USING (student_id = (SELECT auth.uid()));

CREATE POLICY "Tutors and superadmins can view connected recommendation batches"
  ON public.lesson_recommendation_batches FOR SELECT
  USING (
    public.is_superadmin()
    OR EXISTS (
      SELECT 1 FROM public.tutor_students ts
      WHERE ts.tutor_id = (SELECT auth.uid())
        AND ts.student_id = lesson_recommendation_batches.student_id
        AND ts.status = 'active'
    )
  );

CREATE POLICY "Tutors and superadmins can insert connected recommendation batches"
  ON public.lesson_recommendation_batches FOR INSERT
  WITH CHECK (
    public.is_superadmin()
    OR EXISTS (
      SELECT 1 FROM public.tutor_students ts
      WHERE ts.tutor_id = (SELECT auth.uid())
        AND ts.student_id = lesson_recommendation_batches.student_id
        AND ts.status = 'active'
    )
  );

CREATE POLICY "Tutors and superadmins can update connected recommendation batches"
  ON public.lesson_recommendation_batches FOR UPDATE
  USING (
    public.is_superadmin()
    OR EXISTS (
      SELECT 1 FROM public.tutor_students ts
      WHERE ts.tutor_id = (SELECT auth.uid())
        AND ts.student_id = lesson_recommendation_batches.student_id
        AND ts.status = 'active'
    )
  )
  WITH CHECK (
    public.is_superadmin()
    OR EXISTS (
      SELECT 1 FROM public.tutor_students ts
      WHERE ts.tutor_id = (SELECT auth.uid())
        AND ts.student_id = lesson_recommendation_batches.student_id
        AND ts.status = 'active'
    )
  );

CREATE POLICY "Students can vote on own pending recommendation batches"
  ON public.lesson_recommendation_batches FOR UPDATE
  USING (
    student_id = (SELECT auth.uid())
    AND status IN ('pending_vote', 'student_voted')
  )
  WITH CHECK (
    student_id = (SELECT auth.uid())
    AND status = 'student_voted'
    AND student_selected_lesson_id IS NOT NULL
    AND tutor_confirmed_lesson_id IS NULL
  );

CREATE POLICY "Tutors and superadmins can delete connected recommendation batches"
  ON public.lesson_recommendation_batches FOR DELETE
  USING (
    public.is_superadmin()
    OR EXISTS (
      SELECT 1 FROM public.tutor_students ts
      WHERE ts.tutor_id = (SELECT auth.uid())
        AND ts.student_id = lesson_recommendation_batches.student_id
        AND ts.status = 'active'
    )
  );

-- 5. Student Vocab Practice Progress
CREATE TABLE public.student_vocab_practice_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES public.lesson_catalog(id) ON DELETE CASCADE,
  mastered_words TEXT[] NOT NULL DEFAULT '{}',
  last_practiced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, lesson_id)
);

CREATE INDEX idx_student_vocab_practice_lesson_id
  ON public.student_vocab_practice_progress (lesson_id);

CREATE TRIGGER student_vocab_practice_progress_updated_at
  BEFORE UPDATE ON public.student_vocab_practice_progress
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

ALTER TABLE public.student_vocab_practice_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students can manage own vocab practice progress"
  ON public.student_vocab_practice_progress FOR ALL
  USING (student_id = (SELECT auth.uid()))
  WITH CHECK (student_id = (SELECT auth.uid()));

CREATE POLICY "Tutors and superadmins can manage connected student vocab practice progress"
  ON public.student_vocab_practice_progress FOR ALL
  USING (
    public.is_superadmin()
    OR EXISTS (
      SELECT 1 FROM public.tutor_students ts
      WHERE ts.tutor_id = (SELECT auth.uid())
        AND ts.student_id = student_vocab_practice_progress.student_id
        AND ts.status = 'active'
    )
  )
  WITH CHECK (
    public.is_superadmin()
    OR EXISTS (
      SELECT 1 FROM public.tutor_students ts
      WHERE ts.tutor_id = (SELECT auth.uid())
        AND ts.student_id = student_vocab_practice_progress.student_id
        AND ts.status = 'active'
    )
  );
