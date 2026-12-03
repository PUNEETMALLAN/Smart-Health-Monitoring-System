# Deploying to Cloudflare

This repository contains a React frontend and a Python FastAPI/ML backend. Deploy
the frontend to Cloudflare Pages and run the backend on a Python-capable service.
Cloudflare Pages does not run this FastAPI application as a static site.

## Deploy the frontend to Cloudflare Pages

1. Push this repository to GitHub and create a Pages project in the Cloudflare
   dashboard using **Workers & Pages > Create > Pages > Connect to Git**.
2. Select this repository and configure the build:
   - Root directory: `frontend`
   - Build command: `npm run build`
   - Build output directory: `build`
3. Add the build-time environment variable `REACT_APP_API_URL` with the public
   origin of the deployed backend, for example `https://api.example.com`. Do not
   add a trailing slash. This value is included in the browser bundle and must
   not contain secrets.
4. Save and deploy. Cloudflare will provide a Pages URL such as
   `https://your-project.pages.dev`.

The site can also be deployed with the Pages Direct Upload workflow by building
`frontend` and uploading its `build` directory.

## Deploy and configure the backend

Run the backend on a service that supports Python and the project's dependencies
in `backend/requirements.txt`. From the repository root, the ASGI application is
`backend.main:app`; configure the service to start it with Uvicorn and listen on
the port provided by that service.

Set these backend environment variables in the backend host's dashboard:

- `FRONTEND_URL`: the production Pages URL, for example
  `https://your-project.pages.dev`.
- `FRONTEND_ORIGINS`: a comma-separated list of allowed frontend origins. Include
  the production Pages URL and any custom domain used for the site.
- `MONGO_DETAILS`: a MongoDB connection string for a persistent MongoDB service.
  Without MongoDB, user and health-log data fall back to in-memory storage, and
  the default SQLite report database may be on ephemeral local disk.
- `GROQ_API_KEY`: required for the chat feature.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, and
  `SMTP_FROM_EMAIL`: configure these if email verification and password-reset
  email are needed.

The ML model files under `ml/artifacts/` are generated artifacts and are ignored
by Git. Make the required artifacts available to the backend deployment; without
them, the corresponding prediction or image-screening endpoints will not be
available.

Once the backend is deployed, set `REACT_APP_API_URL` in the Pages project's
environment variables to its public HTTPS origin and trigger a new Pages
deployment. React build variables are embedded during the build, so changing
this value requires rebuilding the site.
