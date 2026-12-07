<p align="center">
  <img src="references/saturnium-brand.png" alt="Saturnium brand" width="300">
</p>

<h1 align="center">Saturnium</h1>

<p align="center"><strong>A space-themed social platform for sharing discoveries, forming research communities, and exploring the universe.</strong></p>

<p align="center">Node.js · Express · PostgreSQL · HTML · CSS · JavaScript</p>

## Project overview

Saturnium is a full-stack, client/server web application built around a fictional universe of planets, discoveries, projects, and galaxies. A planet represents a user account. Users can publish image-backed discoveries, comment and give incentives to discoveries, follow planets, projects, and galaxies, find content through Travel search, and communicate in direct text conversations. Public galaxies group members, systems, projects, and discoveries into communities.

The application also provides role-protected CRUD interfaces for administrative work. Simulated contributions demonstrate a payment flow and create notifications, but no real money is processed and no payment provider is connected.

## Capabilities

- Account registration, login, logout, and protected routes using an HTTP-only session cookie.
- Discovery feed with image display, comments, incentives, project and galaxy links, and contribution simulation.
- Planet profiles with discovery, project, and public-galaxy views; follow and follower lists.
- Travel search across discovery captions, planets, and projects with progressive result loading.
- Project creation, membership, discovery associations, image assets, and project-follow notifications.
- Public and private galaxies, membership, systems, linked projects and discoveries, and galaxy-follow notifications.
- Direct text conversations between two planets. The Communications page refreshes the active thread periodically so new messages appear without a page reload. Attachments, emoji, voice, and video are outside the current scope.
- Notifications for followed content and simulated contributions, including removal of individual notifications.
- Separate administrative permissions and CRUD pages for planets, discoveries, projects, and galaxies.

## Application pages

The frontend pages live in `frontend/`. Most authenticated screens share the navigation loaded from `frontend/menu/`.

| Page | Route | What it does |
| --- | --- | --- |
| Landing | `frontend/landing/landing.html` | Introduces Saturnium and links to account entry. |
| Sign up | `frontend/signup/signup.html` | Creates a planet account. |
| Login | `frontend/login/login.html` | Starts a session. Password recovery by email is not included. |
| Universe | `frontend/universe/universe.html` | Shows the discovery feed and its interactions. |
| Travel | `frontend/travel/travel.html` | Searches discovery captions, planets, and projects. |
| Planet profile | `frontend/profile/profile.html` | Shows a planet’s profile, discoveries, projects, public galaxies, and follow controls. |
| Communications | `frontend/social/social.html` | Lists conversations and displays the selected direct text conversation. |
| All projects | `frontend/projects/projects.html` | Browses public projects. |
| My projects | `frontend/projects/my-projects.html` | Finds and manages projects the current planet owns or joined. |
| Project detail | `frontend/projects/project.html` | Shows project information, members, discoveries, follow state, and communication entry points. |
| Manage projects | `frontend/projects/admin.html` | Permission-protected project CRUD. |
| All galaxies | `frontend/galaxies/browse.html` | Finds public galaxies. |
| My galaxies | `frontend/galaxies/my-galaxies.html` | Lists galaxies the current planet owns or joined. |
| Galaxy detail and systems | `frontend/galaxies/view.html`, `frontend/galaxies/galaxy-content.html`, `frontend/galaxies/system.html` | Shows galaxy members, systems, and associated content. |
| Manage galaxies | `frontend/galaxies/admin.html` | Permission-protected galaxy CRUD. |
| Manage discoveries | `frontend/discovery/discovery.html` | Permission-protected discovery CRUD. |
| Manage planets | `frontend/planet/planet.html` | Permission-protected planet and permission management. |
| Admin panel | `frontend/admin/panel.html` | Administrative navigation based on the signed-in permissions. |
| Settings | `frontend/settings/settings.html` | Updates account details and profile icon, and signs out. |

### Interface references

The repository contains design wireframes under `wireframes/`. They are design references, not screenshots captured from the running application. Capture and add current application screenshots after setting up the database and running the server if the portfolio or assessment needs runtime evidence.

<details>
<summary>Available wireframes</summary>

| Reference | Preview |
| --- | --- |
| Landing | ![Landing wireframe](wireframes/1-page-landing.png) |
| Universe | ![Universe wireframe](wireframes/2-page-universe.png) |
| Projects | ![Projects wireframe](wireframes/003-projects.png) |
| My projects | ![My projects wireframe](wireframes/004-my-projects.png) |
| Project background | ![Project background wireframe](wireframes/005-projects-background.png) |
| Admin panel | ![Admin panel wireframe](wireframes/006-admin-panel.png) |
| Galaxies | ![Galaxies wireframe](wireframes/007-galaxies.png) |
| Browse galaxies | ![Browse galaxies wireframe](wireframes/008-all-galaxies.png) |
| Galaxy browsing | ![Galaxy browsing wireframe](wireframes/009-browsing-galaxies.png) |
| Selected galaxy | ![Selected galaxy wireframe](wireframes/010-selected-galaxy.png) |
| Selected system | ![Selected system wireframe](wireframes/011-selected-system.png) |
| Galaxy redesign | ![Galaxy redesign wireframe](wireframes/012-galaxy-remake.png) |
| Travel search | ![Travel search wireframe](wireframes/013-travel.png) |
| Travel visual style | ![Travel style wireframe](wireframes/014-travel-style.png) |

</details>

## Architecture

```mermaid
flowchart LR
    Browser[HTML, CSS, and browser JavaScript] -->|HTTP and session cookie| Express[Express application]
    Express --> Router[Routers map API endpoints]
    Router --> Middleware[Authentication and permission middleware]
    Middleware --> Controller[Controllers validate and apply business rules]
    Controller --> Database[PostgreSQL query pool]
    Controller --> Files[Local image directories]
    Express --> Static[Static frontend and image delivery]
```

The backend follows a route/controller organization inspired by MVC. `backend/server.js` configures Express, middleware, static delivery, and route mounts. Files under `backend/routes/` map HTTP methods and paths to controller functions. `backend/controllers/` contains request validation and application operations. `backend/middleware/authentication.js` checks the signed-in planet and administrative permissions. `backend/database.js` loads `backend/.env` and creates the PostgreSQL pool.

A typical request follows this path:

1. Browser JavaScript calls `window.saturniumFetch()` from `frontend/api-config.js`.
2. The API request includes the HTTP-only session cookie (`credentials: include`).
3. Express routes the request and authentication middleware checks the session record.
4. The controller validates input, applies access rules, and runs parameterized SQL. Related writes use a transaction where needed.
5. The controller returns JSON; the page updates its visible state.

## Data model

The SQL installer is in `sql-files/`. It creates all tables used by the current application and loads sample records. `app_setting` is an independent configuration/metadata entity. `app_admin.admin_id` is both a primary key and a foreign key to `planet`, modeling an optional one-to-one permission record. A planet owns many discoveries, and a discovery has many comments, providing one-to-many relationships. The remaining tables model follows, memberships, associations, conversations, messages, contributions, and notifications.

```mermaid
erDiagram
    PLANET ||--o| APP_ADMIN : permissions
    PLANET ||--o{ APP_SESSION : sessions
    PLANET ||--o{ DISCOVERY : publishes
    PLANET ||--o{ DISCOVERY_COMMENT : writes
    DISCOVERY ||--o{ DISCOVERY_COMMENT : receives
    PLANET ||--o{ PROJECT : owns
    PROJECT ||--o{ PROJECT_MEMBER : includes
    PROJECT ||--o{ PROJECT_DISCOVERY : links
    DISCOVERY ||--o{ PROJECT_DISCOVERY : appears_in
    PLANET ||--o{ GALAXY : owns
    GALAXY ||--o{ GALAXY_MEMBER : includes
    GALAXY ||--o{ GALAXY_SYSTEM : contains
    GALAXY_SYSTEM ||--o{ GALAXY_SYSTEM_MEMBER : includes
    GALAXY ||--o{ GALAXY_PROJECT : links
    PROJECT ||--o{ GALAXY_PROJECT : appears_in
    GALAXY ||--o{ GALAXY_DISCOVERY : links
    DISCOVERY ||--o{ GALAXY_DISCOVERY : appears_in
    PLANET ||--o{ PLANET_FOLLOW : follows
    PROJECT ||--o{ PROJECT_FOLLOW : followed_by
    GALAXY ||--o{ GALAXY_FOLLOW : followed_by
    DISCOVERY ||--o{ DISCOVERY_LIKE : receives
    PLANET ||--o{ DIRECT_CONVERSATION_MEMBER : joins
    DIRECT_CONVERSATION ||--o{ DIRECT_CONVERSATION_MEMBER : has
    DIRECT_CONVERSATION ||--o{ DIRECT_MESSAGE : contains
    DISCOVERY ||--o{ DISCOVERY_CONTRIBUTION : receives
    PLANET ||--o{ APP_NOTIFICATION : receives
    APP_SETTING {
        varchar setting_key PK
        text setting_value
        varchar description
    }
```

### Images and file storage

Discovery images are stored in `images/` and referred to by the discovery’s `img_id`. Project and galaxy icon/cover uploads are written under `images/projects/` and `images/galaxies/`. Profile icons are kept in `user_icons/`. The browser loads these through Express static routes. Seeded discovery IDs map to the image files `images/4.png` through `images/23.png`.

## Database setup

Use PostgreSQL and the complete installer. For an older database that already contains Saturnium data, back it up and use the non-destructive contribution/notification repair file described below instead of the fresh-install scripts.

Create a new empty database, then run these commands from the repository root (replace the database user if necessary):

```sh
createdb -U postgres saturnium
psql -v ON_ERROR_STOP=1 -U postgres -d saturnium -f sql-files/00_schema.sql
psql -v ON_ERROR_STOP=1 -U postgres -d saturnium -f sql-files/01_seed.sql
psql -U postgres -d saturnium -f sql-files/02_verify.sql
```

Every persistent table is seeded with at least ten rows. `02_verify.sql` displays the row counts and core relationship checks. The installer does not drop tables, but it is intended for a fresh database; do not run its seed file repeatedly because it inserts fixed sample records.

For an existing pre-contribution database, back it up and apply:

```sh
psql -v ON_ERROR_STOP=1 -U postgres -d saturnium -f sql-files/03_repair_existing_contributions.sql
```

That repair adds `discovery_contribution`, `app_notification.contribution_id`, and `app_notification.system_sender`, and updates the notification type constraint. It does not replace the complete schema for a new installation. Read `sql-files/README.md` before choosing the path.

## Configure and run

Requirements: Node.js with npm, PostgreSQL, and a database user allowed to create and modify tables in the chosen database.

1. Copy `backend/.env.example` to `backend/.env` and fill in the local PostgreSQL credentials:

   ```env
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=saturnium
   DB_USER=postgres
   DB_PASSWORD=your_local_postgres_password
   PORT=3001
   ```

2. From the repository root install dependencies and start the application:

   ```sh
   npm install
   npm start
   ```

3. Open `http://localhost:3001/landing/landing.html` or go directly to `http://localhost:3001/login/login.html`.

The same Express server serves the frontend and API on port `3001` by default. `frontend/api-config.js` uses this port for API requests. If the browser reports `ERR_CONNECTION_REFUSED`, confirm the backend process is still running and listening on the configured port, then reload the page. If port `3001` is already occupied, identify the process before stopping it or configure a free `PORT` and update the frontend API origin to match.

The sample accounts in `sql-files/01_seed.sql` share the local-demo password `password`. For example, use `carlos.planet@gmail.com`. Do not use seeded credentials outside a local demo. Seed session tokens are expired by design; log in to receive a valid cookie.

## Features and scope notes

- Images are supported for discoveries and project/galaxy/profile assets where the UI offers uploads.
- Direct Communications currently sends text and refreshes the active conversation periodically; it does not use a WebSocket connection.
- The contribution flow is a simulation. It records a contribution and creates notifications for the recipient and donor, but no external payment takes place.
- Email password recovery is intentionally absent.
- Searchable Travel categories are discoveries (caption), planets, and projects. Galaxy browsing is available on All galaxies.

## Administrative and customer views

The customer-facing view includes discovery sharing and interaction, profile and follow management, project and galaxy participation, Travel search, Communications, and contribution simulation. The administrative view is permission-controlled: account permissions determine access to the admin panel and the CRUD screens for planets, discoveries, projects, and galaxies. API routes repeat the permission checks, so hiding a menu item is not the only access control.

## Assessment alignment and submission checklist

| Assignment item | Saturnium implementation / follow-up |
| --- | --- |
| Client/server application with PostgreSQL | Express API and PostgreSQL schema, with browser-based frontend. |
| MVC-style organization | Routes map endpoints; controllers implement request and data logic; HTML/JS provides the views. |
| Four or more interlinked HTML pages | The application contains public, social, profile, project, galaxy, settings, and admin pages. |
| Semantic HTML5 and external CSS | Pages use semantic elements and external stylesheets. |
| Image-capable CRUD | Discovery uploads and project/galaxy image assets are stored locally and served by Express. |
| Independent, 1:1, and 1:N database relationships | `app_setting`; `planet`–`app_admin`; `planet`–`discovery` and `discovery`–`discovery_comment`. |
| DDL and at least ten seed rows per table | `00_schema.sql`, `01_seed.sql`, and `02_verify.sql`. |
| Login/logout using cookies | HTTP-only application session cookie stored against `app_session`. |
| Customer and administrator workflows | User features and permission-protected administrative CRUD. |
| Payment-system demonstration | Simulated contributions and notifications; no actual payment provider. |
| GitHub repository and documentation | This README and `document.md`; confirm repository naming and collaboration settings before submission. |
| Required footer with student name, class, and year | Not added to the website, per the project owner’s instruction. Add it only if the owner later chooses to meet that classroom presentation requirement. |

Before submission, confirm the repository naming format with the teacher, add the required collaborator in GitHub settings, and submit the repository URL through the official form. Keep `.env` and `node_modules/` out of the repository. Be ready to explain the request/response flow, session cookies, permissions, foreign keys, and one database query during the technical review.

## Repository map

```text
backend/
  controllers/       Business logic and database operations
  middleware/        Authentication and permission checks
  routes/             API endpoint mapping
  scripts/            Account and icon utilities
  database.js         PostgreSQL pool and environment loading
  server.js           Express setup and static file delivery
frontend/             HTML, CSS, and browser JavaScript
images/                Discovery and shared image assets
references/             Icons, backgrounds, and visual references
sql-files/               Fresh-install schema, seed, verification, repair
user_icons/              Profile image assets
wireframes/               Design references (not runtime screenshots)
```

## License and project status

This repository is an educational and portfolio project. Review third-party assets and add the intended license before redistributing it publicly. Contributions and payment records in the demo database are illustrative; the application is not a financial service.
