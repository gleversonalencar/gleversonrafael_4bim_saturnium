-- Run this once on an existing Saturnium database.
-- This keeps existing planet records; their password_hash stays NULL until
-- you set passwords with `node backend/scripts/set-password.js`.

ALTER TABLE public.planet
    ADD COLUMN IF NOT EXISTS password_hash varchar(255);

ALTER TABLE public.planet
    ADD COLUMN IF NOT EXISTS user_icon text;

CREATE TABLE IF NOT EXISTS public.app_session
(
    token_hash text PRIMARY KEY,
    planet_id text NOT NULL REFERENCES public.planet (unique_planetname) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL
);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'fk_planet_in_app_admin'
    ) THEN
        ALTER TABLE public.app_admin
            ADD CONSTRAINT fk_planet_in_app_admin
            FOREIGN KEY (admin_id)
            REFERENCES public.planet (unique_planetname)
            ON DELETE CASCADE;
    END IF;
END;
$$;

