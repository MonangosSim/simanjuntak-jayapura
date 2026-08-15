
/*
# Fix verify_login function - correct search_path for pgcrypto

## Changes
Updates the verify_login function to use extensions.crypt so that
password comparison works correctly in Supabase hosted environment.
Also re-seeds the admin account with the correct password.
*/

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
SET search_path = public, extensions
AS $$
BEGIN
  RETURN QUERY
  SELECT
    a.id, a.username, a.nama_kel, a.tarombo,
    a.simanjuntak, a.nomor, a.jumlah_anak, a.alamat,
    a.role, a.created_at
  FROM anggota a
  WHERE a.username = p_username
    AND a.password = extensions.crypt(p_password, a.password);
END;
$$;

GRANT EXECUTE ON FUNCTION verify_login(text, text) TO anon, authenticated;

-- Re-seed admin account with new password (trigger will hash it)
INSERT INTO anggota (username, password, nama_kel, tarombo, simanjuntak, nomor, jumlah_anak, alamat, role)
VALUES (
  'adMin',
  'me1r1n4&&&MBHS',
  'Administrator PSSSI',
  'Hula-Hula',
  'Mardaup',
  14,
  0,
  'Kantor PSSSI',
  'admin'
)
ON CONFLICT (username) DO UPDATE SET password = EXCLUDED.password;
