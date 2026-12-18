# CampusFlow — TnP Campus Drive Shortlisting Engine

CampusFlow helps students discover campus drives and apply, while TnP coordinators manage drives and shortlist eligible candidates.

## Features

- Coordinator registration and login, with username availability checks.
- Campus drive management, student applications, and results.
- Candidate shortlisting by academic criteria, with Excel export.
- Public interview experiences with a Markdown editor.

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

**Prerequisites:** Node.js 18 or newer, npm, and MongoDB. Run the commands from the project root.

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

## License

This project is licensed under the [MIT License](LICENSE).
