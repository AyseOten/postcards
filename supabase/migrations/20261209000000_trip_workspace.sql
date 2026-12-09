-- Phase 3.5 trip workspace (docs/specs/phase-3-5-trip-workspace.md §4): the preparation
-- checklist and the reservations travel with the trip. Documents never leave the device, so
-- nothing here holds files. Row Level Security on public.trips already limits rows to their owner.
alter table public.trips
  add column if not exists checklist jsonb not null default '[]'
    check (jsonb_typeof(checklist) = 'array' and jsonb_array_length(checklist) <= 60),
  add column if not exists reservations jsonb not null default '[]'
    check (jsonb_typeof(reservations) = 'array' and jsonb_array_length(reservations) <= 40);
