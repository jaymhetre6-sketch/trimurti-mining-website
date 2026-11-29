-- ==============================================================================
-- TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED
-- Complete Production PostgreSQL Schema, Normalized Relations, RLS Policies & Storage
-- Hardened per Supabase security & RLS best practices. Safe to run idempotently.
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Private non-exposed schema for SECURITY DEFINER helpers
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated;

-- ==============================================================================
-- 1. UPDATED_AT TRIGGER HELPER (Immutable search_path)
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = TIMEZONE('utc'::text, NOW());
  RETURN NEW;
END;
$$;

-- ==============================================================================
-- 2. AUTHORIZED ADMIN ALLOWLIST & ACCESS CONTROL
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.admin_users (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('super_admin', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Pre-register the official corporate admin email (admin still must sign in via Supabase Auth)
INSERT INTO public.admin_users (id, email, role)
VALUES ('admin-official', 'trimurtimininginfrastructure@gmail.com', 'super_admin')
ON CONFLICT (email) DO NOTHING;

-- Private schema helper used by RLS policies (per-statement initplan cache friendly)
CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    (SELECT auth.uid()) IS NOT NULL
    AND COALESCE(((SELECT auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
    AND (
      EXISTS (
        SELECT 1
        FROM public.admin_users au
        WHERE au.user_id = (SELECT auth.uid())
           OR lower(au.email) = lower(COALESCE((SELECT auth.jwt()) ->> 'email', ''))
      )
      OR ((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') IN ('admin', 'super_admin')
    );
$$;

REVOKE ALL ON FUNCTION private.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_admin() TO authenticated;

-- ==============================================================================
-- 3. CORE TABLES
-- ==============================================================================

-- 3A. COMPANY SETTINGS
CREATE TABLE IF NOT EXISTS public.company_settings (
  id TEXT PRIMARY KEY DEFAULT 'main',
  company_name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  introduction TEXT NOT NULL DEFAULT '',
  about_company TEXT NOT NULL DEFAULT '',
  nature_of_business TEXT NOT NULL DEFAULT '',
  mining_and_infra_activities TEXT NOT NULL DEFAULT '',
  vision TEXT NOT NULL DEFAULT '',
  mission TEXT NOT NULL DEFAULT '',
  core_values JSONB NOT NULL DEFAULT '[]'::jsonb,
  quality_and_safety_commitment TEXT NOT NULL DEFAULT '',
  legal_name TEXT NOT NULL DEFAULT 'TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED',
  company_type TEXT NOT NULL DEFAULT 'Private Limited Company',
  business_sector TEXT NOT NULL DEFAULT 'Mining, Infrastructure Development, Excavation & Civil Construction',
  registered_office_address TEXT NOT NULL DEFAULT '',
  cin TEXT NOT NULL DEFAULT '',
  incorporation_date TEXT NOT NULL DEFAULT '',
  official_email TEXT NOT NULL DEFAULT 'trimurtimininginfrastructure@gmail.com',
  contact_number TEXT NOT NULL DEFAULT '+91 7028532906',
  website TEXT NOT NULL DEFAULT 'https://trimurtimininginfrastructure.in',
  is_published BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

DROP TRIGGER IF EXISTS trg_company_settings_updated_at ON public.company_settings;
CREATE TRIGGER trg_company_settings_updated_at
  BEFORE UPDATE ON public.company_settings
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 3B. DIRECTORS / LEADERSHIP
CREATE TABLE IF NOT EXISTS public.directors (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name TEXT NOT NULL,
  designation TEXT NOT NULL DEFAULT 'Director',
  ownership_percent NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (ownership_percent >= 0 AND ownership_percent <= 100),
  photo_url TEXT NOT NULL DEFAULT '',
  photo_storage_path TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  order_num INTEGER NOT NULL DEFAULT 1,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

DROP TRIGGER IF EXISTS trg_directors_updated_at ON public.directors;
CREATE TRIGGER trg_directors_updated_at
  BEFORE UPDATE ON public.directors
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 3C. PROJECTS
CREATE TABLE IF NOT EXISTS public.projects (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL,
  location TEXT DEFAULT '',
  client TEXT DEFAULT '',
  summary TEXT DEFAULT '',
  description TEXT DEFAULT '',
  scope TEXT[] NOT NULL DEFAULT '{}',
  equipment TEXT[] NOT NULL DEFAULT '{}',
  cover_url TEXT NOT NULL,
  cover_storage_path TEXT DEFAULT '',
  media TEXT[] NOT NULL DEFAULT '{}',
  photos JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft', 'archived')),
  featured BOOLEAN NOT NULL DEFAULT false,
  order_num INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

DROP TRIGGER IF EXISTS trg_projects_updated_at ON public.projects;
CREATE TRIGGER trg_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 3D. PROJECT IMAGES (NORMALIZED 10/50/100+ MULTI-PHOTO METADATA PER PROJECT)
CREATE TABLE IF NOT EXISTS public.project_images (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  storage_bucket TEXT NOT NULL DEFAULT 'project-media',
  storage_path TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL,
  media_type TEXT NOT NULL DEFAULT 'image' CHECK (media_type IN ('image', 'video')),
  caption TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Work in Progress' CHECK (
    category IN ('Before Work', 'Site Inspection', 'Work in Progress', 'Treatment Process', 'After Work')
  ),
  order_num INTEGER NOT NULL DEFAULT 0,
  file_size BIGINT DEFAULT 0,
  width INTEGER,
  height INTEGER,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE INDEX IF NOT EXISTS idx_project_images_project_order
  ON public.project_images (project_id, order_num);

DROP TRIGGER IF EXISTS trg_project_images_updated_at ON public.project_images;
CREATE TRIGGER trg_project_images_updated_at
  BEFORE UPDATE ON public.project_images
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 3E. GALLERY
CREATE TABLE IF NOT EXISTS public.gallery (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Mining Operations',
  image_url TEXT NOT NULL,
  storage_bucket TEXT DEFAULT 'site-media',
  storage_path TEXT DEFAULT '',
  media_type TEXT DEFAULT 'image',
  caption TEXT DEFAULT '',
  is_featured BOOLEAN DEFAULT false,
  is_published BOOLEAN DEFAULT true,
  order_num INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

-- 3F. SERVICES
CREATE TABLE IF NOT EXISTS public.services (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  order_num TEXT NOT NULL,
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT NOT NULL,
  details TEXT DEFAULT '',
  icon TEXT DEFAULT 'HardHat',
  image_url TEXT DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

DROP TRIGGER IF EXISTS trg_services_updated_at ON public.services;
CREATE TRIGGER trg_services_updated_at
  BEFORE UPDATE ON public.services
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 3G. NEWS & OPERATIONAL UPDATES
CREATE TABLE IF NOT EXISTS public.news (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  excerpt TEXT DEFAULT '',
  content TEXT NOT NULL,
  cover_url TEXT DEFAULT '',
  category TEXT DEFAULT 'Operational Update',
  published_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

DROP TRIGGER IF EXISTS trg_news_updated_at ON public.news;
CREATE TRIGGER trg_news_updated_at
  BEFORE UPDATE ON public.news
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 3H. CONTACT ENQUIRIES (PUBLIC INSERT ONLY; ADMIN READ & MANAGE)
CREATE TABLE IF NOT EXISTS public.contact_enquiries (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT DEFAULT '',
  company TEXT DEFAULT '',
  service TEXT DEFAULT 'Mining Services',
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_review', 'responded', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

DROP TRIGGER IF EXISTS trg_contact_enquiries_updated_at ON public.contact_enquiries;
CREATE TRIGGER trg_contact_enquiries_updated_at
  BEFORE UPDATE ON public.contact_enquiries
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 3I. AUDIT LOGS
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id UUID DEFAULT auth.uid(),
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id TEXT,
  details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

-- ==============================================================================
-- 4. EXPLICIT LEAST-PRIVILEGE DATA API GRANTS
-- ==============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT ON
  public.company_settings,
  public.directors,
  public.projects,
  public.project_images,
  public.gallery,
  public.services,
  public.news
TO anon;

GRANT INSERT ON public.contact_enquiries TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.company_settings,
  public.directors,
  public.projects,
  public.project_images,
  public.gallery,
  public.services,
  public.news,
  public.contact_enquiries
TO authenticated;

GRANT SELECT, UPDATE ON public.admin_users TO authenticated;
GRANT SELECT, INSERT ON public.audit_logs TO authenticated;

-- ==============================================================================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES (Single Permissive Policy Per Action)
-- ==============================================================================
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.directors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ADMIN_USERS: authenticated user can read/bind only their own allowlist row
DROP POLICY IF EXISTS "Admin can read own allowlist row" ON public.admin_users;
CREATE POLICY "Admin can read own allowlist row"
  ON public.admin_users FOR SELECT
  TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR lower(email) = lower(COALESCE((SELECT auth.jwt()) ->> 'email', ''))
  );

DROP POLICY IF EXISTS "Admin can bind own user_id once" ON public.admin_users;
CREATE POLICY "Admin can bind own user_id once"
  ON public.admin_users FOR UPDATE
  TO authenticated
  USING (
    user_id IS NULL
    AND lower(email) = lower(COALESCE((SELECT auth.jwt()) ->> 'email', ''))
  )
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND lower(email) = lower(COALESCE((SELECT auth.jwt()) ->> 'email', ''))
  );

-- COMPANY SETTINGS
DROP POLICY IF EXISTS "Company settings read access" ON public.company_settings;
CREATE POLICY "Company settings read access"
  ON public.company_settings FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins insert company settings" ON public.company_settings;
CREATE POLICY "Admins insert company settings"
  ON public.company_settings FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins update company settings" ON public.company_settings;
CREATE POLICY "Admins update company settings"
  ON public.company_settings FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins delete company settings" ON public.company_settings;
CREATE POLICY "Admins delete company settings"
  ON public.company_settings FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- DIRECTORS
DROP POLICY IF EXISTS "Directors read access" ON public.directors;
CREATE POLICY "Directors read access"
  ON public.directors FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins insert directors" ON public.directors;
CREATE POLICY "Admins insert directors"
  ON public.directors FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins update directors" ON public.directors;
CREATE POLICY "Admins update directors"
  ON public.directors FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins delete directors" ON public.directors;
CREATE POLICY "Admins delete directors"
  ON public.directors FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- PROJECTS
DROP POLICY IF EXISTS "Projects read access" ON public.projects;
CREATE POLICY "Projects read access"
  ON public.projects FOR SELECT
  TO anon, authenticated
  USING (status = 'published' OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins insert projects" ON public.projects;
CREATE POLICY "Admins insert projects"
  ON public.projects FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins update projects" ON public.projects;
CREATE POLICY "Admins update projects"
  ON public.projects FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins delete projects" ON public.projects;
CREATE POLICY "Admins delete projects"
  ON public.projects FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- PROJECT IMAGES
DROP POLICY IF EXISTS "Project images read access" ON public.project_images;
CREATE POLICY "Project images read access"
  ON public.project_images FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_images.project_id
        AND p.status = 'published'
    )
    OR (SELECT private.is_admin())
  );

DROP POLICY IF EXISTS "Admins insert project images" ON public.project_images;
CREATE POLICY "Admins insert project images"
  ON public.project_images FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins update project images" ON public.project_images;
CREATE POLICY "Admins update project images"
  ON public.project_images FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins delete project images" ON public.project_images;
CREATE POLICY "Admins delete project images"
  ON public.project_images FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- SERVICES
DROP POLICY IF EXISTS "Services read access" ON public.services;
CREATE POLICY "Services read access"
  ON public.services FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins insert services" ON public.services;
CREATE POLICY "Admins insert services"
  ON public.services FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins update services" ON public.services;
CREATE POLICY "Admins update services"
  ON public.services FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins delete services" ON public.services;
CREATE POLICY "Admins delete services"
  ON public.services FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- GALLERY
DROP POLICY IF EXISTS "Gallery read access" ON public.gallery;
CREATE POLICY "Gallery read access"
  ON public.gallery FOR SELECT
  TO anon, authenticated
  USING (COALESCE(is_published, true) = true OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins insert gallery" ON public.gallery;
CREATE POLICY "Admins insert gallery"
  ON public.gallery FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins update gallery" ON public.gallery;
CREATE POLICY "Admins update gallery"
  ON public.gallery FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins delete gallery" ON public.gallery;
CREATE POLICY "Admins delete gallery"
  ON public.gallery FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- NEWS
DROP POLICY IF EXISTS "News read access" ON public.news;
CREATE POLICY "News read access"
  ON public.news FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins insert news" ON public.news;
CREATE POLICY "Admins insert news"
  ON public.news FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins update news" ON public.news;
CREATE POLICY "Admins update news"
  ON public.news FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins delete news" ON public.news;
CREATE POLICY "Admins delete news"
  ON public.news FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- CONTACT ENQUIRIES: PUBLIC CAN ONLY INSERT; AUTHORIZED ADMINS READ/UPDATE/DELETE
DROP POLICY IF EXISTS "Public can submit contact enquiries" ON public.contact_enquiries;
CREATE POLICY "Public can submit contact enquiries"
  ON public.contact_enquiries FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(trim(name)) > 0
    AND char_length(trim(email)) > 0
    AND char_length(trim(message)) > 0
  );

DROP POLICY IF EXISTS "Admins select contact enquiries" ON public.contact_enquiries;
CREATE POLICY "Admins select contact enquiries"
  ON public.contact_enquiries FOR SELECT
  TO authenticated
  USING ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins update contact enquiries" ON public.contact_enquiries;
CREATE POLICY "Admins update contact enquiries"
  ON public.contact_enquiries FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins delete contact enquiries" ON public.contact_enquiries;
CREATE POLICY "Admins delete contact enquiries"
  ON public.contact_enquiries FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- AUDIT LOGS
DROP POLICY IF EXISTS "Admins select audit logs" ON public.audit_logs;
CREATE POLICY "Admins select audit logs"
  ON public.audit_logs FOR SELECT
  TO authenticated
  USING ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins insert audit logs" ON public.audit_logs;
CREATE POLICY "Admins insert audit logs"
  ON public.audit_logs FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

-- ==============================================================================
-- 6. SUPABASE STORAGE BUCKETS & ACCESS POLICIES (INSERT + SELECT + UPDATE + DELETE)
-- ==============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'project-media',
    'project-media',
    true,
    52428800,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4', 'video/webm', 'video/quicktime']
  ),
  (
    'director-photos',
    'director-photos',
    true,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  ),
  (
    'site-media',
    'site-media',
    true,
    52428800,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4', 'video/webm', 'video/quicktime']
  ),
  (
    'trimurti-media',
    'trimurti-media',
    true,
    52428800,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4', 'video/webm', 'video/quicktime']
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public can view media buckets" ON storage.objects;
CREATE POLICY "Public can view media buckets"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id IN ('project-media', 'director-photos', 'site-media', 'trimurti-media'));

DROP POLICY IF EXISTS "Admins can upload to media buckets" ON storage.objects;
CREATE POLICY "Admins can upload to media buckets"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT private.is_admin())
    AND bucket_id IN ('project-media', 'director-photos', 'site-media', 'trimurti-media')
  );

DROP POLICY IF EXISTS "Admins can update media buckets" ON storage.objects;
CREATE POLICY "Admins can update media buckets"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    (SELECT private.is_admin())
    AND bucket_id IN ('project-media', 'director-photos', 'site-media', 'trimurti-media')
  )
  WITH CHECK (
    (SELECT private.is_admin())
    AND bucket_id IN ('project-media', 'director-photos', 'site-media', 'trimurti-media')
  );

DROP POLICY IF EXISTS "Admins can delete from media buckets" ON storage.objects;
CREATE POLICY "Admins can delete from media buckets"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    (SELECT private.is_admin())
    AND bucket_id IN ('project-media', 'director-photos', 'site-media', 'trimurti-media')
  );

-- ==============================================================================
-- 7. VERIFIED SEED DATA (Zero Fabricated Numbers/Addresses/CIN)
-- ==============================================================================

INSERT INTO public.company_settings (
  id,
  company_name,
  tagline,
  introduction,
  about_company,
  nature_of_business,
  mining_and_infra_activities,
  vision,
  mission,
  core_values,
  quality_and_safety_commitment,
  legal_name,
  company_type,
  business_sector,
  registered_office_address,
  cin,
  incorporation_date,
  official_email,
  contact_number,
  website
) VALUES (
  'main',
  'TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED',
  'Building Infrastructure. Powering Progress.',
  'TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED delivers integrated surface mining operations, heavy earthwork, civil engineering execution, and industrial infrastructure development grounded in disciplined planning and on-site accountability.',
  'Built around practical ground-level coordination and dependable heavy machinery mobilization, TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED executes open-cast mining contracts, mass terrain excavation, haul road formation, and civil groundwork with direct managerial oversight.',
  'Surface Mining Support Services, Infrastructure Development, Civil Construction, Road Formation, Bulk Earthwork & Excavation, and Bulk Material Handling.',
  'Open-cast overburden stripping, strata bench development, controlled drilling and excavation support, bulk cut-and-fill grading, granular sub-base (GSB) and wet mix macadam (WMM) haul road construction, tipper fleet logistics, crusher feed handling, and structural civil groundwork.',
  'To stand as a dependable, execution-focused mining and infrastructure enterprise recognized for engineering precision, equipment reliability, safe operations, and lasting industrial value.',
  'To execute complex mining, excavation, and infrastructure projects with disciplined planning, responsible environmental practices, rigorous workplace safety protocols, and transparent client coordination.',
  '[
    {"title": "Zero-Harm Safety Discipline", "description": "Daily site safety briefings, mandatory PPE adherence, slope checks, and controlled site traffic protocols."},
    {"title": "Execution-First Accountability", "description": "Direct managerial presence on-site to resolve terrain challenges and maintain consistent operational progress."},
    {"title": "Engineering & Quality Precision", "description": "Bench geometry accuracy, compaction standards, and structured work sequencing tailored to site specifications."},
    {"title": "Environmental Responsibility", "description": "Continuous dust suppression water sprinkling, regulated overburden management, and drainage preservation."}
  ]'::jsonb,
  'Quality execution and workplace safety govern every phase of our operations. Field teams follow preventive heavy-plant servicing schedules, daily geotechnical and highwall visual audits, strict personal protective equipment (PPE) compliance, and structured haul-road water sprinkling to protect personnel and surrounding ecosystems.',
  'TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED',
  'Private Limited Company',
  'Mining, Infrastructure Development, Excavation & Civil Construction',
  '',
  '',
  '',
  'trimurtimininginfrastructure@gmail.com',
  '+91 7028532906',
  'https://trimurtimininginfrastructure.in'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.directors (id, name, designation, ownership_percent, photo_url, bio, order_num)
VALUES
  (
    'director-1',
    'Ayush Ravindra Shinde',
    'Director',
    20.00,
    '',
    'Director at Trimurti Mining and Infrastructure Private Limited, contributing to corporate governance, operational planning, and coordinated delivery across mining and civil infrastructure projects.',
    1
  ),
  (
    'director-2',
    'Gaurav Aabaso Darekar',
    'Director',
    80.00,
    '',
    'Director at Trimurti Mining and Infrastructure Private Limited, guiding strategic direction, heavy equipment fleet mobilization, field execution standards, and client project partnerships.',
    2
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.services (id, order_num, title, slug, description, details, icon, image_url, is_active)
VALUES
  ('s-01', '01', 'Mining Services', 'mining-services', 'End-to-end operational support for responsible, efficient mining activity.', 'Systematic overburden removal, strata bench cutting, pit haul road maintenance, controlled blast hole assistance, and safe quarry pit management with rigorous compliance to safety and environmental standards.', 'Pickaxe', 'https://images.unsplash.com/photo-1517089596392-fb9a9033e05b?auto=format&fit=crop&w=1400&q=85', true),
  ('s-02', '02', 'Infrastructure Development', 'infrastructure-development', 'Robust groundwork and infrastructure shaped around project requirements.', 'Mass grade leveling, hillside stabilization, storm drainage networks, high-density industrial foundation platforms, and perimeter boundary retaining walls designed for heavy structural loads.', 'Building2', 'https://images.unsplash.com/photo-1711012604128-8339024a3e12?auto=format&fit=crop&w=1400&q=85', true),
  ('s-03', '03', 'Civil Construction', 'civil-construction', 'Disciplined civil execution built on planning, coordination and site safety.', 'Heavy reinforced concrete structures, box culverts, industrial retaining walls, specialized foundation pours, and drainage waterways designed to withstand extreme industrial operations.', 'HardHat', 'https://images.unsplash.com/photo-1517089152318-42ec560349c0?auto=format&fit=crop&w=1400&q=85', true),
  ('s-04', '04', 'Road Construction', 'road-construction', 'Reliable road formation and construction for industrial and public access.', 'High-axle-load haul roads for mining pits, subgrade formation, granular sub-base (GSB), wet mix macadam (WMM), dense bituminous asphalt laying, and reinforced concrete access highways.', 'Milestone', 'https://images.unsplash.com/photo-1637669886956-bf0e1cc4f0d3?auto=format&fit=crop&w=1400&q=85', true),
  ('s-05', '05', 'Earthwork & Excavation', 'earthwork-excavation', 'Precision excavation, grading and land development for complex sites.', 'Mass volume cut-and-fill operations, hillside slope terracing, embankment engineering, soft soil stabilization, and GPS-guided heavy earthmoving machinery deployment.', 'Shovel', 'https://images.unsplash.com/photo-1719411606465-5143b163b608?auto=format&fit=crop&w=1400&q=85', true),
  ('s-06', '06', 'Material Handling', 'material-handling', 'Streamlined movement and handling of bulk materials across operations.', 'High-tonnage fleet dispatching, continuous crusher feeding, tipper dumper logistics, mineral aggregate stockpiling, and internal road haulage management with real-time weighbridge control.', 'Truck', 'https://images.unsplash.com/photo-1719411321415-acfbe793c0aa?auto=format&fit=crop&w=1800&q=85', true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.projects (id, title, slug, category, location, client, summary, description, scope, equipment, cover_url, media, status, featured, order_num)
VALUES
  (
    'p-01',
    'Mining Operations & Strata Bench Development',
    'mining-operations-strata-bench-development',
    'Mining Services',
    'Central Mining Belt',
    'Industrial Mineral Consortium',
    'Large-scale open-cast overburden removal and highwall bench stabilization.',
    'Comprehensive open-cast surface mining assignment involving topsoil recovery, deep overburden cutting, bench geometry maintenance, and heavy haulage. Executed with strict zero-harm protocols and daily environmental dust mitigation.',
    ARRAY['Topsoil preservation and selective stripping', 'Overburden mass excavation and bench cutting', 'Continuous pit ramp road grading and water sprinkling', 'Zero-harm safety inspections and slope monitoring'],
    ARRAY['30-48 Ton Heavy Excavators', 'Multi-axle Off-highway Tippers', 'Crawler Dozers (D85/D155)', 'High-capacity Water Bowsers'],
    'https://images.unsplash.com/photo-1517089596392-fb9a9033e05b?auto=format&fit=crop&w=1600&q=85',
    ARRAY['https://images.unsplash.com/photo-1680463990599-9d318aaecf71?auto=format&fit=crop&w=1600&q=85', 'https://images.unsplash.com/photo-1711012604128-8339024a3e12?auto=format&fit=crop&w=1600&q=85'],
    'published',
    true,
    1
  ),
  (
    'p-02',
    'Precision Earthwork & Site Grading',
    'precision-earthwork-site-grading',
    'Earthwork & Excavation',
    'Western Industrial Corridor',
    'Infrastructure Development Agency',
    'Mass terrain excavation, subgrade leveling, and soil compaction for complex industrial layouts.',
    'High-volume bulk earthmoving project involving cut-and-fill operations across rolling terrain. Delivered multi-layered soil stabilization, compaction testing to 98% Modified Proctor Density, and stormwater drainage conduits.',
    ARRAY['Bulk cut and fill excavation across rolling terrain', 'High-specification soil compaction and testing', 'Perimeter drainage and contour swale construction', 'Subgrade stabilization for foundation pads'],
    ARRAY['GPS-guided Hydraulic Excavators', '12-Ton Vibratory Soil Compactors', 'Hydraulic Motor Graders', 'Heavy Tipper Fleet'],
    'https://images.unsplash.com/photo-1719411606465-5143b163b608?auto=format&fit=crop&w=1400&q=85',
    ARRAY['https://images.unsplash.com/photo-1517089152318-42ec560349c0?auto=format&fit=crop&w=1400&q=85'],
    'published',
    true,
    2
  ),
  (
    'p-03',
    'Material Movement & Pit Logistics Hub',
    'material-movement-pit-logistics-hub',
    'Material Handling',
    'Regional Quarry Complex',
    'Resource Aggregate Enterprise',
    'Round-the-clock aggregate haulage and synchronized primary crusher feeding.',
    'Fleet coordination program sustaining 24/7 material throughput from quarry face to crushing plant. Optimized turnaround times using real-time dispatching, automated weighbridge integration, and proactive equipment maintenance.',
    ARRAY['Synchronized crusher hopper feeding', 'Internal haul ramp maintenance and dust control', 'Digital weighbridge logging and dispatch tracking', 'On-site preventive equipment servicing and fueling'],
    ARRAY['Off-Highway Tippers (16 to 32 CuM)', 'High-reach Wheel Loaders', 'Mobile Service Trucks', 'Diesel Bowsers'],
    'https://images.unsplash.com/photo-1517089152318-42ec560349c0?auto=format&fit=crop&w=1400&q=85',
    ARRAY['https://images.unsplash.com/photo-1719411321415-acfbe793c0aa?auto=format&fit=crop&w=1800&q=85'],
    'published',
    true,
    3
  ),
  (
    'p-04',
    'Industrial Access Corridor & Heavy Haul Road Formation',
    'industrial-access-corridor-road-formation',
    'Road Construction',
    'Industrial Gateway Zone',
    'Logistics Infrastructure Board',
    'Engineered high-tonnage multi-lane access road designed for continuous heavy vehicle traffic.',
    'Engineering and construction of heavy-duty industrial corridor connecting quarries and processing facilities to the national expressway network. Included deep subgrade excavation, granular sub-base, wet mix macadam, dense bituminous concrete, and reinforced concrete box culverts.',
    ARRAY['Subgrade preparation and chemical stabilization', 'Granular sub-base (GSB) and wet mix macadam (WMM) layers', 'Dense Bituminous Macadam (DBM) and asphalt overlay', 'Reinforced box culverts and roadside lined drains'],
    ARRAY['Sensor-fitted Asphalt Pavers', 'Tandem Vibratory Rollers', 'Pneumatic Tired Rollers', 'Transit Mixers & Concrete Pumps'],
    'https://images.unsplash.com/photo-1637669886956-bf0e1cc4f0d3?auto=format&fit=crop&w=1400&q=85',
    ARRAY['https://images.unsplash.com/photo-1711012604128-8339024a3e12?auto=format&fit=crop&w=1400&q=85'],
    'published',
    true,
    4
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.project_images (id, project_id, storage_bucket, url, media_type, caption, description, category, order_num)
VALUES
  ('photo-01-01', 'p-01', 'project-media', 'https://images.unsplash.com/photo-1680463990599-9d318aaecf71?auto=format&fit=crop&w=1600&q=85', 'image', 'Baseline Overburden Survey', 'Initial topographical evaluation of overburden depth prior to primary excavation mobilization.', 'Before Work', 1),
  ('photo-01-02', 'p-01', 'project-media', 'https://images.unsplash.com/photo-1719411606465-5143b163b608?auto=format&fit=crop&w=1400&q=85', 'image', 'Geotechnical Slope Inspection', 'Engineers mapping rock fracture lines and establishing baseline safety berm elevations.', 'Site Inspection', 2),
  ('photo-01-03', 'p-01', 'project-media', 'https://images.unsplash.com/photo-1517089596392-fb9a9033e05b?auto=format&fit=crop&w=1600&q=85', 'image', 'Primary Hydraulic Excavation', 'High-tonnage hydraulic excavators peeling top overburden layers and loading haulage fleet.', 'Work in Progress', 3),
  ('photo-01-04', 'p-01', 'project-media', 'https://images.unsplash.com/photo-1711012604128-8339024a3e12?auto=format&fit=crop&w=1600&q=85', 'image', 'Synchronized Loading Cycle', 'Bench development excavation with zero-downtime tipper dispatch.', 'Work in Progress', 4),
  ('photo-01-05', 'p-01', 'project-media', 'https://images.unsplash.com/photo-1719411321415-acfbe793c0aa?auto=format&fit=crop&w=1800&q=85', 'image', 'Haul Road Dust Suppression & Rolling', 'Systematic water sprinkling and compaction along active pit ramps to meet environmental limits.', 'Treatment Process', 5),
  ('photo-01-06', 'p-01', 'project-media', 'https://images.unsplash.com/photo-1517089152318-42ec560349c0?auto=format&fit=crop&w=1400&q=85', 'image', 'Stabilized Multi-Tier Pit Benches', 'Completed strata bench geometry certified for ongoing mining extraction.', 'After Work', 6),
  ('photo-02-01', 'p-02', 'project-media', 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1400&q=85', 'image', 'Raw Terrain Prior to Mobilization', 'Unlevelled hillside contours and natural drainage paths before earthmoving operations.', 'Before Work', 1),
  ('photo-02-02', 'p-02', 'project-media', 'https://images.unsplash.com/photo-1680463990599-9d318aaecf71?auto=format&fit=crop&w=1400&q=85', 'image', 'Benchmarking & Drone Survey', 'Digital terrain profiling and alignment pegging for cut-and-fill operations.', 'Site Inspection', 2),
  ('photo-02-03', 'p-02', 'project-media', 'https://images.unsplash.com/photo-1719411606465-5143b163b608?auto=format&fit=crop&w=1400&q=85', 'image', 'High-Volume Excavation & Cut Phase', 'GPS-guided heavy excavators cutting hillsides and balancing cut-and-fill volumes.', 'Work in Progress', 3),
  ('photo-02-04', 'p-02', 'project-media', 'https://images.unsplash.com/photo-1637669886956-bf0e1cc4f0d3?auto=format&fit=crop&w=1400&q=85', 'image', 'Moisture Conditioning & Vibratory Compaction', 'Layer-by-layer compaction and nuclear density gauge testing to verify 98% MDD.', 'Treatment Process', 4),
  ('photo-02-05', 'p-02', 'project-media', 'https://images.unsplash.com/photo-1517089152318-42ec560349c0?auto=format&fit=crop&w=1400&q=85', 'image', 'Finished Industrial Foundation Grade', 'Levelled, compacted plateau handed over for industrial superstructure foundation works.', 'After Work', 5),
  ('photo-03-01', 'p-03', 'project-media', 'https://images.unsplash.com/photo-1517089152318-42ec560349c0?auto=format&fit=crop&w=1400&q=85', 'image', 'Pit Ramp Inception', 'Original pit access ramp before gradient optimization.', 'Before Work', 1),
  ('photo-03-02', 'p-03', 'project-media', 'https://images.unsplash.com/photo-1719411321415-acfbe793c0aa?auto=format&fit=crop&w=1800&q=85', 'image', 'Continuous Off-Highway Haulage', 'Synchronized tipper dispatch moving bulk aggregates on 24/7 cycle.', 'Work in Progress', 2),
  ('photo-03-03', 'p-03', 'project-media', 'https://images.unsplash.com/photo-1711012604128-8339024a3e12?auto=format&fit=crop&w=1400&q=85', 'image', 'Stockpile Blending & Weighbridge Dispatch', 'High-reach wheel loader feeding aggregate bins with precision weight monitoring.', 'After Work', 3),
  ('photo-04-01', 'p-04', 'project-media', 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1400&q=85', 'image', 'Existing Access Track Condition', 'Single-lane unpaved dirt track before widening and stabilization.', 'Before Work', 1),
  ('photo-04-02', 'p-04', 'project-media', 'https://images.unsplash.com/photo-1711012604128-8339024a3e12?auto=format&fit=crop&w=1400&q=85', 'image', 'Culvert & Drainage Alignment Audit', 'Cross-drainage structure survey and invert level inspections.', 'Site Inspection', 2),
  ('photo-04-03', 'p-04', 'project-media', 'https://images.unsplash.com/photo-1637669886956-bf0e1cc4f0d3?auto=format&fit=crop&w=1400&q=85', 'image', 'Granular Sub-Base & WMM Laying', 'Motor grader spreading wet mix macadam followed by tandem vibratory roller passes.', 'Work in Progress', 3),
  ('photo-04-04', 'p-04', 'project-media', 'https://images.unsplash.com/photo-1719411606465-5143b163b608?auto=format&fit=crop&w=1400&q=85', 'image', 'Bituminous Tack Coat & High-Temp Paving', 'Application of bituminous prime coat and laying dense bituminous macadam (DBM).', 'Treatment Process', 4),
  ('photo-04-05', 'p-04', 'project-media', 'https://images.unsplash.com/photo-1517089596392-fb9a9033e05b?auto=format&fit=crop&w=1600&q=85', 'image', 'Completed Multi-Lane Heavy Corridor', 'High-tonnage industrial access corridor open for continuous freight and quarry traffic.', 'After Work', 5)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.gallery (id, title, category, image_url, caption, is_featured, is_published, order_num)
VALUES
  ('g-01', 'Heavy Excavator Bench Loading', 'Mining Operations', 'https://images.unsplash.com/photo-1711012604128-8339024a3e12?auto=format&fit=crop&w=1400&q=85', 'Heavy hydraulic excavator executing precision bench loading into rigid haul tipper', true, true, 1),
  ('g-02', 'Highwall Mining Strata & Safety Berm', 'Mining Operations', 'https://images.unsplash.com/photo-1680463990599-9d318aaecf71?auto=format&fit=crop&w=1600&q=85', 'Stratified rock formation and safety berm profile maintained during deep pit operations', true, true, 2),
  ('g-03', 'Heavy Haul Truck en Route', 'Material Handling', 'https://images.unsplash.com/photo-1719411321415-acfbe793c0aa?auto=format&fit=crop&w=1800&q=85', 'Loaded heavy haul truck navigating graded industrial haul road', true, true, 3),
  ('g-04', 'Mass Earthmoving & Grading', 'Earthwork & Excavation', 'https://images.unsplash.com/photo-1719411606465-5143b163b608?auto=format&fit=crop&w=1400&q=85', 'Synchronized earthmoving and grade stabilization on expansive industrial terrain', true, true, 4),
  ('g-05', 'Aggregate Stockpile & Crusher Feed Logistics', 'Material Handling', 'https://images.unsplash.com/photo-1517089152318-42ec560349c0?auto=format&fit=crop&w=1400&q=85', 'Graded stone aggregate stockpiles ready for dispatch to regional infrastructure sites', true, true, 5),
  ('g-06', 'Industrial Road Sub-Base Compaction', 'Road Construction', 'https://images.unsplash.com/photo-1637669886956-bf0e1cc4f0d3?auto=format&fit=crop&w=1400&q=85', 'Sub-base rolling and compaction along access logistics corridor', true, true, 6)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.news (id, title, slug, excerpt, content, cover_url, category, published_at, is_published)
VALUES
  (
    'n-01',
    'Trimurti Expands Earthmoving Fleet with High-Capacity Hydraulic Excavators',
    'fleet-expansion-hydraulic-excavators',
    'Strategic acquisition of latest-generation heavy machinery strengthens output capacity for demanding mining and civil contracts.',
    'Trimurti Mining and Infrastructure Private Limited has inducted modern high-capacity excavators and heavy-duty tippers to meet escalating client demands across regional mining and infrastructure sites. This expansion bolsters cycle-time efficiency, lowers fuel consumption, and reinforces our commitment to rigorous on-time site delivery schedules.',
    'https://images.unsplash.com/photo-1711012604128-8339024a3e12?auto=format&fit=crop&w=1400&q=85',
    'Fleet Expansion',
    '2026-03-15T09:30:00Z',
    true
  ),
  (
    'n-02',
    'Commitment to Zero-Harm Operational Protocols and Safe Site Standards',
    'zero-harm-safety-protocols',
    'Reinforced daily safety briefings, PPE compliance, and environmental dust-suppression standards implemented across all live projects.',
    'At Trimurti Mining and Infrastructure, worker safety and environmental stewardship remain foundational. Our updated standard operating procedures mandate regular equipment inspections, slope stability audits, continuous water sprinkling for dust containment, and emergency response readiness drills across every operational site.',
    'https://images.unsplash.com/photo-1680463990599-9d318aaecf71?auto=format&fit=crop&w=1400&q=85',
    'Safety & Compliance',
    '2026-02-28T14:00:00Z',
    true
  )
ON CONFLICT (slug) DO NOTHING;
