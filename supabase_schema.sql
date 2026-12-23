-- ====================================================================
-- ESQUEMA Y SEGURIDAD RLS DEFINITIVA PARA DEBORITA GESTIÓN LOCAL (SUPABASE)
-- Ejecuta este script completo en el SQL Editor de tu proyecto Supabase.
-- Es seguro re-ejecutarlo: NO borra datos existentes.
-- ====================================================================

-- 1. ASEGURAR COLUMNAS Y TABLAS EXISTENTES
CREATE TABLE IF NOT EXISTS public.users (
  id TEXT PRIMARY KEY,
  "congregationId" TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  pin TEXT NOT NULL,
  "committeeId" TEXT,
  "createdAt" BIGINT NOT NULL
);
ALTER TABLE IF EXISTS public.users ADD COLUMN IF NOT EXISTS "committeeId" TEXT;

CREATE TABLE IF NOT EXISTS public.congregations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  city TEXT
);

CREATE TABLE IF NOT EXISTS public.committees (
  id TEXT PRIMARY KEY,
  "congregationId" TEXT NOT NULL,
  name TEXT NOT NULL,
  treasurer TEXT,
  balance NUMERIC DEFAULT 0,
  "isOfferingOnly" BOOLEAN DEFAULT false,
  "updatedAt" BIGINT
);
ALTER TABLE IF EXISTS public.committees ADD COLUMN IF NOT EXISTS "isOfferingOnly" BOOLEAN DEFAULT false;
ALTER TABLE IF EXISTS public.committees ADD COLUMN IF NOT EXISTS "updatedAt" BIGINT;

CREATE TABLE IF NOT EXISTS public.movements (
  id TEXT PRIMARY KEY,
  "congregationId" TEXT NOT NULL,
  "committeeId" TEXT NOT NULL,
  type TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  description TEXT,
  date TEXT NOT NULL,
  annulled BOOLEAN DEFAULT false,
  "annulReason" TEXT,
  "createdAt" BIGINT NOT NULL
);
ALTER TABLE IF EXISTS public.movements ADD COLUMN IF NOT EXISTS "annulReason" TEXT;

CREATE TABLE IF NOT EXISTS public.tithes (
  id TEXT PRIMARY KEY,
  "congregationId" TEXT NOT NULL,
  date TEXT,
  month TEXT,
  year INTEGER,
  "pastorName" TEXT,
  smlv NUMERIC,
  "grossTithe" NUMERIC,
  "grossIncome" NUMERIC,
  "nationalPercentage" NUMERIC,
  "nationalTreasury" NUMERIC,
  "nationalShare" NUMERIC,
  "localFundAport" NUMERIC,
  "localShare" NUMERIC,
  "pastorTithe" NUMERIC,
  "pastorTithePercentage" NUMERIC,
  "netIncome" NUMERIC,
  "calculatedPoint" NUMERIC,
  "correctedPoint" NUMERIC,
  "pastorAllocation" NUMERIC,
  "pastorAllocationPercentage" NUMERIC,
  "balanceGroup" TEXT,
  archived BOOLEAN DEFAULT false,
  "createdAt" BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.offerings (
  id TEXT PRIMARY KEY,
  "congregationId" TEXT NOT NULL,
  "destinationCommitteeId" TEXT,
  type TEXT,
  amount NUMERIC NOT NULL,
  description TEXT,
  notes TEXT,
  responsible TEXT,
  "dayOfWeek" TEXT,
  date TEXT,
  "createdAt" BIGINT NOT NULL
);
ALTER TABLE IF EXISTS public.offerings ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE IF EXISTS public.offerings ADD COLUMN IF NOT EXISTS responsible TEXT;
ALTER TABLE IF EXISTS public.offerings ADD COLUMN IF NOT EXISTS "dayOfWeek" TEXT;

CREATE TABLE IF NOT EXISTS public.projects (
  id TEXT PRIMARY KEY,
  "congregationId" TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  "targetAmount" NUMERIC,
  "financialGoal" NUMERIC,
  "totalRaised" NUMERIC DEFAULT 0,
  "startDate" TEXT,
  "endDate" TEXT,
  status TEXT,
  "createdAt" BIGINT NOT NULL
);
ALTER TABLE IF EXISTS public.projects ADD COLUMN IF NOT EXISTS "targetAmount" NUMERIC;
ALTER TABLE IF EXISTS public.projects ADD COLUMN IF NOT EXISTS "financialGoal" NUMERIC;
ALTER TABLE IF EXISTS public.projects ADD COLUMN IF NOT EXISTS "totalRaised" NUMERIC DEFAULT 0;
ALTER TABLE IF EXISTS public.projects ADD COLUMN IF NOT EXISTS "startDate" TEXT;
ALTER TABLE IF EXISTS public.projects ADD COLUMN IF NOT EXISTS "endDate" TEXT;

CREATE TABLE IF NOT EXISTS public.votes (
  id TEXT PRIMARY KEY,
  "projectId" TEXT NOT NULL,
  "voterName" TEXT,
  "memberName" TEXT,
  amount NUMERIC NOT NULL,
  notes TEXT,
  date TEXT,
  "createdAt" BIGINT NOT NULL
);
ALTER TABLE IF EXISTS public.votes ADD COLUMN IF NOT EXISTS "memberName" TEXT;
ALTER TABLE IF EXISTS public.votes ADD COLUMN IF NOT EXISTS notes TEXT;

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id TEXT PRIMARY KEY,
  "congregationId" TEXT,
  "userName" TEXT,
  "userRole" TEXT,
  action TEXT,
  entity TEXT,
  details TEXT,
  "createdAt" BIGINT NOT NULL
);

-- 2. ELIMINAR TODAS LAS POLÍTICAS RLS ANTIGUAS EN EL ESQUEMA PUBLIC
-- Esto resuelve las advertencias "Policy Exists RLS Disabled" y evita reglas abiertas.
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', pol.policyname, pol.schemaname, pol.tablename);
  END LOOP;
END $$;

-- 3. HABILITAR ROW LEVEL SECURITY (RLS) EN TODAS LAS TABLAS DE PUBLIC
-- Al estar RLS activo sin políticas públicas y con privilegios revocados para anon/authenticated,
-- nadie puede leer/escribir directamente desde el navegador con la anon key.
-- Todas las consultas pasan por el backend seguro en Vercel (/api/auth y /api/db) usando service_role.
ALTER TABLE IF EXISTS public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.congregations ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.committees ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.tithes ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.offerings ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 4. REVOCAR ACCESO DIRECTO DEL CLIENTE PÚBLICO (anon / authenticated)
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
