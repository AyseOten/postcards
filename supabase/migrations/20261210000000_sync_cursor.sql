-- Postcards: the pull cursor for ongoing sync (Phase 4 sync spec §4, ADR 0034).
-- updated_at stays the record's own time (set by the device, it decides conflicts); synced_at is
-- set here, by the server, whenever a row is written, so devices ask only for rows written after
-- their last pull. Safe to run more than once. RLS policies are unchanged: rows stay per user.

create or replace function public.set_synced_at () returns trigger language plpgsql
set
  search_path = '' as $$
begin
  new.synced_at := now();
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array['country_marks', 'ratings', 'travel_lists', 'memories', 'trips'] loop
    execute format(
      'alter table public.%I add column if not exists synced_at timestamptz not null default now()',
      t
    );
    execute format(
      'create index if not exists %I on public.%I (user_id, synced_at)',
      t || '_synced_at_idx',
      t
    );
    execute format('drop trigger if exists set_synced_at on public.%I', t);
    execute format(
      'create trigger set_synced_at before insert or update on public.%I '
      'for each row execute function public.set_synced_at()',
      t
    );
  end loop;
end;
$$;
