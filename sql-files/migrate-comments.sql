CREATE TABLE IF NOT EXISTS public.DISCOVERY_COMMENT
(
 comment_id   bigserial PRIMARY KEY,
 discovery_id integer NOT NULL REFERENCES public.DISCOVERY ( discovery_id ) ON DELETE CASCADE,
 planet_id    text NOT NULL REFERENCES public.PLANET ( unique_planetname ) ON DELETE CASCADE,
 comment_text varchar(2000) NOT NULL CHECK ( length(btrim(comment_text)) > 0 ),
 created_at   timestamptz NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS IX_DISCOVERY_COMMENT_DISCOVERY_CREATED
    ON public.DISCOVERY_COMMENT ( discovery_id, created_at, comment_id );
