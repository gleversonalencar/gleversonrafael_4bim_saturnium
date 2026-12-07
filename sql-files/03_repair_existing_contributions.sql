-- Non-destructive repair for an existing pre-contribution Saturnium database.
-- Back up the database before applying any schema change.
BEGIN;

CREATE TABLE IF NOT EXISTS public.discovery_contribution (
    contribution_id bigserial PRIMARY KEY,
    discovery_id integer NOT NULL REFERENCES public.discovery(discovery_id) ON DELETE CASCADE,
    contributor_id text NOT NULL REFERENCES public.planet(unique_planetname) ON DELETE CASCADE,
    recipient_id text NOT NULL REFERENCES public.planet(unique_planetname) ON DELETE CASCADE,
    amount numeric(12,2) NOT NULL CHECK (amount > 0),
    message_text varchar(500) NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.app_notification
    ADD COLUMN IF NOT EXISTS project_id bigint NULL REFERENCES public.project(project_id) ON DELETE CASCADE;
ALTER TABLE public.app_notification
    ADD COLUMN IF NOT EXISTS contribution_id bigint NULL REFERENCES public.discovery_contribution(contribution_id) ON DELETE CASCADE;
ALTER TABLE public.app_notification
    ADD COLUMN IF NOT EXISTS system_sender boolean NOT NULL DEFAULT false;

ALTER TABLE public.app_notification
    DROP CONSTRAINT IF EXISTS app_notification_notification_type_check;
ALTER TABLE public.app_notification
    ADD CONSTRAINT app_notification_notification_type_check
    CHECK (notification_type IN ('follow','planet_like','discovery_like','comment','discovery_post','project_post','message','contribution'));

CREATE INDEX IF NOT EXISTS ix_app_notification_recipient
    ON public.app_notification(recipient_id,created_at DESC);

COMMIT;
