<p align="center">
  <img src="references/saturnium-brand.png" alt="Saturnium brand" width="320">
</p>

<h1 align="center">Saturnium</h1>

<p align="center">A space-themed social network for sharing discoveries about the universe.</p>

## About

Saturnium is a client/server web application built with Node.js, Express, and PostgreSQL. People create an account, sign in, explore a shared feed of space discoveries, and manage their profile. Authorized administrators can manage discoveries and user planets. The project uses separate routers and controllers, browser pages built with HTML, CSS, and JavaScript, and PostgreSQL for persistent data.

## Main features

- Account registration, login, and logout using an HTTP-only session cookie.
- A universe feed for reading discoveries and interacting with posts.
- Discovery management, including image uploads, captions, and comments.
- Profile and account settings, including a profile icon.
- Separate administrative permissions for managing discoveries and planets.
- Access checks for protected pages and API endpoints.

Payment processing is outside the project scope; the assignment says payment systems do not need to be implemented.

## Pages

The frontend is split into linked pages, each with its own HTML, CSS, and JavaScript where needed:

| Page | Purpose |
| --- | --- |
| `frontend/landing/landing.html` | Public introduction and entry point |
| `frontend/signup/signup.html` | Create an account |
| `frontend/login/login.html` | Sign in |
| `frontend/universe/universe.html` | Browse the discoveries feed |
| `frontend/discovery/discovery.html` | Manage discoveries and comments (permission required) |
| `frontend/planet/planet.html` | Manage planet accounts and permissions (permission required) |
| `frontend/profile/profile.html` | View and edit a profile |
| `frontend/settings/settings.html` | Account settings |

Shared navigation is implemented in `frontend/menu/`. The assignment requires semantic HTML5 elements (`header`, `nav`, `main`, `section`, `footer`, and `aside`) and external CSS. The pages use semantic elements and separate stylesheets; confirm each required element is present where expected before the technical review. The site footer should show the student's full name, class, and year.

## Architecture

```text
Browser (HTML / CSS / JavaScript)
        │ HTTP requests and session cookie
        ▼
Express server (backend/server.js)
        ├── Routers (backend/routes/) map endpoints
        ├── Middleware checks authentication and permissions
        ├── Controllers (backend/controllers/) implement application logic
        └── Database module (backend/database.js)
                    │ PostgreSQL
                    ▼
          PLANET, APP_ADMIN, APP_SESSION,
          DISCOVERY, DISCOVERY_COMMENT
```

The server exposes `/auth`, `/profiles`, `/planets`, `/discoveries`, and `/admin` endpoints. Routers connect HTTP methods and paths to controller functions. Controllers validate requests and perform database operations. The authentication middleware reads the browser's session cookie and checks the stored session before protected actions.

## Database

The schema and sample data are in `sql-files/`. `sql-files/create.sql` creates the tables and their primary key, foreign key, uniqueness, and validation constraints. `sql-files/insert.sql` provides sample planets, admin permissions, and discoveries. The authentication migration is for an existing database; it adds password and profile-icon fields and creates the session table without dropping existing planet data.

```mermaid
erDiagram
    PLANET ||--o| APP_ADMIN : "has permissions"
    PLANET ||--o{ DISCOVERY : "publishes"
    PLANET ||--o{ APP_SESSION : "has sessions"
    PLANET ||--o{ DISCOVERY_COMMENT : "writes"
    DISCOVERY ||--o{ DISCOVERY_COMMENT : "has comments"

    PLANET {
        text unique_planetname PK
        varchar planet_name
        text planet_email UK
        varchar password_hash
        text user_icon
    }
    APP_ADMIN {
        text admin_id PK, FK
        bool admin_canManagePlanets
        bool admin_canManageDiscoveries
    }
    APP_SESSION {
        text token_hash PK
        text planet_id FK
        timestamptz expires_at
    }
    DISCOVERY {
        integer discovery_id PK
        text planet_id FK
        serial img_id UK
        text caption
    }
    DISCOVERY_COMMENT {
        bigint comment_id PK
        integer discovery_id FK
        text planet_id FK
        varchar comment_text
        timestamptz created_at
    }
```

`PLANET` is the account table. `DISCOVERY` belongs to a planet, and each discovery can have multiple comments. `APP_ADMIN.admin_id` is both its primary key and a foreign key to `PLANET`, so a planet can have at most one permission record. Session records also belong to a planet. Discovery image files are uploaded to the local `images/` directory; profile icons are stored in `user_icons/`.

## Requirements and project notes

This repository documents the fourth-bimester assignment, which calls for a working client/server MVC-style application, PostgreSQL integration, at least four linked HTML pages, image-capable CRUD, a relational schema, a SQL schema and seed data, GitHub documentation, and a technical explanation of the request/response flow.

The submitted schema currently has five related tables. `insert.sql` seeds 20 `PLANET`, 16 `APP_ADMIN`, and 20 `DISCOVERY` records; it does not currently seed 10 rows in every table, and it does not include an independent table with no relationship. `APP_SESSION` and `DISCOVERY_COMMENT` are created by the schema but have no sample rows in the seed file. If the teacher checks those two data-model requirements literally, update the schema and seed data before submission. The footer requirement (student's full name, class, and year), repository naming format, and adding `rjhalmeman@gmail.com` as a GitHub collaborator must also be confirmed in the actual pages/repository settings; they cannot be completed by this README alone. The assignment deadline is November 25, 2026 at 23:59, and the repository link is submitted through the [official form](https://forms.gle/TYXB1qsmaCk3e2nq5).

## Requirements

- Node.js and npm
- PostgreSQL
- A database created for Saturnium

## Run locally

1. Create a PostgreSQL database.
2. Create `backend/.env` with the connection settings:

   ```env
   DB_HOST=localhost
   DB_PORT=5432
   DB_USER=your_postgres_user
   DB_PASSWORD=your_postgres_password
   DB_NAME=saturnium
   ```

3. From the project root, create the schema and load sample records:

   ```sh
   psql -U your_postgres_user -d saturnium -f sql-files/create.sql
   psql -U your_postgres_user -d saturnium -f sql-files/insert.sql
   ```

   `create.sql` drops and recreates the project tables, so use it only when setting up a fresh database. For an existing database, use `sql-files/authentication-migration.sql` as appropriate; it preserves planet records. If you also need sample records in an existing database, check for duplicates before re-running `insert.sql`.

4. Install the Node.js dependencies and start the server:

   ```sh
   npm install
   npm start
   ```

   For development with automatic restarts, use `npm run dev`.

5. Open `http://localhost:3001/login/login.html` to sign in. The sample accounts in `sql-files/insert.sql` use the demo password `password`. Use these accounts only in a local development database.

The frontend can also be served with VS Code Live Server after the API is running. Use a `localhost` or `127.0.0.1` address so the API's development CORS configuration accepts it and the browser can send session cookies.

## Sample account and password setup

The seed file contains sample accounts whose bcrypt hashes use the password `password`. To set a password for an existing account that has none, run:

```sh
node backend/scripts/set-password.js
```

Follow the prompts to enter the account email and password. Do not commit `.env` files or real passwords.

## Project layout

```text
backend/
  controllers/       Request handling and application logic
  middleware/        Authentication and access checks
  routes/            API endpoint definitions
  scripts/           Account and icon migration utilities
  database.js        PostgreSQL connection and query helper
  server.js          Express app and static frontend server
frontend/
  discovery/         Discovery management page
  landing/           Public landing page
  login/             Sign-in page
  menu/              Shared navigation
  planet/            Planet and permission management
  profile/           Profile page
  settings/          Account settings
  signup/            Registration page
  universe/          Discoveries feed
images/              Discovery image uploads and shared images
references/          Design references and brand image
sql-files/           Schema, seed data, and migrations
user_icons/          Uploaded profile icons
```

## GitHub submission checklist

- Use the assignment's repository naming format: `NomeDoAluno_3bim_NomeProjeto` (confirm the required name with the teacher, since this project is for the fourth bimester).
- Add `rjhalmeman@gmail.com` as a repository collaborator.
- Keep `.env` and `node_modules/` out of version control; both are listed in `.gitignore`.
- Submit the repository link through the official form linked in the assignment.
- Confirm the footer shows the student's full name, class, and year.

## Technical presentation

Be ready to explain the source code, the role of routers and controllers, how the browser sends a request and receives a response, how the session cookie identifies a signed-in user, how permissions restrict administrative actions, and how SQL queries read or change related records. The assignment also includes a live change or SQL query during the technical review.
