/*
# Buat tabel konfigurasi

1. Tabel Baru
   - `konfigurasi`
     - `id` (uuid, primary key)
     - `kunci` (text, unique) — nama setting, misal 'iuran_per_bulan'
     - `nilai` (text) — nilai setting dalam bentuk teks
     - `keterangan` (text) — deskripsi singkat setting
     - `updated_at` (timestamptz) — kapan terakhir diubah
     - `updated_by` (text) — username yang mengubah

2. Data Awal
   - Satu baris default: iuran_per_bulan = 50000

3. Keamanan
   - RLS diaktifkan
   - anon & authenticated boleh SELECT (baca)
   - Hanya authenticated yang boleh UPDATE (tidak ada insert/delete dari client)
*/

CREATE TABLE IF NOT EXISTS konfigurasi (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kunci      text UNIQUE NOT NULL,
  nilai      text NOT NULL DEFAULT '',
  keterangan text NOT NULL DEFAULT '',
  updated_at timestamptz DEFAULT now(),
  updated_by text DEFAULT ''
);

ALTER TABLE konfigurasi ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "konfigurasi_select" ON konfigurasi;
CREATE POLICY "konfigurasi_select" ON konfigurasi FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "konfigurasi_update" ON konfigurasi;
CREATE POLICY "konfigurasi_update" ON konfigurasi FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);

-- Seed default iuran per bulan jika belum ada
INSERT INTO konfigurasi (kunci, nilai, keterangan)
VALUES ('iuran_per_bulan', '50000', 'Besaran iuran bulanan per anggota dalam rupiah')
ON CONFLICT (kunci) DO NOTHING;
