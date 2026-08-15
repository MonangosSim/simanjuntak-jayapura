/*
# Add latitude & longitude columns to anggota table

1. Modified Tables
- `anggota`
  - `latitude` (double precision, nullable) — Lintang (latitude) dari Google Maps
  - `longitude` (double precision, nullable) — Bujur (longitude) dari Google Maps

2. Notes
- Both columns are nullable so existing rows are unaffected.
- No RLS policy changes needed — existing policies already cover the new columns.
*/

ALTER TABLE anggota
  ADD COLUMN IF NOT EXISTS latitude double precision,
  ADD COLUMN IF NOT EXISTS longitude double precision;
