# Deploy to Google Cloud Run

This app uses Express and a `/ws` WebSocket endpoint. Deploy it as a Cloud Run
service from the included Dockerfile, not as a static site.

## 1. Configure Google Cloud

- Enable billing and the Cloud Run, Cloud Build, and Artifact Registry APIs.
- Create a Google Maps JavaScript API key if you want the interactive map. Restrict
  it to your deployed site's HTTP referrer and enable only the APIs the map needs.
- Store the Gemini key in Secret Manager. Do not put it in a `VITE_` variable or
  commit it to the repository.

## 2. Build and deploy

From PowerShell, set your project and region, then create the Docker repository and build:

```powershell
gcloud config set project YOUR_PROJECT_ID
gcloud artifacts repositories create hawker --repository-format=docker --location=REGION
gcloud builds submit --config cloudbuild.yaml --substitutions=_REGION=REGION,_VITE_GOOGLE_MAPS_API_KEY=YOUR_RESTRICTED_MAPS_BROWSER_KEY
gcloud run deploy justbuildlah `
  --image REGION-docker.pkg.dev/YOUR_PROJECT_ID/hawker/justbuildlah `
  --region REGION `
  --platform managed `
  --allow-unauthenticated `
  --port 8080 `
  --timeout 3600 `
  --max 1 `
  --session-affinity `
  --set-env-vars NODE_ENV=production,GEMINI_MODEL=gemini-3.8-flash `
  --set-secrets GEMINI_API_KEY=GEMINI_API_KEY:latest
```

In Cloud Run, grant the service identity access to the `GEMINI_API_KEY` secret. The
browser Maps key is public by design and is compiled into the frontend; restrict it
by HTTP referrer. Set `APP_URL` to the service URL after the first deploy only if
you use it for external integrations; the app does not currently read it.

Do not use the Gemini secret as a Docker build argument.

## 3. Verify the service

- Open the Cloud Run service URL and check `/api/health` returns `{"status":"ok"}`.
- In the browser, confirm the `/ws` connection stays open and the map loads if a
  Maps key was configured.
- Use **Use my location** in Food Search to ask the browser for location access.
  The app keeps the coordinates in page memory and sends only the estimated
  distance to the selected centre to the Gemini endpoint.
- Submit a concierge prompt to check that the `GEMINI_API_KEY` secret is available.

The queue and order state currently lives in server memory. `--max 1` and session
affinity reduce cross-instance WebSocket/state mismatches, but Cloud Run can restart
an instance and clear that state. Use a persistent database before relying on the
queue for real orders.
