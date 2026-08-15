/*
# Redesign tabel iuran

Mengganti struktur tabel iuran dari model per-bulan menjadi model transaksi pembayaran:
- Hapus kolom: bulan, tahun, status, keterangan
- Tambah kolom: no_anggota (nomor urut anggota), tgl_bayar (tanggal bayar), awal_periode (bulan+tahun awal periode coverage)
- jumlah tetap ada (jumlah rupiah yang dibayar)
- Sistem menghitung bulan yang tercover dari: jumlah / iuran_per_bulan

1. Kolom Baru
   - `no_anggota` (integer) — nomor anggota (redundan untuk kemudahan tampilan)
   - `tgl_bayar` (date) — tanggal pembayaran dilakukan
   - `awal_periode` (date) — tanggal awal periode (hanya bulan+tahun yang dipakai, set ke hari ke-1)

2. Kolom Dihapus
   - bulan, tahun, status, keterangan (tidak diperlukan di model baru)

3. Keamanan
   - RLS tetap aktif dengan policy yang sama
*/

-- Tambah kolom baru
ALTER TABLE iuran
  ADD COLUMN IF NOT EXISTS no_anggota integer,
  ADD COLUMN IF NOT EXISTS tgl_bayar date,
  ADD COLUMN IF NOT EXISTS awal_periode date;

-- Set nilai default agar data lama tidak null (set ke today / januari tahun lama)
UPDATE iuran
SET
  tgl_bayar    = COALESCE(tgl_bayar, created_at::date),
  awal_periode = COALESCE(awal_periode,
    make_date(
      COALESCE(tahun, EXTRACT(year FROM created_at)::int),
      CASE bulan
        WHEN 'Januari'   THEN 1  WHEN 'Februari'  THEN 2  WHEN 'Maret'     THEN 3
        WHEN 'April'     THEN 4  WHEN 'Mei'        THEN 5  WHEN 'Juni'      THEN 6
        WHEN 'Juli'      THEN 7  WHEN 'Agustus'   THEN 8  WHEN 'September' THEN 9
        WHEN 'Oktober'   THEN 10 WHEN 'November'  THEN 11 WHEN 'Desember'  THEN 12
        ELSE 1
      END,
      1
    )
  ),
  no_anggota = COALESCE(no_anggota,
    (SELECT a.nomor FROM anggota a WHERE a.id = iuran.anggota_id)
  );
