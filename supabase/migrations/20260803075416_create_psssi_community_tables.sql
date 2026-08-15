
/*
# PSSSI Community App - Initial Schema

## Overview
Creates the full schema for Komunitas Kumpulan Marga Simanjuntak (PSSSI).

## New Tables

### anggota
Stores all member accounts (both admin and regular members).
- id: primary key
- username: unique login username
- password: bcrypt-hashed password (via pgcrypto)
- nama_kel: family/full name
- tarombo: clan position ('Hula-Hula' or 'Boru')
- simanjuntak: sub-clan ('Mardaup', 'Sitombuk', 'Hutabulu')
- nomor: member number (default 14)
- jumlah_anak: number of children
- alamat: address
- role: 'admin' or 'anggota'
- created_at: timestamp

### anak
Children detail per member.
- id: primary key
- anggota_id: FK to anggota
- anak_ke: child order number
- nama: child name
- tgl_lahir: date of birth
- jenis_kelamin: 'Laki-laki' or 'Perempuan'

### iuran
Monthly dues per member.
- id: primary key
- anggota_id: FK to anggota
- bulan: month name
- tahun: year
- jumlah: amount
- status: 'Lunas' or 'Belum Lunas'
- keterangan: notes

### jadwal_ibadah
Worship schedule.
- id: primary key
- tanggal: date
- waktu: time
- tempat: location
- tema: sermon theme
- pemimpin: worship leader
- keterangan: notes

### pengumuman
Community announcements.
- id: primary key
- judul: title
- isi: content
- tanggal_mulai: start date
- tanggal_selesai: optional end date
- prioritas: 'Normal', 'Penting', 'Mendesak'
- created_by: FK to anggota

## Security
- RLS enabled on all tables
- anon + authenticated roles can access all tables (custom auth, no Supabase Auth)
- Passwords hashed with pgcrypto blowfish

## Seed Data
- Admin account: username=adMin, password=me1r1n4***MBHS
*/

-- Enable pgcrypto for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =====================
-- TABLE: anggota
-- =====================
CREATE TABLE IF NOT EXISTS anggota (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text UNIQUE NOT NULL,
  password text NOT NULL,
  nama_kel text NOT NULL,
  tarombo text NOT NULL DEFAULT 'Hula-Hula' CHECK (tarombo IN ('Hula-Hula', 'Boru')),
  simanjuntak text NOT NULL DEFAULT 'Mardaup' CHECK (simanjuntak IN ('Mardaup', 'Sitombuk', 'Hutabulu')),
  nomor integer NOT NULL DEFAULT 14,
  jumlah_anak integer NOT NULL DEFAULT 0,
  alamat text,
  role text NOT NULL DEFAULT 'anggota' CHECK (role IN ('admin', 'anggota')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE anggota ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anggota_select" ON anggota;
CREATE POLICY "anggota_select" ON anggota FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anggota_insert" ON anggota;
CREATE POLICY "anggota_insert" ON anggota FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anggota_update" ON anggota;
CREATE POLICY "anggota_update" ON anggota FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anggota_delete" ON anggota;
CREATE POLICY "anggota_delete" ON anggota FOR DELETE
TO anon, authenticated USING (true);

-- =====================
-- TABLE: anak
-- =====================
CREATE TABLE IF NOT EXISTS anak (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  anggota_id uuid NOT NULL REFERENCES anggota(id) ON DELETE CASCADE,
  anak_ke integer NOT NULL,
  nama text NOT NULL,
  tgl_lahir date,
  jenis_kelamin text NOT NULL DEFAULT 'Laki-laki' CHECK (jenis_kelamin IN ('Laki-laki', 'Perempuan')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE anak ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anak_select" ON anak;
CREATE POLICY "anak_select" ON anak FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anak_insert" ON anak;
CREATE POLICY "anak_insert" ON anak FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anak_update" ON anak;
CREATE POLICY "anak_update" ON anak FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anak_delete" ON anak;
CREATE POLICY "anak_delete" ON anak FOR DELETE
TO anon, authenticated USING (true);

-- =====================
-- TABLE: iuran
-- =====================
CREATE TABLE IF NOT EXISTS iuran (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  anggota_id uuid NOT NULL REFERENCES anggota(id) ON DELETE CASCADE,
  bulan text NOT NULL,
  tahun integer NOT NULL,
  jumlah numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Belum Lunas' CHECK (status IN ('Lunas', 'Belum Lunas')),
  keterangan text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE iuran ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "iuran_select" ON iuran;
CREATE POLICY "iuran_select" ON iuran FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "iuran_insert" ON iuran;
CREATE POLICY "iuran_insert" ON iuran FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "iuran_update" ON iuran;
CREATE POLICY "iuran_update" ON iuran FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "iuran_delete" ON iuran;
CREATE POLICY "iuran_delete" ON iuran FOR DELETE
TO anon, authenticated USING (true);

-- =====================
-- TABLE: jadwal_ibadah
-- =====================
CREATE TABLE IF NOT EXISTS jadwal_ibadah (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tanggal date NOT NULL,
  waktu time NOT NULL,
  tempat text NOT NULL,
  tema text NOT NULL,
  pemimpin text NOT NULL,
  keterangan text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE jadwal_ibadah ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "jadwal_select" ON jadwal_ibadah;
CREATE POLICY "jadwal_select" ON jadwal_ibadah FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "jadwal_insert" ON jadwal_ibadah;
CREATE POLICY "jadwal_insert" ON jadwal_ibadah FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "jadwal_update" ON jadwal_ibadah;
CREATE POLICY "jadwal_update" ON jadwal_ibadah FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "jadwal_delete" ON jadwal_ibadah;
CREATE POLICY "jadwal_delete" ON jadwal_ibadah FOR DELETE
TO anon, authenticated USING (true);

-- =====================
-- TABLE: pengumuman
-- =====================
CREATE TABLE IF NOT EXISTS pengumuman (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  judul text NOT NULL,
  isi text NOT NULL,
  tanggal_mulai date NOT NULL DEFAULT CURRENT_DATE,
  tanggal_selesai date,
  prioritas text NOT NULL DEFAULT 'Normal' CHECK (prioritas IN ('Normal', 'Penting', 'Mendesak')),
  created_by uuid REFERENCES anggota(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE pengumuman ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "pengumuman_select" ON pengumuman;
CREATE POLICY "pengumuman_select" ON pengumuman FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "pengumuman_insert" ON pengumuman;
CREATE POLICY "pengumuman_insert" ON pengumuman FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "pengumuman_update" ON pengumuman;
CREATE POLICY "pengumuman_update" ON pengumuman FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "pengumuman_delete" ON pengumuman;
CREATE POLICY "pengumuman_delete" ON pengumuman FOR DELETE
TO anon, authenticated USING (true);

-- =====================
-- FUNCTION: verify_login
-- Returns anggota row (without password) if credentials match
-- =====================
CREATE OR REPLACE FUNCTION verify_login(p_username text, p_password text)
RETURNS TABLE (
  id uuid,
  username text,
  nama_kel text,
  tarombo text,
  simanjuntak text,
  nomor integer,
  jumlah_anak integer,
  alamat text,
  role text,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    a.id, a.username, a.nama_kel, a.tarombo,
    a.simanjuntak, a.nomor, a.jumlah_anak, a.alamat,
    a.role, a.created_at
  FROM anggota a
  WHERE a.username = p_username
    AND a.password = crypt(p_password, a.password);
END;
$$;

GRANT EXECUTE ON FUNCTION verify_login(text, text) TO anon, authenticated;

-- =====================
-- SEED: Admin account
-- =====================
INSERT INTO anggota (username, password, nama_kel, tarombo, simanjuntak, nomor, jumlah_anak, alamat, role)
VALUES (
  'adMin',
  crypt('me1r1n4***MBHS', gen_salt('bf')),
  'Administrator PSSSI',
  'Hula-Hula',
  'Mardaup',
  14,
  0,
  'Kantor PSSSI',
  'admin'
)
ON CONFLICT (username) DO NOTHING;
