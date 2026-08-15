/*
# Fix kolom lama iuran — jadikan nullable

Kolom bulan, tahun, status, keterangan masih ada dengan constraint NOT NULL
dari schema lama. Insert baru tidak mengisi kolom-kolom itu sehingga error.
Solusi: jadikan semua kolom lama nullable agar tidak menghalangi insert.
*/

ALTER TABLE iuran
  ALTER COLUMN bulan    DROP NOT NULL,
  ALTER COLUMN tahun    DROP NOT NULL,
  ALTER COLUMN status   DROP NOT NULL;
