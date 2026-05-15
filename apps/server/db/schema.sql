create table if not exists access_codes (
  code_hash text primary key,
  label text not null default '',
  max_uses integer not null default 1 check (max_uses > 0),
  used_count integer not null default 0 check (used_count >= 0),
  disabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists accounts (
  id text primary key,
  provider text not null,
  provider_subject text not null,
  access_code_hash text references access_codes(code_hash),
  password_hash text not null default '',
  display_email text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_subject)
);

create table if not exists characters (
  id text primary key,
  account_id text not null references accounts(id) on delete cascade,
  name text not null,
  gender text not null check (gender in ('Female', 'Male')),
  faction text not null check (faction in ('Human', 'Demon')),
  job text not null check (job in ('Swordsman', 'Archer', 'Mage', 'Acolyte')),
  level integer not null default 1 check (level >= 1),
  exp integer not null default 0 check (exp >= 0),
  gold integer not null default 0 check (gold >= 0),
  potions integer not null default 0 check (potions >= 0),
  faction_item integer not null default 0 check (faction_item >= 0),
  map_id text not null default 'midgard_front',
  x real not null default 9,
  y real not null default 11,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists characters_account_id_idx
  on characters (account_id);

create index if not exists characters_account_updated_idx
  on characters (account_id, updated_at desc);

create table if not exists character_inventory (
  character_id text not null references characters(id) on delete cascade,
  item_id text not null,
  quantity integer not null default 0 check (quantity >= 0),
  primary key (character_id, item_id)
);

create table if not exists character_equipment (
  character_id text not null references characters(id) on delete cascade,
  slot text not null,
  item_id text not null,
  primary key (character_id, slot)
);

create table if not exists character_quests (
  character_id text not null references characters(id) on delete cascade,
  quest_id text not null,
  claimed boolean not null default false,
  primary key (character_id, quest_id)
);

create table if not exists character_quest_progress (
  character_id text not null,
  quest_id text not null,
  objective_key text not null,
  count integer not null default 0 check (count >= 0),
  primary key (character_id, quest_id, objective_key),
  foreign key (character_id, quest_id)
    references character_quests(character_id, quest_id)
    on delete cascade
);
