DROP TABLE IF EXISTS public.DISCOVERY_COMMENT, public.APP_SESSION, public.DISCOVERY, public.APP_ADMIN, public.PLANET;

-- ************************************** public.PLANET
CREATE TABLE public.PLANET
(
 unique_planetname text NOT NULL,
 planet_name       varchar(100) NOT NULL,
 planet_email      text NOT NULL,
 password_hash     VARCHAR(255) NOT NULL,
 user_icon         text NULL,
 CONSTRAINT PK_PLANET PRIMARY KEY ( unique_planetname ),
 CONSTRAINT UNIQUE_EMAIL UNIQUE ( planet_email ),
 CONSTRAINT CK_PLANET_ICON_IDENTIFIER CHECK ( user_icon IS NULL OR user_icon = unique_planetname )
);

-- ************************************** public.APP_ADMIN
CREATE TABLE public.APP_ADMIN
(
 admin_id                   text NOT NULL,
 admin_canManagePlanets     bool NULL DEFAULT FALSE,
 admin_canManageDiscoveries bool NULL DEFAULT FALSE,
 CONSTRAINT PK_APP_ADMIN PRIMARY KEY ( admin_id ),
 CONSTRAINT AK1_APP_ADMIN UNIQUE ( admin_id ),
 CONSTRAINT FK_PLANET_IN_APP_ADMIN FOREIGN KEY ( admin_id )
     REFERENCES public.PLANET ( unique_planetname ) ON DELETE CASCADE
);

-- ************************************** public.APP_SESSION
CREATE TABLE public.APP_SESSION
(
 token_hash text NOT NULL,
 planet_id  text NOT NULL,
 expires_at timestamptz NOT NULL,
 CONSTRAINT PK_APP_SESSION PRIMARY KEY ( token_hash ),
 CONSTRAINT FK_PLANET_IN_APP_SESSION FOREIGN KEY ( planet_id )
     REFERENCES public.PLANET ( unique_planetname ) ON DELETE CASCADE
);

-- ************************************** public.DISCOVERY
CREATE TABLE public.DISCOVERY
(
 discovery_id integer NOT NULL,
 planet_id    text NULL,
 img_id       serial NOT NULL,
 caption      text NOT NULL,
 CONSTRAINT PK_DISCOVERY PRIMARY KEY ( discovery_id ),
 CONSTRAINT AK1_DISCOVERY UNIQUE ( img_id ),
 CONSTRAINT FK_PLANET_IN_DISCOVERY FOREIGN KEY ( planet_id ) REFERENCES public.PLANET ( unique_planetname )
);

-- ************************************** public.DISCOVERY_COMMENT
CREATE TABLE public.DISCOVERY_COMMENT
(
 comment_id   bigserial NOT NULL,
 discovery_id integer NOT NULL,
 planet_id    text NOT NULL,
 comment_text varchar(2000) NOT NULL,
 created_at   timestamptz NOT NULL DEFAULT NOW(),
 CONSTRAINT PK_DISCOVERY_COMMENT PRIMARY KEY ( comment_id ),
 CONSTRAINT CK_DISCOVERY_COMMENT_TEXT CHECK ( length(btrim(comment_text)) > 0 ),
 CONSTRAINT FK_DISCOVERY_COMMENT_DISCOVERY FOREIGN KEY ( discovery_id )
     REFERENCES public.DISCOVERY ( discovery_id ) ON DELETE CASCADE,
 CONSTRAINT FK_DISCOVERY_COMMENT_PLANET FOREIGN KEY ( planet_id )
     REFERENCES public.PLANET ( unique_planetname ) ON DELETE CASCADE
);

CREATE INDEX IX_DISCOVERY_COMMENT_DISCOVERY_CREATED
    ON public.DISCOVERY_COMMENT ( discovery_id, created_at, comment_id );
