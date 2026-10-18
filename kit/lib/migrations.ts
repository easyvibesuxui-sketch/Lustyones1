// The database schema, as a list of steps. Never edit a step that has shipped: add a new one at the end.
export const migrations: string[] = [
  `
  create extension if not exists pgcrypto;

  -- The site's single row of settings, edited from the studio.
  create table settings (
    id int primary key default 1 check (id = 1),
    site_name text not null,
    handle text not null default '',
    tagline text not null default '',
    bio text not null default '',
    avatar_key text,
    cover_key text,
    accent text not null default '#C9A25E',
    tiers jsonb not null default '{"fan": 9.99, "vip": 24.99}',
    bundles jsonb not null default '{"month": {"on": true, "pct": 0}, "three": {"on": true, "pct": 15}, "six": {"on": true, "pct": 25}, "twelve": {"on": false, "pct": 35}}',
    trial jsonb not null default '{"on": false, "days": 7, "price": 1}',
    processor text not null default 'test',
    processor_config jsonb not null default '{}',
    descriptor text not null default '',
    support_email text not null default '',
    custodian text not null default '',
    terms text not null default '',
    privacy text not null default '',
    updated_at timestamptz not null default now()
  );

  create table users (
    id uuid primary key default gen_random_uuid(),
    email text not null unique,
    password_hash text not null,
    role text not null check (role in ('creator', 'fan')),
    handle text not null,
    marketing boolean not null default false,
    source text not null default 'direct',
    created_at timestamptz not null default now()
  );
  create unique index one_creator on users (role) where role = 'creator';

  -- Signed-in browsers. The cookie holds a random token; only its SHA-256 is stored here.
  create table sessions (
    token_hash text primary key,
    user_id uuid not null references users on delete cascade,
    expires_at timestamptz not null,
    created_at timestamptz not null default now()
  );
  create index on sessions (user_id);

  create table posts (
    id uuid primary key default gen_random_uuid(),
    caption text not null default '',
    visibility text not null check (visibility in ('public', 'fan', 'vip')),
    pinned boolean not null default false,
    -- Taken off the site while a report about it is reviewed.
    hidden boolean not null default false,
    created_at timestamptz not null default now()
  );

  create table media (
    id uuid primary key default gen_random_uuid(),
    post_id uuid not null references posts on delete cascade,
    position int not null,
    key text not null,
    preview_key text not null,
    width int not null,
    height int not null,
    bytes int not null
  );
  create index on media (post_id, position);

  create table codes (
    code text primary key,
    pct int not null check (pct between 1 and 90),
    uses int not null default 0,
    active boolean not null default true,
    created_at timestamptz not null default now()
  );

  -- A fan's choice on the join page, waiting for the payment processor to confirm it.
  create table checkouts (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references users on delete cascade,
    tier text not null,
    plan text not null,
    code text,
    amount numeric(10, 2) not null,
    period_days int not null,
    recurring_amount numeric(10, 2) not null,
    recurring_days int not null,
    provider text not null,
    status text not null default 'open',
    created_at timestamptz not null default now()
  );

  -- A fan's membership. Access is simply "access_expires_at is in the future": each payment the
  -- processor reports pushes it forward, so nothing has to run on a schedule.
  create table subscriptions (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references users on delete cascade,
    tier text not null,
    plan text not null,
    provider text not null,
    provider_ref text,
    checkout_id uuid references checkouts on delete set null,
    renew_days int not null,
    status text not null default 'active' check (status in ('active', 'cancelled', 'ended')),
    access_expires_at timestamptz not null,
    created_at timestamptz not null default now(),
    cancelled_at timestamptz
  );
  create index on subscriptions (user_id, access_expires_at);
  create unique index on subscriptions (provider, provider_ref) where provider_ref is not null;

  create table payments (
    id uuid primary key default gen_random_uuid(),
    provider text not null,
    provider_txn text not null,
    user_id uuid references users on delete set null,
    subscription_id uuid references subscriptions on delete set null,
    kind text not null,
    amount numeric(10, 2) not null,
    created_at timestamptz not null default now(),
    unique (provider, provider_txn)
  );

  -- Every message a processor sends, kept as received, so a payment problem can be traced.
  create table payment_events (
    id bigserial primary key,
    provider text not null,
    event text not null,
    outcome text not null,
    payload jsonb not null,
    created_at timestamptz not null default now()
  );

  create table reports (
    id uuid primary key default gen_random_uuid(),
    post_id uuid references posts on delete set null,
    reason text not null,
    details text not null default '',
    contact text not null default '',
    status text not null default 'open' check (status in ('open', 'removed', 'kept')),
    created_at timestamptz not null default now()
  );
  `,
];
