-- ============================================================================
-- VISION WORKOUT MVP — INITIAL SCHEMA, RLS, TRIGGERS & SEED DATA
-- ============================================================================

-- 1. ENUMS
CREATE TYPE public.app_role AS ENUM (
  'free_user',
  'pro_user',
  'clinician',
  'support_agent',
  'super_admin'
);

CREATE TYPE public.entitlement_source AS ENUM (
  'revenuecat_ios',
  'revenuecat_android',
  'stripe_web',
  'admin_comp'
);

CREATE TYPE public.plan_tier AS ENUM (
  'free',
  'pro_quarterly',
  'pro_yearly',
  'pro_lifetime'
);

CREATE TYPE public.entitlement_status AS ENUM (
  'active',
  'trialing',
  'grace_period',
  'expired',
  'revoked'
);

CREATE TYPE public.game_mode AS ENUM (
  'teleportation',
  'peripheral',
  'zigzag',
  'tile',
  'depth_3d',
  'flash_memory',
  'mot_skills',
  'squeeze_blink',
  'focus_20_20_20'
);

-- ============================================================================
-- 2. TABLES
-- ============================================================================

-- 2A. User Profiles (Synced from Supabase Phone OTP Auth)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  phone_number TEXT UNIQUE,
  display_name TEXT,
  role public.app_role NOT NULL DEFAULT 'free_user',
  is_banned BOOLEAN NOT NULL DEFAULT FALSE,
  wellness_disclaimer_accepted_at TIMESTAMPTZ,
  daily_goal_minutes INTEGER NOT NULL DEFAULT 3 CHECK (daily_goal_minutes BETWEEN 1 AND 60),
  preferred_speed_preset TEXT NOT NULL DEFAULT 'standard',
  current_streak_days INTEGER NOT NULL DEFAULT 0,
  longest_streak_days INTEGER NOT NULL DEFAULT 0,
  last_training_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2B. Unified Pro Entitlements (RevenueCat IAP + Stripe Web + Admin Overrides)
CREATE TABLE public.user_entitlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  source public.entitlement_source NOT NULL,
  plan_tier public.plan_tier NOT NULL DEFAULT 'free',
  status public.entitlement_status NOT NULL DEFAULT 'active',
  external_customer_id TEXT,
  external_subscription_id TEXT UNIQUE, -- Idempotency key for webhooks
  is_trial BOOLEAN NOT NULL DEFAULT FALSE,
  expires_at TIMESTAMPTZ,               -- NULL for lifetime or open admin comps
  granted_by_admin_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_entitlements_user_status ON public.user_entitlements (user_id, status);

-- 2C. Training Sessions (Strictly numeric telemetry; ZERO camera frames stored)
CREATE TABLE public.training_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  mode public.game_mode NOT NULL,
  duration_seconds INTEGER NOT NULL CHECK (duration_seconds > 0 AND duration_seconds <= 3600),
  speed_setting NUMERIC(4,2) DEFAULT 1.00,
  score INTEGER DEFAULT 0,
  accuracy_pct NUMERIC(5,2) CHECK (accuracy_pct BETWEEN 0 AND 100),
  avg_reaction_ms INTEGER CHECK (avg_reaction_ms >= 0),
  dichoptic_mode_used BOOLEAN NOT NULL DEFAULT FALSE,
  max_prism_diopter NUMERIC(4,1),
  arkit_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  avg_viewing_distance_cm NUMERIC(5,2),
  blink_count_total INTEGER CHECK (blink_count_total >= 0),
  blink_completeness_pct NUMERIC(5,2) CHECK (blink_completeness_pct BETWEEN 0 AND 100),
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sessions_user_completed ON public.training_sessions (user_id, completed_at DESC);

-- 2D. Daily Comfort & Fatigue Logs (For trends & exportable wellness PDF)
CREATE TABLE public.daily_comfort_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  eye_strain_score INTEGER NOT NULL CHECK (eye_strain_score BETWEEN 1 AND 10),
  dryness_score INTEGER NOT NULL CHECK (dryness_score BETWEEN 1 AND 10),
  screen_hours_estimate NUMERIC(4,1) CHECK (screen_hours_estimate BETWEEN 0 AND 24),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, log_date)
);

-- 2E. "Details of Vision" CMS Articles (Managed from Host Admin Portal)
CREATE TABLE public.vision_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('anatomy', 'ergonomics', 'blink_science', 'training_guide', 'research')),
  summary TEXT NOT NULL,
  body_markdown TEXT NOT NULL,
  citations JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_pro_only BOOLEAN NOT NULL DEFAULT FALSE,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2F. In-App Support & Feedback Inbox
CREATE TABLE public.support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  category TEXT NOT NULL CHECK (category IN ('bug', 'billing', 'feature', 'account', 'other')),
  message TEXT NOT NULL,
  app_version TEXT,
  device_model TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2G. Immutable Admin Audit Logs
CREATE TABLE public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  target_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_created ON public.admin_audit_logs (created_at DESC);

-- ============================================================================
-- 3. SECURITY HELPER FUNCTIONS (Prevent RLS Recursion)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'super_admin' AND is_banned = FALSE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role IN ('super_admin', 'support_agent') AND is_banned = FALSE
  );
$$;

CREATE OR REPLACE FUNCTION public.has_active_pro(check_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_entitlements
    WHERE user_id = check_user_id
      AND plan_tier <> 'free'
      AND status IN ('active', 'trialing', 'grace_period')
      AND (expires_at IS NULL OR expires_at > NOW())
  )
  OR EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = check_user_id AND role IN ('super_admin', 'pro_user')
  );
$$;

-- ============================================================================
-- 4. AUTOMATED TRIGGERS
-- ============================================================================

-- 4A. Generic updated_at refresher
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_entitlements_updated BEFORE UPDATE ON public.user_entitlements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_articles_updated BEFORE UPDATE ON public.vision_articles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_tickets_updated BEFORE UPDATE ON public.support_tickets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4B. Auto-create Profile when a user registers via Phone OTP
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, phone_number)
  VALUES (NEW.id, NEW.phone)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4C. Block non-admins from escalating their own role or unbanning themselves
CREATE OR REPLACE FUNCTION public.protect_profile_sensitive_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_super_admin() AND current_setting('request.jwt.claim.role', true) <> 'service_role' THEN
    IF NEW.role IS DISTINCT FROM OLD.role
       OR NEW.is_banned IS DISTINCT FROM OLD.is_banned
       OR NEW.current_streak_days IS DISTINCT FROM OLD.current_streak_days
       OR NEW.longest_streak_days IS DISTINCT FROM OLD.longest_streak_days THEN
      RAISE EXCEPTION 'Unauthorized modification of protected profile fields.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_profile_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_sensitive_columns();

-- 4D. Automatically maintain user streaks when a session is logged
CREATE OR REPLACE FUNCTION public.update_user_streak()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_session_date DATE := (NEW.completed_at AT TIME ZONE 'UTC')::DATE;
  v_last_date DATE;
  v_current INT;
  v_longest INT;
BEGIN
  SELECT last_training_date, current_streak_days, longest_streak_days
    INTO v_last_date, v_current, v_longest
  FROM public.profiles
  WHERE id = NEW.user_id;

  IF v_last_date IS NULL OR v_session_date > v_last_date THEN
    IF v_last_date = v_session_date - INTERVAL '1 day' THEN
      v_current := v_current + 1;
    ELSE
      v_current := 1;
    END IF;

    v_longest := GREATEST(v_longest, v_current);

    UPDATE public.profiles
    SET current_streak_days = v_current,
        longest_streak_days = v_longest,
        last_training_date = v_session_date
    WHERE id = NEW.user_id;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_session_streak
  AFTER INSERT ON public.training_sessions
  FOR EACH ROW EXECUTE FUNCTION public.update_user_streak();

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_comfort_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vision_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "Users view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_staff());

CREATE POLICY "Users update own safe fields" ON public.profiles
  FOR UPDATE USING (auth.uid() = id AND is_banned = FALSE);

CREATE POLICY "Super admins manage all profiles" ON public.profiles
  FOR ALL USING (public.is_super_admin());

-- Entitlements (Users can ONLY read; webhooks/service_role and super_admins write)
CREATE POLICY "Users view own entitlements" ON public.user_entitlements
  FOR SELECT USING (auth.uid() = user_id OR public.is_staff());

CREATE POLICY "Super admins manage entitlements" ON public.user_entitlements
  FOR ALL USING (public.is_super_admin());

-- Training Sessions
CREATE POLICY "Users manage own training sessions" ON public.training_sessions
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Staff view all training sessions" ON public.training_sessions
  FOR SELECT USING (public.is_staff());

-- Daily Comfort Logs
CREATE POLICY "Users manage own comfort logs" ON public.daily_comfort_logs
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Staff view all comfort logs" ON public.daily_comfort_logs
  FOR SELECT USING (public.is_staff());

-- Vision CMS Articles (Pro-only gating enforced directly in PostgreSQL)
CREATE POLICY "Published articles readable by entitlement" ON public.vision_articles
  FOR SELECT USING (
    is_published = TRUE
    AND (is_pro_only = FALSE OR public.has_active_pro(auth.uid()))
  );

CREATE POLICY "Super admins manage articles" ON public.vision_articles
  FOR ALL USING (public.is_super_admin());

-- Support Tickets
CREATE POLICY "Users create and view own tickets" ON public.support_tickets
  FOR SELECT USING (auth.uid() = user_id OR public.is_staff());

CREATE POLICY "Users submit tickets" ON public.support_tickets
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Staff update tickets" ON public.support_tickets
  FOR UPDATE USING (public.is_staff());

-- Admin Audit Logs (Append-only for admins; no UPDATE or DELETE allowed)
CREATE POLICY "Super admins view audit logs" ON public.admin_audit_logs
  FOR SELECT USING (public.is_super_admin());

CREATE POLICY "Super admins insert audit logs" ON public.admin_audit_logs
  FOR INSERT WITH CHECK (public.is_super_admin() AND admin_id = auth.uid());

-- ============================================================================
-- 6. STARTER SEED CONTENT (Wellness-Compliant Details of Vision)
-- ============================================================================

INSERT INTO public.vision_articles (slug, title, category, summary, body_markdown, is_pro_only, is_published, sort_order)
VALUES
  (
    'how-20-20-20-relaxes-focus',
    'How the 20-20-20 Rule Relaxes Your Focusing Muscle',
    'ergonomics',
    'Why shifting gaze 20 feet away resets ciliary muscle lock during heavy screen days.',
    'Holding near focus for hours keeps the internal ciliary muscle continuously contracted. Looking at an object at least 20 feet away for 20 seconds allows that muscle to fully relax before visual fatigue builds up.',
    FALSE, TRUE, 1
  ),
  (
    'complete-vs-partial-blinking',
    'Complete vs. Partial Blinking: Protecting Your Tear Film',
    'blink_science',
    'Screen concentration cuts blink rates in half and triggers incomplete blinks.',
    'When your upper eyelid stops short of touching your lower lid, the meibomian glands fail to release protective tear oils. Performing slow, gentle squeeze-blinks restores full tear coverage across the cornea.',
    FALSE, TRUE, 2
  ),
  (
    'understanding-binocular-eye-teaming',
    'Binocular Eye Teaming & Dynamic Visual Tracking',
    'research',
    'How smooth pursuit, saccades, and convergence work together during reading and sports.',
    'Clear, comfortable vision requires both eyes to aim at the exact same point in space while smoothly adjusting focus. Structured visual tracking drills train coordination, reaction speed, and endurance.',
    TRUE, TRUE, 3
  );
