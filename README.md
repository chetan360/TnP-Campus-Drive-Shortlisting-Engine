# CampusFlow — TnP Campus Drive Shortlisting Engine

CampusFlow helps students discover campus drives and apply, while TnP coordinators manage drives and shortlist eligible candidates.

## Features

CampusFlow's responsive public interface is a single scrolling page with anchor navigation for campus drives, readiness, results and interview stories. Each section loads actual data from its existing backend route and can retry independently if loading fails. Existing direct URLs, application forms, story details and coordinator tools remain available. The navigation highlights the visible section. The hero keeps its primary message and actions stable, with three user-selected placement journeys and motion controls. Animations respect the visitor's reduced-motion preference.

### Motion design reference

The visual reference, [KT12 Digital](https://kt12.co.uk/), was reviewed at multiple animation phases. CampusFlow adapts those principles with its own UI and content: masked text entrances, sequential journey-card reveals and scroll-triggered transitions. Motion is deliberately restrained around operational screens; the landing-page message and actions do not auto-rotate. No reference-site artwork or source code is reused.

- Drive discovery: search by company, role or package, filter by application status, sort by upcoming deadlines or company name, and reset filters when no matches remain.
- Coordinator workspace: persistent task navigation, recruitment pipeline search and status filters, and real application/drive metrics.
- Application form: visible eligibility requirements, grouped fields, resume-sharing guidance and native validation feedback.
- Zero Two remains accessible from the public page via navigation; its floating launcher is limited to the homepage so it doesn't cover coordinator action buttons or application forms.

Login and signup share the same CampusFlow mark, typography and navy-and-aqua palette. Their entrance motion plays only once, so the authentication forms remain stable while users enter details.

#### Motion and interaction guidelines

| Surface | Interaction |
| --- | --- |
| Homepage | One-time masked headline reveal, manually selected journey transitions, and scroll reveals |
| Navigation | Scroll-aware active links, measured sticky-header offset, and dismissible mobile menu |
| Campus drives | Brief first-view card reveal; instant filters and sorting |
| Login / signup | Short entrance, with form-first layout on small screens |
| Dashboard / applications | No page entrance motion or moving buttons; colour and focus feedback only |
| Zero Two | New-message entrances, animated waiting indicator, fresh follow-up questions, retry and clear-chat controls |

The motion preference is remembered in the browser across pages and visits, with the operating system's reduced-motion setting taking priority. Loading placeholders are static, and the homepage never auto-advances its content.

- Coordinator registration and login, with username availability checks.
- Campus drive management, student applications, and results.
- Candidate shortlisting by academic criteria, with Excel export.
- Public interview experiences with a Markdown editor.
- Placement Readiness Twin: students can compare their academic profile with active drives, see exact eligibility gaps, and receive practical next steps. The profile is evaluated in the browser request and is not stored.
- Zero Two: a public Gemini and MongoDB hybrid-RAG assistant for drive and interview-experience questions, with source links and temporary browser-only chat history.
- Public feedback form with MongoDB storage and optional EmailJS coordinator notifications.

**Stack:** React, React Router, Tailwind CSS, Node.js, Express, and MongoDB.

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

   Set a unique `SECRET` in `.env`. Google OAuth settings are optional. Keep `.env` private.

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

**The seed script deletes existing users, drives, students, and interview experiences** in the configured database before adding sample data. Use it only with a disposable database.

For Docker Compose:

```powershell
docker compose run --rm backend npm run seed
```

For a local backend:

```powershell
npm run seed --prefix backend
```

The sample coordinator credentials are `admin` / `admin123`; use them only for local testing.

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

## License

This project is licensed under the [MIT License](LICENSE).
