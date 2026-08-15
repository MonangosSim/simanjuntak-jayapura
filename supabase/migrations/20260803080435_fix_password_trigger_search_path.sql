
/*
# Fix password hashing trigger - correct search_path for pgcrypto

## Changes
Updates the hash_anggota_password trigger function to include the
extensions schema in its search_path, so pgcrypto functions (crypt,
gen_salt) are found correctly in the Supabase hosted environment.
*/

CREATE OR REPLACE FUNCTION hash_anggota_password()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  IF NEW.password IS NOT NULL AND NEW.password NOT LIKE '$2%' THEN
    NEW.password := extensions.crypt(NEW.password, extensions.gen_salt('bf'));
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
