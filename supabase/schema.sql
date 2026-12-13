-- ============================================================================
-- NOCTILIS — Schéma PostgreSQL / Supabase complet avec RLS (Row Level Security)
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PROFILES (liés à Supabase Auth)
-- ----------------------------------------------------------------------------
-- Profil métier. Sur Supabase, id suit auth.users.
-- Le runtime NOCTILIS (DATABASE_URL / PGlite) crée la même forme de profil
-- dans migrations/002_accounts.sql, avec users + sessions (pas d'auth.users).
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  phone text,
  company_name text,
  siret text,
  role text not null default 'client' constraint profiles_role_check check (
    role in ('client', 'enterprise', 'provider', 'admin', 'consumer')
  ),
  audience_kind text constraint profiles_audience_kind_check check (
    audience_kind is null or audience_kind in ('particulier', 'entreprise')
  ),
  usage_frequency text constraint profiles_usage_frequency_check check (
    usage_frequency is null or usage_frequency in ('une_fois', 'quelques_fois', 'regulierement')
  ),
  org_size text constraint profiles_org_size_check check (
    org_size is null or org_size in ('independant', 'moyenne', 'grande')
  ),
  discipline text constraint profiles_discipline_check check (
    discipline is null or discipline in ('drones', 'lasers', 'mapping', 'immersif', 'robotique', 'pyrotechnie')
  ),
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 2. PROVIDERS (Studios, pilotes DGAC, artistes & sociétés techniques)
-- ----------------------------------------------------------------------------
create table if not exists public.providers (
  id uuid primary key default gen_random_uuid(),
  owner_profile_id uuid references public.profiles(id) on delete set null,
  slug text not null unique,
  name text not null,
  specialty text not null,
  city text not null,
  country text not null default 'France',
  certifications text[] not null default '{}',
  rating numeric(2,1) not null default 4.9 check (rating >= 0 and rating <= 5),
  verified boolean not null default true,
  stripe_account_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. SHOWS (Catalogue des spectacles)
-- ----------------------------------------------------------------------------
create table if not exists public.shows (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete restrict,
  slug text not null unique,
  title text not null,
  subtitle text not null,
  category text not null check (
    category in (
      'drone-shows',
      'laser-shows',
      'mapping-video',
      'experiences-immersives',
      'spectacles-technologiques'
    )
  ),
  short_description text not null,
  experience_description text not null,
  pricing_mode text not null check (pricing_mode in ('from_price', 'custom_quote')),
  price_from_eur integer check (price_from_eur is null or price_from_eur >= 0),
  budget_tier text not null check (budget_tier in ('essentiel', 'signature', 'prestige', 'monumental')),
  duration_label text not null,
  audience_min integer not null default 50,
  audience_max integer not null default 5000,
  audience_label text not null,
  event_types text[] not null default '{}',
  coverage_zone text not null,
  lead_time_days integer not null default 14,
  technical_specs jsonb not null default '[]'::jsonb,
  cover_image text not null,
  gallery jsonb not null default '[]'::jsonb,
  featured boolean not null default false,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_shows_category on public.shows(category);
create index if not exists idx_shows_budget_tier on public.shows(budget_tier);
create index if not exists idx_shows_featured on public.shows(featured) where featured = true;

-- ----------------------------------------------------------------------------
-- 4. PROVIDER_AVAILABILITY (Calendrier de disponibilités prestataires)
-- ----------------------------------------------------------------------------
create table if not exists public.provider_availability (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  show_id uuid references public.shows(id) on delete set null,
  slot_date date not null,
  status text not null default 'available' check (status in ('available', 'limited', 'option', 'booked', 'blocked')),
  remaining_crews integer not null default 1 check (remaining_crews >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider_id, slot_date)
);

create index if not exists idx_availability_date on public.provider_availability(slot_date);

-- ----------------------------------------------------------------------------
-- 5. BOOKINGS (Réservations et demandes de devis)
-- ----------------------------------------------------------------------------
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  user_id uuid references public.profiles(id) on delete set null,
  show_id uuid references public.shows(id) on delete set null,
  show_slug text,
  show_title text,
  source text not null default 'booking_page' check (source in ('booking_page', 'enterprise_page')),
  full_name text not null,
  company_name text,
  email text not null,
  phone text not null,
  event_type text not null,
  event_date date not null,
  location text not null,
  attendees text not null,
  budget_range text not null,
  details text,
  estimated_deposit_eur integer,
  status text not null default 'pending_quote' check (
    status in ('pending_quote', 'quoted', 'option_held', 'deposit_paid', 'confirmed', 'completed', 'cancelled')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bookings_event_date on public.bookings(event_date);
create index if not exists idx_bookings_status on public.bookings(status);
create index if not exists idx_bookings_email on public.bookings(email);

-- ----------------------------------------------------------------------------
-- 6. PAYMENTS (Suivi Stripe Checkout / PaymentIntents / Connect)
-- ----------------------------------------------------------------------------
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  stripe_payment_intent_id text unique,
  stripe_checkout_session_id text unique,
  amount_cents integer not null check (amount_cents > 0),
  currency text not null default 'EUR',
  payment_type text not null check (payment_type in ('deposit', 'balance', 'full')),
  status text not null default 'pending' check (status in ('pending', 'processing', 'succeeded', 'failed', 'refunded')),
  paid_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_payments_booking on public.payments(booking_id);

-- ----------------------------------------------------------------------------
-- 7. CONTACT_MESSAGES (Formulaire de contact général)
-- ----------------------------------------------------------------------------
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  full_name text not null,
  organization text,
  email text not null,
  phone text,
  subject text not null,
  message text not null,
  status text not null default 'new' check (status in ('new', 'in_progress', 'answered', 'archived')),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- TRIGGERS updated_at
-- ----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_providers_updated_at on public.providers;
create trigger trg_providers_updated_at before update on public.providers
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_shows_updated_at on public.shows;
create trigger trg_shows_updated_at before update on public.shows
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_availability_updated_at on public.provider_availability;
create trigger trg_availability_updated_at before update on public.provider_availability
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_bookings_updated_at on public.bookings;
create trigger trg_bookings_updated_at before update on public.bookings
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_payments_updated_at on public.payments;
create trigger trg_payments_updated_at before update on public.payments
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.providers enable row level security;
alter table public.shows enable row level security;
alter table public.provider_availability enable row level security;
alter table public.bookings enable row level security;
alter table public.payments enable row level security;
alter table public.contact_messages enable row level security;

-- Lecture publique du catalogue et des disponibilités
create policy "Catalogue public lisible par tous"
  on public.shows for select
  using (is_published = true);

create policy "Prestataires vérifiés lisibles par tous"
  on public.providers for select
  using (verified = true);

create policy "Disponibilités lisibles par tous"
  on public.provider_availability for select
  using (true);

-- Profil : un utilisateur ne lit, ne crée et ne modifie que le sien.
create policy "Utilisateur lit son propre profil"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Utilisateur crée son propre profil"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Utilisateur met à jour son propre profil"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Réservations : création ouverte (visiteurs & clients), lecture restreinte au propriétaire ou admin
create policy "Création de demande de réservation publique"
  on public.bookings for insert
  with check (true);

create policy "Client lit ses propres réservations"
  on public.bookings for select
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- Paiements : lecture uniquement pour le propriétaire de la réservation ou admin
create policy "Client lit ses propres paiements"
  on public.payments for select
  using (
    exists (
      select 1 from public.bookings b
      where b.id = booking_id and b.user_id = auth.uid()
    )
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- Contact : soumission publique autorisée, lecture réservée aux admins
create policy "Envoi de message contact public"
  on public.contact_messages for insert
  with check (true);

create policy "Admin lit les messages contact"
  on public.contact_messages for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- ----------------------------------------------------------------------------
-- Idempotent : bases déjà créées avant le questionnaire de rôle
-- ----------------------------------------------------------------------------
alter table public.profiles add column if not exists audience_kind text;
alter table public.profiles add column if not exists usage_frequency text;
alter table public.profiles add column if not exists org_size text;
alter table public.profiles add column if not exists discipline text;
alter table public.profiles add column if not exists onboarded_at timestamptz;

do $$
declare
  constraint_row record;
begin
  for constraint_row in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where nsp.nspname = 'public'
      and rel.relname = 'profiles'
      and con.contype = 'c'
      and pg_get_constraintdef(con.oid) ilike '%role%'
  loop
    execute format('alter table public.profiles drop constraint %I', constraint_row.conname);
  end loop;
end $$;

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check
  check (role in ('client', 'enterprise', 'provider', 'admin', 'consumer'));

alter table public.profiles drop constraint if exists profiles_audience_kind_check;
alter table public.profiles
  add constraint profiles_audience_kind_check
  check (audience_kind is null or audience_kind in ('particulier', 'entreprise'));

alter table public.profiles drop constraint if exists profiles_usage_frequency_check;
alter table public.profiles
  add constraint profiles_usage_frequency_check
  check (usage_frequency is null or usage_frequency in ('une_fois', 'quelques_fois', 'regulierement'));

alter table public.profiles drop constraint if exists profiles_org_size_check;
alter table public.profiles
  add constraint profiles_org_size_check
  check (org_size is null or org_size in ('independant', 'moyenne', 'grande'));

alter table public.profiles drop constraint if exists profiles_discipline_check;
alter table public.profiles
  add constraint profiles_discipline_check
  check (discipline is null or discipline in ('drones', 'lasers', 'mapping', 'immersif', 'robotique', 'pyrotechnie'));

drop policy if exists "Utilisateur crée son propre profil" on public.profiles;
create policy "Utilisateur crée son propre profil"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Utilisateur met à jour son propre profil" on public.profiles;
create policy "Utilisateur met à jour son propre profil"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Le propriétaire de la ligne peut compléter son questionnaire.
-- Il ne peut pas changer son identifiant, son e-mail, son rôle ni sa date de création.
create or replace function public.guard_profile_privileges()
returns trigger
language plpgsql
as $$
begin
  if new.id is distinct from old.id
     or new.email is distinct from old.email
     or new.role is distinct from old.role
     or new.created_at is distinct from old.created_at
  then
    raise exception 'profile privileges are immutable';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_guard on public.profiles;
create trigger trg_profiles_guard
  before update on public.profiles
  for each row execute function public.guard_profile_privileges();
