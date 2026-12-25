# CampusFlow — TnP Campus Drive Shortlisting Engine

CampusFlow helps students discover campus drives and apply, while TnP coordinators manage drives and shortlist eligible candidates.

## Student login, coordinator access and demo data

Students can sign up using an address ending in `@pccoepune.org`, then log in and apply to drives. An application is linked to the logged-in user; a roll number already associated with another record cannot be claimed automatically. **The domain check does not verify email ownership or college membership.** Do not rely on it for restricting real placement applications until an email-verification or coordinator-approval flow is added.

Accounts have three server-enforced roles: `tpo`, `coordinator`, and `student`. Only the TPO can create coordinator accounts. The TPO and coordinators can manage drives, student profiles, shortlists and feedback. Students can apply for drives and publish interview experiences under their own account. Google sign-in has been removed.

### Initial TPO account

Configure `DB_URL` in `backend/.env`. In PowerShell, set `$env:TPO_INITIAL_PASSWORD` to your chosen initial password, then run `npm run create-tpo --prefix backend`. Remove the variable afterwards with `Remove-Item Env:TPO_INITIAL_PASSWORD`. The one-time script creates username `chetan360`, full name Chetan Mankar, and email `chetan.mankar26@pccoepune.org`. Sign in and use **Change password** from the sidebar. The script stops if a TPO or conflicting username already exists and will not automatically overwrite accounts.

If the TPO email already belongs to your old account, find its exact `_id` in Atlas, confirm it is your account, and explicitly set `$env:TPO_MIGRATE_EXISTING_USER_ID` to that ID before running the setup command. The migration requires the existing account's email to match the specified TPO email, replaces its username and password, promotes it to TPO, and preserves its database ID and linked records. Remove both environment variables after setup. Never promote an account solely because someone provided an email address.

This role change replaces `FEEDBACK_ADMIN_USER_IDS`; existing allowlisted users are **not** automatically promoted. Accounts created with Google only cannot log in until their identity is explicitly migrated by an administrator. Public signup always creates a student and cannot select its own role. The login-attempt limit is in memory and per server instance; production deployments with multiple instances need a shared rate limiter.

The dashboard's **Manage students** section supports searching, paging, editing names and branches, and deleting student profiles. Deleting a profile removes its application history but leaves the linked login account and interview stories in place. The public drive catalog displays nine drives per page. Existing student records without a linked account are deliberately not claimed by roll number; contact the coordinator for a manual migration.

To populate a **dedicated demo database**, set `SEED_DB_URL` in the backend environment and run `npm run seed --prefix backend` from the project root. This inserts 25 clearly labelled fictional drives and 55 fictional students using stable demo keys. Re-running it preserves existing records and does not delete users, applications, feedback or experiences. Demo students do not receive login credentials. Never use this sample data as actual college data.

## Features

CampusFlow's public landing page is a single scrolling page with anchor navigation and previews of drives, readiness, results and interview stories. After sign-in, students and coordinators use separate feature pages inside a workspace with persistent desktop navigation and a collapsible mobile sidebar. Signed-in users visiting `/` are redirected to their workspace. Existing direct feature URLs remain available.

### Interface design

The interface uses a warm orange palette, a centered placement-oriented landing page, and a coordinator dashboard with workspace navigation and live drive metrics. The layout adapts to smaller screens and retains reduced-motion support.

- Drive discovery: search by company, role or package, filter by application status, sort by upcoming deadlines or company name, and reset filters when no matches remain.
- Coordinator workspace: fixed navigation for overview, drive management, students, shortlisting and feedback, plus search, status filters and real drive metrics.
- Application form: visible eligibility requirements, grouped fields, resume-sharing guidance and native validation feedback.
- Zero Two remains accessible from the public page via navigation; its floating launcher is limited to the homepage so it doesn't cover coordinator action buttons or application forms.

Login and signup share the CampusFlow mark, typography and orange palette.

#### Motion and interaction guidelines

| Surface | Interaction |
| --- | --- |
| Homepage | Static headline and placement journey with clear navigation |
| Navigation | Scroll-aware active links, measured sticky-header offset, and dismissible mobile menu |
| Campus drives | Instant filters and sorting |
| Login / signup | Form-first layout on small screens |
| Dashboard / applications | No page entrance motion or moving buttons; colour and focus feedback only |
| Zero Two | New-message entrances, animated waiting indicator, fresh follow-up questions, retry and clear-chat controls |

The operating system's reduced-motion setting is respected. Loading placeholders are static, and the homepage never auto-advances its content.

- Student registration and login, with live username availability checks.
- Campus drive management, student applications, and results.
- Candidate shortlisting by academic criteria, with Excel export.
- Public interview experiences with a Markdown editor.
- Placement Readiness Twin: students can compare their academic profile with active drives, see exact eligibility gaps, and receive practical next steps. The profile is evaluated in the browser request and is not stored.
- Zero Two: a public Gemini and MongoDB hybrid-RAG assistant for drive and interview-experience questions, with source links and temporary browser-only chat history.
- Public feedback form with MongoDB storage and optional EmailJS coordinator notifications.

**Stack:** React, React Router, Tailwind CSS, Node.js, Express, and MongoDB.

Username availability uses a process-local Bloom filter and confirms every result against MongoDB: the local filter can become stale when multiple backend instances or database tools modify users. This preserves correct availability results but does not currently eliminate database lookups. The existing case-sensitive username unique index does not guarantee case-insensitive uniqueness under simultaneous registrations; resolving that requires auditing existing usernames and migrating to a normalized unique index.

## Folder structure

```text
.
├── backend/
│   ├── controllers/
│   │   ├── driveController.js
│   │   └── shortlistController.js
│   ├── models/
│   │   ├── Company.js
│   │   ├── InterviewExperience.js
│   │   ├── Student.js
│   │   └── user.js
│   ├── public/                Built frontend for local Node.js setup
│   │   ├── assets/
│   │   │   ├── app.css
│   │   │   └── app.js
│   │   └── index.html
│   ├── routes/
│   │   ├── auth.js
│   │   ├── drive.js
│   │   ├── experience.js
│   │   └── shortlist.js
│   ├── utils/
│   │   ├── ExpressError.js
│   │   ├── renderReact.js
│   │   ├── usernameBloomFilter.js
│   │   └── wrapAsync.js
│   ├── .dockerignore
│   ├── .env.example           Backend environment template
│   ├── app.js                 Express entry point
│   ├── Dockerfile
│   ├── middleware.js
│   ├── package.json
│   ├── package-lock.json
│   ├── seeds.js               Optional sample data
│   └── test-integration.js
├── frontend/
│   ├── components/
│   │   ├── ExportShortlist.jsx
│   │   ├── Flash.jsx
│   │   ├── Footer.jsx
│   │   ├── MarkdownRenderer.jsx
│   │   └── Navbar.jsx
│   ├── pages/
│   │   ├── Application.jsx
│   │   ├── Dashboard.jsx
│   │   ├── DriveCatalog.jsx
│   │   ├── DriveForm.jsx
│   │   ├── DriveShortlist.jsx
│   │   ├── ErrorPage.jsx
│   │   ├── Home.jsx
│   │   ├── InterviewExperienceDetail.jsx
│   │   ├── InterviewExperienceForm.jsx
│   │   ├── InterviewExperiences.jsx
│   │   ├── Login.jsx
│   │   ├── Results.jsx
│   │   ├── Shortlist.jsx
│   │   └── Signup.jsx
│   ├── .dockerignore
│   ├── api.js                 Backend URL helper
│   ├── base.css
│   ├── build.cjs              Frontend build script
│   ├── Dockerfile
│   ├── exportShortlist.js
│   ├── index.html
│   ├── main.jsx               React entry point and routes
│   ├── nginx.conf             Local Docker reverse proxy
│   ├── package.json
│   ├── package-lock.json
│   ├── style.css
│   ├── tailwind.config.js
│   └── vercel.json            Vercel configuration
├── .env.example               Docker Compose environment template
├── .gitignore
├── docker-compose.yml         Local MongoDB, backend, and frontend services
├── LICENSE
└── README.md
```

## Setup and run with Docker

**Prerequisite:** Install and start Docker Desktop with Docker Compose. Run the following commands from the project root in PowerShell.

1. Create the Compose environment file if you do not already have one:

   ```powershell
   Copy-Item .env.example .env
   ```

   Set a unique `SECRET` in `.env`. Keep `.env` private.

2. Build and start the services:

   ```powershell
   docker compose up -d --build
   docker compose ps
   ```

3. Open [http://localhost:3000](http://localhost:3000).

Compose starts MongoDB, the Express backend, and the React frontend. MongoDB is available on your computer at `127.0.0.1:27018`; containers connect to it at `mongo:27017`. Its data is stored in the `mongo_data` volume. This Compose configuration is for local development, not public production deployment.

Useful commands:

```powershell
docker compose logs -f            # View logs
docker compose stop               # Stop containers
docker compose start              # Restart stopped containers
docker compose down               # Remove containers; keep the database volume
```

After changing code or Docker configuration, use `docker compose up -d --build` again. Do not add `-v` to `docker compose down` unless you intend to delete the database volume.

If port `3000` or `27018` is already in use, stop the conflicting service or change the corresponding host port in `docker-compose.yml`.

## Run the app locally

**Prerequisites:** Node.js 20 or newer, npm, and MongoDB. Run the commands from the project root.

1. Create the backend environment file if it does not already exist:

   ```powershell
   Copy-Item backend/.env.example backend/.env
   ```

   Set a unique `SECRET` in `backend/.env`. If using the Compose MongoDB container, set:

   ```env
   DB_URL=mongodb://127.0.0.1:27018/TnP
   ```

2. Start MongoDB. To run only MongoDB in Docker:

   ```powershell
   docker compose up -d mongo
   ```

   Alternatively, use an existing MongoDB server and set `DB_URL` to its address.

3. Install dependencies, build React, and start Express:

   ```powershell
   npm ci --prefix backend
   npm ci --prefix frontend
   npm run build --prefix frontend
   npm start --prefix backend
   ```

4. Open [http://localhost:3000](http://localhost:3000). Rebuild the frontend after changing React or frontend styles.

## Optional sample data

Set `SEED_DB_URL` explicitly to a dedicated demo database, then run:

```powershell
npm run seed --prefix backend
```

The seed creates 25 demo drives and 55 demo students without deleting existing data. It does not create login accounts.

## Zero Two chatbot

Zero Two is the public CampusFlow assistant. It answers questions using campus-drive details and public interview experiences. It does not retrieve student applications, resumes, email addresses, or shortlisting data. Chat messages are kept only in the visitor's browser session.

Configure these backend variables in `backend/.env`:

```env
AI_PROVIDER=gemini
AI_MODEL=gemini-3.5-flash-lite
AI_API_KEY=your-gemini-api-key
AI_EMBEDDING_MODEL=gemini-embedding-001
AI_VECTOR_INDEX=zero_two_vector_index
AI_EMBEDDING_DIMENSIONS=3072
```

Install the chatbot dependencies and create the Atlas indexes once:

```powershell
npm install --prefix backend
npm run rag:index --prefix backend
```

The index command creates the regular MongoDB text index and the Atlas Vector Search index. Atlas can take a few minutes to make a new vector index queryable. Until then, Zero Two continues with the text-search part of hybrid retrieval.

## Placement Readiness Twin

Open `/readiness` to use the public Drive Fit Simulator. A student enters 10th and 12th percentages, UG and PG CGPA, and active backlogs. CampusFlow compares that profile against active drive criteria and groups results into:

- **Eligible now**: every listed criterion is met.
- **Almost eligible**: only one criterion is missing.
- **Explore other drives**: the drive has more than one gap.

Every drive card shows the exact required value and the student's entered value. The form data is never saved to MongoDB, and this feature does not predict placement outcomes.

## Feedback and EmailJS

The **Feedback** item in the navigation opens a public feedback form. Every submission is saved in MongoDB. When EmailJS is configured, the backend also sends a notification using the template below. The email configuration stays on the backend and is never bundled into the React client.

In EmailJS, create an email template with this subject:

```text
CampusFlow feedback — {{category}} ({{rating}}/5)
```

Use the following dynamic variables in the email body:

```text
New CampusFlow feedback

Rating: {{rating}} / 5
Category: {{category}}
From: {{name}} ({{email}})
Submitted: {{submitted_at}}

{{message}}

Feedback ID: {{feedback_id}}
```

Set the template recipient to the coordinator email in EmailJS. Then add these to `backend/.env` or your deployment environment settings:

```env
# Existing SERVICE_ID is accepted as the EmailJS service ID too.
EMAILJS_TEMPLATE_ID=your_template_id
EMAILJS_PUBLIC_KEY=your_emailjs_public_key
```

`EMAILJS_API_KEY` is also accepted as an alias for `EMAILJS_PUBLIC_KEY`, so an existing configuration with that name will work.

The endpoint is limited to five feedback submissions per IP address per minute. If EmailJS is not yet configured or delivery fails, the feedback remains saved in MongoDB.

### Viewing saved feedback

The coordinator workspace includes a separate **Feedback** page with messages, ratings, category, contact details when supplied, submission time and notification status. It shows the newest messages first, 20 per page.

The feedback endpoint checks the authenticated user's role on every request and permits TPO and coordinator accounts. Students and anonymous users cannot read saved feedback.

## License

This project is licensed under the [MIT License](LICENSE).
