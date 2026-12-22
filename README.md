# Taskflow — MERN Task Manager

A lightweight, deployment-ready MERN task manager for practicing application development and AWS/DevOps operations. It includes JWT authentication, user/admin roles, per-user task ownership, private attachments (local disk or private S3), health endpoints, structured logs, containers, and a focused automated test suite. No AWS infrastructure is provisioned by this project.

## Technology

- React 18, Vite, TypeScript, Tailwind CSS, React Router
- Node.js 22, Express, TypeScript, Mongoose / MongoDB
- JWT, bcrypt-compatible bcryptjs password hashing, Zod request validation
- Pino HTTP/application logging; Helmet, CORS, and rate limiting
- Local attachment storage or Amazon S3 using the AWS SDK default credential provider chain
- Vitest, Supertest, MongoDB Memory Server, Docker Compose

## Project structure

```text
backend/
  src/config/       Environment and logger configuration
  src/middleware/   Authentication, uploads, and centralized errors
  src/models/       Mongoose User and Task models
  src/routes/       Authentication, task, and admin REST routes
  src/services/     Reusable local/S3 file storage
  src/scripts/      Secure administrator initialization
  tests/            API integration tests
frontend/
  src/components/   Navigation, protected routes, reusable task modal
  src/context/      Authentication state
  src/pages/        Login, registration, dashboard, tasks, admin, 404
  src/services/     REST API client
infrastructure/     Reserved for future learning exercises
deployment/         Reserved for future learning exercises
scripts/            Reserved for future learning exercises
```

## Prerequisites

- Node.js 22 LTS or later and npm
- MongoDB 7 or later (local installation, Atlas, or Docker)
- Docker Desktop with Docker Compose v2 (for containerized use)

## Local installation

1. Install workspace dependencies:

   ```sh
   npm install
   ```

2. Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI` and a unique `JWT_SECRET` (at least 32 characters). Copy `frontend/.env.example` to `frontend/.env`.
3. Start MongoDB locally, then start the frontend and API:

   ```sh
   npm run dev
   ```

   Vite serves the frontend at `http://localhost:5173`; the API listens at `http://localhost:5000`.

4. Register an account at `/register`. Public registration always assigns the `user` role.

## Environment configuration

Backend variables (see `backend/.env.example`):

| Variable | Required | Description |
|---|---:|---|
| `NODE_ENV` | No | `development`, `test`, or `production` |
| `PORT` | No | API port; default `5000` |
| `MONGODB_URI` | Yes | MongoDB connection URI |
| `JWT_SECRET` | Yes | Secret of at least 32 characters; keep private |
| `JWT_EXPIRES_IN` | No | JWT lifetime from `60s` through `1h`; default `15m`. Every token is tied to a server-side session and revoked when signed out. |
| `CORS_ORIGIN` | No | Allowed frontend origin |
| `STORAGE_PROVIDER` | No | `local` (default) or `s3` |
| `UPLOAD_DIR` | No | Local attachment directory; default `uploads` |
| `AWS_REGION` | For S3 | S3 bucket region |
| `AWS_S3_BUCKET` | For S3 | Private bucket name |
| `LOG_LEVEL` | No | Pino level; default `info` |
| `APP_VERSION` | No | Health response version |

Frontend: `VITE_API_URL` sets the API base URL (default `http://localhost:5000/api`). For the Compose frontend, `/api` is routed to the backend by Nginx.

When using S3, set `STORAGE_PROVIDER=s3`, `AWS_REGION`, and `AWS_S3_BUCKET`. Grant the runtime IAM identity only required object access. The SDK uses its default credential provider chain; do not put AWS credentials in application configuration. Objects are private and downloads use five-minute presigned URLs. Local and S3 uploads accept PDF, JPEG, PNG, and plain text up to 5 MB.

## MongoDB configuration

The local default is `mongodb://localhost:27017/taskmanager`. Set `MONGODB_URI` to your own local or managed MongoDB connection string for other environments. In Docker Compose, the API connects to the private Compose service at `mongodb://mongo:27017/taskmanager`; MongoDB has no published host port and data persists in the `mongo-data` volume.

## Administrator initialization

There is no public admin signup or API role-promotion endpoint. Set the following values in the environment where you run the command (use a unique password of at least 12 characters), and then run:

```sh
npm run admin:init
```

PowerShell example:

```powershell
$env:ADMIN_NAME = "Task Administrator"
$env:ADMIN_EMAIL = "admin@example.com"
$env:ADMIN_PASSWORD = "use-a-unique-long-password"
npm run admin:init
```

The command creates the user or promotes the matching email to administrator and hashes the password. Clear the shell variables afterward. Never add real secrets to `.env.example`, source control, or container images.

## REST API

Authenticated routes require `Authorization: Bearer <JWT>`. Task ownership is enforced on individual and collection routes; admins can manage all tasks.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a regular user |
| `POST` | `/api/auth/login` | Public | Return JWT and user profile |
| `POST` | `/api/auth/logout` | Signed-in | Revoke the current token immediately |
| `GET` | `/api/auth/me` | Signed-in | Current profile |
| `GET` | `/api/tasks` | Signed-in | List visible tasks; supports `search`, `status`, `priority` query filters |
| `POST` | `/api/tasks` | Signed-in | Create a task |
| `GET` | `/api/tasks/:id` | Owner/admin | Read a task |
| `PATCH` | `/api/tasks/:id` | Owner/admin | Update task fields |
| `DELETE` | `/api/tasks/:id` | Owner/admin | Delete task and its attachment |
| `POST` | `/api/tasks/:id/attachment` | Owner/admin | Upload a `multipart/form-data` field named `file` |
| `GET` | `/api/tasks/:id/attachment` | Owner/admin | Download attachment (redirect to a short-lived URL on S3) |
| `DELETE` | `/api/tasks/:id/attachment` | Owner/admin | Remove attachment |
| `GET` | `/api/admin/users` | Admin | List users (never returns password hashes) |
| `GET` | `/api/admin/tasks` | Admin | List all tasks |
| `GET` | `/api/health` | Public | Application status, version, uptime |
| `GET` | `/api/ready` | Public | Database readiness; returns 503 when disconnected |

Task status is `Pending`, `In Progress`, or `Completed`; priority is `Low`, `Medium`, or `High`. Task title is required (1–120 chars); description is optional (up to 2,000 chars). Authentication errors return 401, role violations 403, inaccessible or missing tasks 404, and invalid input 400.

## Docker

Set a deployment-only JWT secret in the current shell, then build and start the frontend, API, and private MongoDB service:

```sh
docker compose up --build -d
```

Open `http://localhost:8080`. The frontend container serves Nginx as a non-root user on port 8080. Inspect services/logs and stop them with:

```sh
docker compose ps
docker compose logs -f backend
docker compose down
```

MongoDB data and local uploads are persisted in named volumes. To remove **all** persisted app data intentionally, run `docker compose down -v`. Both production application images use multi-stage builds; the backend runs as the non-root `node` user and the Nginx frontend runs as the non-root `nginx` user. MongoDB has health checks and is reachable only over the Compose network. Backend and frontend also expose container health checks.

## Tests, lint, and production builds

```sh
npm test             # Backend API integration and frontend rendering tests
npm run lint         # TypeScript checks for both workspaces
npm run build        # Backend and frontend production builds
npm start            # Run the compiled API (after build)
```

Backend integration tests use MongoDB Memory Server and do not require a separate MongoDB instance (the first run may download a MongoDB test binary).

## Troubleshooting

- **API does not start:** Confirm required `MONGODB_URI` and `JWT_SECRET` are set; startup validation errors are printed as structured logs.
- **MongoDB connection refused:** Start MongoDB and verify its URI. In Compose, check `docker compose ps` and `docker compose logs mongo backend`.
- **Browser CORS errors:** Set backend `CORS_ORIGIN` to the exact frontend origin and restart the API.
- **JWT secret validation fails:** Use at least 32 characters and keep the value out of Git.
- **S3 access denied:** Check the selected region, bucket name, and least-privilege IAM permissions for the runtime role. The app does not load static AWS credentials from source.
- **Attachment upload rejected:** Use a PDF, JPEG, PNG, or plain-text file no larger than 5 MB.
- **Port is already in use:** Change `PORT` for local development or the host-side frontend port mapping in `docker-compose.yml`.

## AWS / DevOps learning readiness

The app is structured to support future hands-on exercises with IAM roles and least privilege, EC2, S3, VPCs, Terraform/CloudFormation, GitHub Actions/CodePipeline, ECR, ECS/EKS, Nginx/HTTPS, CloudWatch, CloudTrail, Linux operations, and cost cleanup. Logging goes to stdout, the API has health/readiness endpoints, container builds are production-oriented, storage is configurable, and the S3 SDK supports IAM role credentials. This repository deliberately does not provision cloud resources, contain deployment automation, or deploy the application.
