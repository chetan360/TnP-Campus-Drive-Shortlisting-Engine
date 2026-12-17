# CampusFlow — TnP Campus Drive Shortlisting Engine

A full-stack placement drive and shortlisting workflow built with **Node.js, Express.js, MongoDB/Mongoose, React, React Router DOM, and Tailwind CSS**.

Students can browse active campus drives and apply with validated profiles. Placement administrators (TnP cell) log in securely, manage company drives (CRUD), define academic criteria cutoffs, and instantly screen and rank eligible candidates.

---

## Implemented Features

### 1. Authentication & Security
- **Admin Sign Up & Login**: Secure password authentication using PBKDF2 hashing (`crypto.pbkdf2Sync`) and timing-safe equality checks.
- **Live Username Availability**: Admin/TnP coordinator registration checks username availability while typing through a lightweight in-memory Bloom filter.
- **Duplicate Registration Protection**: Bloom-filter matches are confirmed against MongoDB, and the database unique index remains the final protection against concurrent duplicates.
- **Session Management**: Session persistence using `express-session` with MongoDB session store (`connect-mongo`).
- **OAuth 2.0 Ready**: Google Strategy integration via `passport-google-oauth20`.
- **Role-based Protection**: `isLoggedIn` middleware safeguarding administrative routes.

### 2. Campus Drive Management (Admin Dashboard)
- **Show All Drives (`GET /drives`)**: Public catalog of active company drives showing role, compensation package, deadline, criteria, and direct application links.
- **Admin Dashboard (`GET /admin/dashboard`)**: Metric overview (total drives, active drives, total students) and tabular drive manager.
- **Create Drive (`GET /drives/new`, `POST /drives`)**: Form with validation for company details and academic criteria.
- **Update Drive (`GET /drives/:id/edit`, `PUT /drives/:id`)**: Edit existing drive criteria, package, deadline, and descriptions.
- **Delete Drive (`DELETE /drives/:id`)**: Remove drive records and clean up associated references.

### 3. Student Application & Verification
- **Application Portal (`GET /drives/:id/apply`, `POST /drives/:id/apply`)**: Validate student details (10th %, 12th %, UG CGPA, PG CGPA, active backlogs, resume link) and associate applicants with specific company drives.
- **Drive Results (`GET /drives/results`)**: Public portal to track status and progress of ongoing and concluded drives.

### 4. Automated Shortlisting Engine
- **Drive-Specific Shortlist (`GET /drives/:id/shortlist`)**: One-click screening from the dashboard to filter and rank candidates who meet a drive's specific criteria.
- **Interactive Shortlisting Tool (`GET /shortlist`, `POST /shortlist`)**: Dynamic cutoff filter with quick-autofill from existing drives or custom cutoff criteria.
- **JSON API Responses**: Page data and shortlist results are available to the React frontend through JSON responses requested with `Accept: application/json`.
- **Spreadsheet Export**: Download shortlisted candidates as an Excel workbook and import the file into Google Sheets.

### 5. Interview Experience Blog
- **Public Interview Stories (`GET /experiences`)**: Browse and search interview experiences shared by students.
- **Public Submission (`GET /experiences/new`, `POST /experiences`)**: Submit an experience without signing in using only a name, email address, and story content.
- **Markdown Editor**: Write stories with headings, bold/italic text, lists, quotes, inline code, links, and a live preview.
- **Privacy**: Submitter email addresses are stored privately and are not included in public list or detail responses.
- **Safe Rendering**: Supported Markdown is rendered by the frontend without allowing arbitrary HTML injection.
- **Sample Content**: The seed script creates three sample interview experiences.

---

## Setup and Run Guide

Choose either the local setup or the Docker Compose setup. Docker Compose is recommended when you want MongoDB, Express, and React to start together.

The repository has two application folders: `backend/` contains Express, models, routes, and the backend dependencies; `frontend/` contains the React app and its own dependencies. Commands below are run from the repository root unless stated otherwise.

### Local setup prerequisites

- Node.js 18 or newer
- MongoDB running locally on port 27017
- npm

### 1. Clone and enter the project

~~~powershell
cd "F:\TnP Campus Drive Shortlisting Engine"
~~~

Use the project directory containing `backend/` and `frontend/` if you cloned it somewhere else.

### 2. Configure environment variables

Copy `backend/.env.example` to `backend/.env`, then update the backend `.env` file:

~~~env
DB_URL=mongodb://127.0.0.1:27017/TnP
SECRET=replace-with-a-long-random-secret

# Optional Google OAuth configuration
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_CALLBACK_URL=http://localhost:3000/auth/google/callback
~~~

PowerShell copy command:

~~~powershell
Copy-Item backend/.env.example backend/.env
~~~

Keep .env private and do not commit real credentials.

### 3. Start MongoDB

If MongoDB is installed as a Windows service:

~~~powershell
net start MongoDB
~~~

To start a local MongoDB instance manually on Windows:

~~~powershell
mkdir data\db -Force
mongod --dbpath ".\data\db"
~~~

Keep the MongoDB terminal running.

### 4. Install backend dependencies

Open a second terminal in the project root:

~~~powershell
npm ci --prefix backend
~~~

### 5. Install and build the React frontend

The frontend is a standalone React application in `frontend/`. The local build writes to `backend/public/`, which Express serves as static files.

~~~powershell
npm ci --prefix frontend
npm run build --prefix frontend
~~~

Run the build again after changing React components, Tailwind styles, or frontend routing.

### 6. Seed sample data (optional)

This creates sample drives, students, three interview experiences, and the default administrator account. It clears existing users, drives, students, and interview experiences in the configured database, so skip this command when you need to preserve data.

~~~powershell
npm run seed --prefix backend
~~~

Default administrator credentials:

- Username: admin
- Password: admin123

### 7. Start the application

~~~powershell
npm start --prefix backend
~~~

Open [http://localhost:3000](http://localhost:3000) in your browser. Express serves the React frontend and continues to handle authentication, form submissions, redirects, and database operations.

### 8. Run the integration tests

The existing integration script is Windows-specific: it starts MongoDB from `C:\Program Files\MongoDB\Server\8.2\bin\mongod.exe`, uses `./data/db` relative to `backend/`, expects seeded data, and writes test records to the configured database. Use a separate disposable test database and review `backend/test-integration.js` before running it. It is not a safe test for production data.

~~~powershell
npm test --prefix backend
~~~

## Run with Docker Compose

Docker setup requires Docker Desktop with Docker Compose enabled. Node.js, npm, and a local MongoDB installation are not required for this setup.

The Compose setup runs three services:

- MongoDB stores application data in the `mongo_data` volume.
- The Node.js container runs Express and connects to MongoDB through the internal `mongo` hostname.
- The React container builds the frontend and serves it through Nginx on port 3000.

Run these commands from the project root:

~~~powershell
Copy-Item .env.example .env
docker compose up -d --build
~~~

Update `.env` before starting if you want Google OAuth. Compose supplies the MongoDB connection string to the backend as `mongodb://mongo:27017/TnP`.

The first build downloads the Node.js, Nginx, and MongoDB images and installs both dependency sets. Check the service status with:

~~~powershell
docker compose ps
~~~

Open [http://localhost:3000](http://localhost:3000) after the frontend and backend services report as running.

To create sample data inside the Compose MongoDB database, open a second terminal and run the command below. **This deletes existing users, drives, students, and interview experiences in that database.**

~~~powershell
docker compose run --rm backend npm run seed
~~~

The sample administrator credentials are `admin` and `admin123`.

View live service logs with:

~~~powershell
docker compose logs -f backend frontend mongo
~~~

Stop the containers with:

~~~powershell
docker compose down
~~~

Add `-v` to `docker compose down` only when you also want to delete the MongoDB volume and its data.

## Deploy: Vercel Frontend + Azure Backend

This project is configured for a split deployment:

| Component | Location | Deployment target |
| --- | --- | --- |
| React SPA | `frontend/` | Vercel |
| Express API, authentication, and MongoDB integration | `backend/` | Azure App Service |
| Database | MongoDB Atlas or Azure Cosmos DB for MongoDB | Managed MongoDB service |

> Azure App Service cannot connect to the local `mongodb://127.0.0.1:27017/TnP` database. Use a hosted MongoDB connection string for production.

### 1. Create a production MongoDB database

Create a MongoDB Atlas cluster (or Azure Cosmos DB with MongoDB compatibility), create a database user, and copy its `mongodb+srv://...` connection string. In Atlas, allow network access from Azure App Service. For initial testing, you can allow `0.0.0.0/0`; restrict this to Azure's outbound addresses before a real production launch.

### 2. Deploy the backend to Azure App Service

1. In the Azure Portal, create a **Web App**.
2. Select **Publish: Code**, **Runtime stack: Node.js 24 LTS**, and **Operating System: Linux**.
3. In **Deployment Center**, connect the GitHub repository and configure the deployment workflow to build and deploy the `backend/` directory. Its `package.json` and `app.js` are inside that directory. Select the branch containing your changes.
4. After Azure creates the app, copy its URL, for example `https://tnp-engine-api.azurewebsites.net`.
5. Open **Settings → Environment variables** and add these app settings:

~~~env
NODE_ENV=production
DB_URL=mongodb+srv://<user>:<password>@<cluster>/<database>?retryWrites=true&w=majority
SECRET=<a-long-random-secret>

# Add these after the Vercel deployment in step 3.
FRONTEND_URL=https://<your-project>.vercel.app
CORS_ORIGIN=https://<your-project>.vercel.app

# Optional Google OAuth values
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_CALLBACK_URL=https://tnp-engine-api.azurewebsites.net/auth/google/callback
~~~

6. Save the settings and restart the Azure Web App. Verify the backend at:

~~~text
https://tnp-engine-api.azurewebsites.net/health
~~~

The backend listens on Azure's supplied `PORT` automatically. Azure App Service installs production dependencies for Node.js deployments that use Git or ZIP build automation.

### 3. Deploy the React frontend to Vercel

1. In Vercel, select **Add New → Project** and import the same GitHub repository.
2. Set **Root Directory** to `frontend`.
3. Keep the build command as `npm run build`; this repository's `frontend/vercel.json` sets the output directory to `dist` and rewrites browser routes to the React SPA shell.
4. Add this Vercel environment variable for **Production** (and Preview if desired):

~~~env
API_BASE_URL=https://tnp-engine-api.azurewebsites.net
~~~

5. Deploy, then copy the generated Vercel URL.
6. Return to Azure and set `FRONTEND_URL` and `CORS_ORIGIN` to that exact Vercel URL. Restart Azure after saving.
7. Redeploy Vercel after any change to `API_BASE_URL` because it is injected when the static frontend is built.

Vercel supports a project Root Directory, a custom build command/output directory, environment variables, and SPA rewrites through `vercel.json`.

### 4. Verify the deployed app

Check these flows from the Vercel URL:

1. Browse drives and interview experiences.
2. Submit a student application and a public interview experience.
3. Create a coordinator account, sign in, create a drive, and run shortlisting.
4. Confirm the Azure health endpoint returns `{ "status": "ok" }`.

### Deployment notes

- `API_BASE_URL` is a public frontend build setting and must contain only the Azure backend URL; never put database passwords or `SECRET` in Vercel.
- `FRONTEND_URL` and `CORS_ORIGIN` must exactly match the Vercel production URL, including `https://` and without a trailing slash.
- Production sessions use secure cross-origin cookies so that the Vercel frontend can call the Azure backend. Use HTTPS for both deployments. Browsers that block third-party cookies can prevent login across separate Vercel and Azure domains.
- If Google sign-in is enabled, add the Azure callback URL to the authorized redirect URIs in Google Cloud Console.
- Vercel deploys from connected Git pushes, and each deployment runs the configured build.

## Frontend Development Notes

- React entry point: frontend/main.jsx
- React pages: frontend/pages/
- Shared components: frontend/components/
- Tailwind input and compatibility styles: frontend/base.css and frontend/style.css
- Frontend build script: frontend/build.cjs
- Deployment API URL helper: frontend/api.js
- Vercel SPA configuration: frontend/vercel.json
- React shell: backend/public/index.html
- Compiled browser assets: backend/public/assets/app.js and backend/public/assets/app.css
- Express backend entry point: backend/app.js
- API and page data bridge: backend/utils/renderReact.js
- Excel export utility: frontend/exportShortlist.js
- Interview experience model: backend/models/InterviewExperience.js
- Interview experience routes: backend/routes/experience.js
- Markdown renderer/editor: frontend/components/MarkdownRenderer.jsx and frontend/pages/InterviewExperienceForm.jsx
- Interview blog pages: frontend/pages/InterviewExperiences.jsx and frontend/pages/InterviewExperienceDetail.jsx

There are no EJS templates. Express returns JSON page data to React Router requests and serves the React shell for direct browser navigation. React Router DOM handles client-side navigation while the existing authentication, forms, redirects, and database workflows remain available. Shortlist pages can download the visible candidate results as an Excel workbook for later import into Google Sheets.

---
## Route Overview

The browser uses the routes below through React Router DOM. Requests with `Accept: application/json` receive the page data used by React. Direct browser navigation receives the React application shell.

| Method     | Route                       | Purpose                                        | Access       |
| ---------- | --------------------------- | ---------------------------------------------- | ------------ |
| `GET`      | `/`                         | Landing page with navigation cards             | Public       |
| `GET`      | `/drives`                   | Catalog of active campus drives                | Public       |
| `GET`      | `/drives/results`           | Status & results of placement drives           | Public       |
| `GET`      | `/drives/:id/apply`         | Student application form for a specific drive  | Public       |
| `POST`     | `/drives/:id/apply`         | Submit student application                     | Public       |
| `GET`      | `/auth/login`               | Admin login form                               | Public       |
| `POST`     | `/auth/login`               | Authenticate admin credentials                 | Public       |
| `GET`      | `/auth/signup`              | Admin signup form                              | Public       |
| `POST`     | `/auth/signup`              | Register new admin                             | Public       |
| `GET`      | `/auth/check-username?username=...` | Check admin username availability              | Public       |
| `POST`     | `/auth/logout`              | End admin session                              | Signed in    |
| `GET`      | `/admin/dashboard`          | Admin dashboard (overview metrics & CRUD table)| Signed in    |
| `GET`      | `/drives/new`               | Form to create new campus drive                | Signed in    |
| `POST`     | `/drives`                   | Store new campus drive                         | Signed in    |
| `GET`      | `/drives/:id/edit`          | Form to edit campus drive                      | Signed in    |
| `PUT`      | `/drives/:id`               | Update existing campus drive                   | Signed in    |
| `DELETE`   | `/drives/:id`               | Delete a campus drive                          | Signed in    |
| `GET`      | `/drives/:id/shortlist`     | View shortlisted candidates for a drive        | Signed in    |
| `GET`      | `/shortlist`                | Interactive shortlisting filter engine         | Signed in    |
| `POST`     | `/shortlist`                | Run shortlisting filter and return JSON results | Signed in    |
| `GET`      | `/experiences`              | List public interview experiences              | Public       |
| `GET`      | `/experiences/new`          | Open Markdown interview experience editor      | Public       |
| `POST`     | `/experiences`              | Publish an interview experience                | Public       |
| `GET`      | `/experiences/:id`          | Read one interview experience                 | Public       |
