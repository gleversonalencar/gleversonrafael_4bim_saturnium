# Saturnium — Product and Engineering Report

## Executive summary

Saturnium is a full-stack social discovery platform organized around a space exploration metaphor. Its members are called planets. They publish discoveries, build projects and galaxies, follow people and communities, exchange direct text messages, and discover content through a feed and search. The product combines a customer-facing experience with permission-controlled administrative tools.

The project is designed as an example of a client/server application using Node.js, Express, PostgreSQL, and a route/controller architecture. The browser renders the interface with HTML, external CSS, and JavaScript. The database stores account, content, relationship, conversation, contribution, and notification records. Uploaded assets are stored locally and delivered by Express.

The contribution workflow is deliberately simulated: a contribution is recorded and notification messages are created, but the project does not connect to a payment processor or transfer money.

## Product goals

1. Give users a place to publish and discuss discoveries.
2. Make relationships meaningful through planet, project, and galaxy follows.
3. Organize research around projects and public or private galaxies with systems.
4. Make exploration accessible through a feed and Travel search.
5. Demonstrate authentication, relational modeling, image-backed CRUD, role-based access, and a simulated payment workflow.

## User roles and experiences

### Planet account

A planet is the user identity. A signed-in planet can maintain its profile, share discoveries, participate in projects and galaxies, follow other accounts and entities, communicate with another planet, and receive notifications. Authentication uses an HTTP-only cookie backed by a database session record.

### Administrator

Administrative access is represented by an optional one-to-one `app_admin` permission record. Individual permissions control planet, discovery, project, and galaxy management. The backend checks these permissions for protected APIs and pages; the menu only reflects the available permissions.

## Page guide

| Area | Page and responsibility |
| --- | --- |
| Account entry | Landing, sign-up, and login support account discovery and session entry. Email password recovery is intentionally excluded. |
| Universe | The feed displays image-backed discoveries, captions, authors, comments, incentives, and links to associated projects and galaxies. A popup gives a closer view of a discovery and its discussion. |
| Planet profile | Profile information and counts lead to the planet’s discoveries, projects, public galaxies, followers, and follow controls. |
| Travel | A search field and category controls search discoveries by caption, planets by account identity, and projects by name/details. Results are loaded progressively. |
| Projects | The public project list supports exploration. My Projects focuses on owned or joined work. A project detail view groups its description, members, associated discoveries, follow state, and related galaxy context. |
| Galaxies | All Galaxies supports public discovery. My Galaxies shows owned or joined communities. Galaxy and system pages display membership and associated content. |
| Communications | The left pane lists conversations; the right pane shows one selected thread. New text messages appear without reloading the page through periodic requests. Editing, deleting, attachments, emoji, voice, and video are not part of the current messaging scope. |
| Notifications | The shared menu opens a notifications panel for followed content and simulated contributions. Each notification can be removed individually. |
| Settings | Account settings include profile details, profile image management, and sign-out. |
| Administration | The admin panel routes authorized staff to planet, discovery, project, and galaxy CRUD pages. |

The full route inventory and interface wireframes are in `README.md`. The repository’s `wireframes/` directory contains design references; it does not contain runtime screenshots of every page.

## Architecture and request lifecycle

```mermaid
sequenceDiagram
    participant UI as Browser page
    participant API as Express route
    participant Auth as Authentication middleware
    participant Controller
    participant PG as PostgreSQL
    UI->>API: HTTP request + HTTP-only session cookie
    API->>Auth: Match and validate session
    Auth->>PG: Read app_session and planet permissions
    PG-->>Auth: Account and permission data
    Auth->>Controller: Continue authorized request
    Controller->>PG: Parameterized query or transaction
    PG-->>Controller: Rows / write result
    Controller-->>UI: JSON response
    UI->>UI: Update page state
```

- `backend/server.js` configures Express, middleware, route mounts, and static file delivery.
- `backend/routes/` maps request methods and URL paths to controller functions.
- `backend/controllers/` validates input, applies product rules, and coordinates database operations.
- `backend/middleware/authentication.js` checks the user session and fine-grained administrative permissions.
- `backend/database.js` loads `backend/.env` and exposes a PostgreSQL connection pool.
- `frontend/` contains semantic HTML, page styles, and browser scripts. `frontend/api-config.js` provides the shared authenticated fetch helper.

The design follows MVC concepts: the page is the view, Express routes form the request mapping layer, controllers contain application logic, and PostgreSQL models persistence. It is a lightweight MVC arrangement rather than a framework-enforced model class architecture.

## Relational design

### Main entities

- `planet`: identity, email, password hash, and profile icon.
- `app_admin`: optional permissions record for a planet.
- `app_session`: hashed cookie tokens and expiry times.
- `discovery`: owner, caption, image identifier, and creation time.
- `discovery_comment` and `discovery_like`: discussion and incentives for discoveries.
- `project`, `project_member`, `project_discovery`, and `project_follow`: projects, participation, linked discoveries, and project follows.
- `galaxy`, `galaxy_member`, `galaxy_system`, `galaxy_system_member`, `galaxy_project`, `galaxy_discovery`, and `galaxy_follow`: communities, their systems, memberships, and associated content.
- `direct_conversation`, `direct_conversation_member`, and `direct_message`: two-planet text conversations.
- `discovery_contribution`: simulated contribution amount and optional message.
- `app_notification`: notifications for content, relationships, messages, and simulated contributions.
- `app_setting`: independent key/value configuration metadata.

### Cardinality examples

- **Independent table:** `app_setting` holds independent application metadata.
- **One-to-one:** `planet` to `app_admin`. `app_admin.admin_id` is its primary key and a foreign key to `planet.unique_planetname`, so a planet can have zero or one permission row.
- **One-to-many:** `planet` to `discovery`; one planet publishes multiple discoveries and each discovery has one owner.
- **One-to-many:** `discovery` to `discovery_comment`; one discovery can receive multiple comments.
- **Many-to-many:** planets follow planets, projects, and galaxies through dedicated relationship tables. Project and galaxy membership tables also preserve status and timestamps.

All current tables and foreign-key rules are defined in `sql-files/00_schema.sql`; sample rows are in `sql-files/01_seed.sql`. `sql-files/02_verify.sql` reports per-table counts and relationship checks. A targeted additive repair for older contribution schemas is available at `sql-files/03_repair_existing_contributions.sql`.

## Data and media handling

The schema stores discovery image IDs and project/galaxy icon and cover identifiers. Image bytes are written to local folders and served from Express static routes: `images/`, `images/projects/`, `images/galaxies/`, and `user_icons/`. This keeps the sample project understandable without requiring cloud object storage. A production deployment should use durable shared object storage and a backup policy.

The fresh-install seed contains at least ten records for every persistent table to support demonstrations and satisfy the assignment’s data-loading requirement. Seed session tokens have already expired so they cannot act as login credentials. Demo account passwords use a shared local-only password and should never be reused outside the sample environment.

## Security and reliability notes

- Password values are stored as bcrypt hashes by the application; the sample seed uses a known coursework-only password.
- Session cookies are HTTP-only and validated against hashed token records in PostgreSQL.
- API operations require authentication where appropriate; administrative operations also check permissions server-side.
- SQL operations use parameterized values. Multi-row contribution and content operations use database transactions where atomicity matters.
- Image upload limits and image processing are handled by the relevant Express routes/controllers.
- `backend/.env` must remain local and must not be committed. `.gitignore` excludes `.env` and `node_modules/`.
- The app currently serves local media and has no production hosting, payment, email recovery, or WebSocket service configured.

## Local installation

Requirements: Node.js and npm, PostgreSQL, and a PostgreSQL user with permission to create database objects.

1. Create a new empty database named `saturnium`.
2. Copy `backend/.env.example` to `backend/.env` and configure `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, and optionally `PORT`.
3. From the repository root, run:

   ```sh
   psql -v ON_ERROR_STOP=1 -U postgres -d saturnium -f sql-files/00_schema.sql
   psql -v ON_ERROR_STOP=1 -U postgres -d saturnium -f sql-files/01_seed.sql
   psql -U postgres -d saturnium -f sql-files/02_verify.sql
   npm install
   npm start
   ```

4. Visit `http://localhost:3001/landing/landing.html` and sign in with one of the seeded accounts (for example `carlos.planet@gmail.com`, password `password`).

Use the fresh-install scripts only with a new database. To repair an existing database, first create a backup and then use the specifically documented additive repair script. Do not run seed data twice because its sample identifiers are fixed.

The server and browser API use port 3001 by default. A browser `ERR_CONNECTION_REFUSED` means that no reachable server accepted the request at that address. Start `npm start`, confirm the terminal says the server is listening, and verify that the page’s configured API port matches the server’s `PORT`.

## Demonstration walkthrough

1. Sign in with a seeded planet and open Universe.
2. Open a discovery to inspect its author, caption, comments, incentives, and associated project or galaxy.
3. Add a comment or incentive and observe the updated count.
4. Open a planet profile and follow a planet; follow a project or galaxy to personalize notifications.
5. Visit Travel and search discovery captions, planet names, or project details.
6. Open a project or galaxy to review membership and associated discoveries.
7. Start a Communications thread with another planet and send a text message. The other session sees it during periodic refresh.
8. Simulate a contribution. The app records the amount and message and adds notifications for both sides; no real transaction is made.
9. Sign in with a seeded admin account to explore permission-controlled management screens.

## Coursework and portfolio checklist

The repository demonstrates a client/server app, PostgreSQL persistence, route/controller separation, multiple linked pages, external stylesheets, image-capable records, relational cardinalities, a SQL schema plus seed data, cookie-based login/logout, customer workflows, admin workflows, and a simulated payment flow. For the technical review, be ready to explain a browser request through route, middleware, controller, SQL, and response, and to make a small live change or query.

The assessment also specifies visible student-name/class/year footer content and repository administration steps. The site footer was intentionally not added or changed, per the product owner’s instruction. Handle that classroom-only requirement separately if needed. Before submission, confirm the repository naming format, add the required collaborator through GitHub settings, and submit the repository URL in the official form. Do not publish `.env` or local account credentials.

## Portfolio positioning

Saturnium demonstrates end-to-end product work: a coherent domain model, account and permission flows, a connected social graph, media-backed content, search, messaging, notifications, administrative tooling, and a simulated contribution experience. The next production steps would be automated API/UI coverage, realtime messaging transport, object storage, observability, deployment configuration, and a real payment provider with suitable security and compliance review.
