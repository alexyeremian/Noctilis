-- ============================================================================
-- NOCTILIS — Schéma PostgreSQL / Supabase complet avec RLS (Row Level Security)
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PROFILES (liés à Supabase Auth)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  phone text,
  company_name text,
  siret text,
  role text not null default 'client' check (role in ('client', 'enterprise', 'provider', 'admin')),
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

-- Profil utilisateur personnel
create policy "Utilisateur lit son propre profil"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Utilisateur met à jour son propre profil"
  on public.profiles for update
  using (auth.uid() = id);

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
