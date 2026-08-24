create table if not exists traces (
  id text primary key,
  title text not null,
  scenario_id text,
  brief text not null,
  graph jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists traces_created_at_idx on traces (created_at desc);
