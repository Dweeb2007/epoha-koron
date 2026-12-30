-- Administrative, one-time migration backups. Never accessible from the game client.
begin;
create table if not exists kv.authority_transfer_backups (
 user_id uuid not null references auth.users(id) on delete cascade,
 migration_key text not null,
 legacy_data jsonb not null,
 legacy_updated_at timestamptz,
 previous_protected_state jsonb not null,
 previous_revision bigint not null,
 copied_at timestamptz not null default now(),
 primary key (user_id,migration_key)
);
alter table kv.authority_transfer_backups enable row level security;
revoke all on kv.authority_transfer_backups from public,anon,authenticated,service_role;
commit;
