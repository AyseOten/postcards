-- Memories are written in trips (2026-12-10, the product owner's decision): each new memory keeps
-- the id of the trip it was written in, and is deleted with it. Older memories have no trip and
-- are matched to one by their date. No foreign key: a memory may arrive on another device before
-- its trip, and deletions travel as tombstones (ADR 0034). Row Level Security already limits
-- rows to their owner. Safe to run twice.
alter table public.memories
  add column if not exists trip_id text
    check (trip_id is null or char_length(trip_id) between 1 and 64);
