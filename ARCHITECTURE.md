# HostelOps: Deployment Architecture & Documentation

## 1. Architecture Overview
The HostelOps system is a full-stack containerized application designed for production-like environments.

### Diagram (Conceptual)
```
[ Client Browser ] 
       |
       | (HTTP Port 80/3000)
       v
[ Nginx Reverse Proxy ]
       |
       | (Internal Routing)
       v
[ Express Backend Container ] <---> [ SQLite Database (hostelops.db) ]
       |
       | (Static Asset Serving)
       v
[ Vite Production Build ]
```

## 2. Nginx Configuration Explanation
In this deployment, Nginx acts as the **Reverse Proxy**.
- **File**: `nginx.conf`
- **Public Access**: Users connect via standard HTTP Port 80.
- **Routing**: Nginx receives requests and forwards them to the application running on port 3000.
- **Security**: It hides the internal application structure and can handle SSL termination (if configured).
- **Request Flow**: `Client -> Nginx (Port 80) -> Express Server (Port 3000) -> SQLite`.

## 3. Dockerfile & Containerization
The application is containerized to ensure "Run Anywhere" consistency.

### Docker Implementation Details:
- **Base Image**: `node:20-slim` (Production-grade lightweight image).
- **Build Process**: The Dockerfile installs dependencies, builds the React frontend into the `dist/` directory, and prepares the Express server.
- **Environment Variables**: `GEMINI_API_KEY` and `APP_URL` are injected at runtime via the container orchestration layer.
- **Persistence**: The SQLite database (`hostelops.db`) is maintained within the container. For production, a Docker Volume would be used for persistence across restarts.
- **Restart-Safe**: The container is designed to be managed by a process manager or orchestrator (like Docker Compose or Kubernetes) with a `restart: always` policy.
- **Port Exposure**: Only port `3000` is exposed, minimizing the attack surface.

## 4. Networking & Firewall Strategy
- **Port Binding**: The application binds to `0.0.0.0:3000`.
- **Firewall**: Only Port 3000 (proxied via Nginx) is exposed to the public internet.
- **Internal Exposure**: The database and internal API routes are not directly accessible from outside the container environment.

## 5. Request Lifecycle
1. **Request**: Student submits a complaint via the React frontend.
2. **Proxy**: Nginx receives the POST request to `/api/complaints`.
3. **Backend**: Express validates the session and inserts the record into SQLite.
4. **Response**: Server returns a success JSON; Frontend updates the UI state using `motion` transitions.

## 6. Serverful vs Serverless Comparison
- **Serverful (Current)**: 
  - *Pros*: Persistent WebSocket connections, easy local state (SQLite), consistent performance.
  - *Cons*: Requires constant resource allocation, manual scaling.
- **Serverless**:
  - *Pros*: Scales to zero, pay-per-use, no server management.
  - *Cons*: Cold starts, stateless (requires external DB like Supabase/PostgreSQL), execution limits.
