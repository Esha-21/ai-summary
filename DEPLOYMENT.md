# Deployment

## Vercel

Deploy the frontend from `ai-meeting-frontend`.

Set these environment variables in the Vercel project:

- `VITE_API_URL=https://your-render-backend.onrender.com/api`
- `VITE_SOCKET_URL=https://your-render-backend.onrender.com`

Recommended project settings:

- Framework preset: `Vite`
- Root directory: `ai-meeting-frontend`
- Build command: `npm run build`
- Output directory: `dist`

## Render

Deploy the backend from `ai-meeting-backend`.

This repo now includes [`render.yaml`](/c:/Users/rajen/OneDrive/Documents/Desktop/sumeru/dashboard/render.yaml), so you can create the service with Render Blueprint or point an existing Render web service at the same backend folder.

Set these environment variables in Render:

- `MONGO_URI`
- `GROQ_API_KEY`
- `FRONTEND_URL=https://your-vercel-app.vercel.app`
- `SENDGRID_API_KEY`
- `SENDGRID_FROM_EMAIL`
- `EMAIL_USER` (optional fallback)

Recommended service settings:

- Runtime: `Node`
- Root directory: `ai-meeting-backend`
- Build command: `npm install`
- Start command: `npm start`
- Health check path: `/`

## Deployment order

1. Deploy or update the backend on Render first.
2. Copy the Render URL into the Vercel env vars.
3. Redeploy the frontend on Vercel.
4. Copy the final Vercel URL into the Render `FRONTEND_URL` env var.
5. Redeploy Render once more so invite links and CORS-related config use the final frontend URL.
