# SQL installation

These files are the complete SQL setup for a **new, empty Saturnium database**. They replace the old migration chain; do not run the old migration files from previous versions.

## Install

1. Create an empty PostgreSQL database named `saturnium` (or choose another name and use the same name in `backend/.env`).
2. From the repository root, run:

   ```sh
   psql -v ON_ERROR_STOP=1 -U your_postgres_user -d saturnium -f sql-files/00_schema.sql
   psql -v ON_ERROR_STOP=1 -U your_postgres_user -d saturnium -f sql-files/01_seed.sql
   psql -U your_postgres_user -d saturnium -f sql-files/02_verify.sql
   ```

`00_schema.sql` creates the complete application schema, including the `system_sender` notification field and contribution tables. `01_seed.sql` loads the demo accounts and related example data. `02_verify.sql` reports row counts for every table and checks the core relationships. The installer intentionally does not drop tables. Use a fresh database so it cannot overwrite existing project data. For an older Saturnium database that already has the core tables, use `03_repair_existing_contributions.sql` instead of the fresh-install scripts; it adds the missing contribution fields and notification constraint without deleting existing rows. Back up first.

## Demo login

The seeded demo accounts use the password `password`. For example, log in with `carlos.planet@gmail.com` and that password. This shared password is only for local coursework demonstrations. Expired seed sessions are intentionally unusable; sign in to receive a real session cookie.

All discovery sample rows use image IDs 4–23 to correspond with the included image files. Simulated contribution rows and notifications are sample records; the application does not process real payments.

