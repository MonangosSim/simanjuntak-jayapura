
/*
# Add password hashing trigger for anggota table

## Changes
Adds a trigger function that automatically hashes plain-text passwords
using pgcrypto blowfish (bf) when a new anggota row is inserted
or when the password field is updated to a non-hashed value.

This ensures passwords stored via the frontend are always hashed,
while the verify_login function (using crypt comparison) continues to work.
*/

CREATE OR REPLACE FUNCTION hash_anggota_password()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only hash if the password doesn't look like a bcrypt hash already
  IF NEW.password IS NOT NULL AND NEW.password NOT LIKE '$2%' THEN
    NEW.password := crypt(NEW.password, gen_salt('bf'));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_hash_anggota_password ON anggota;
CREATE TRIGGER trg_hash_anggota_password
  BEFORE INSERT OR UPDATE OF password
  ON anggota
  FOR EACH ROW
  EXECUTE FUNCTION hash_anggota_password();
