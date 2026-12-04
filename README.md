<div align="center">

# أكاديمية مسار · Masar Academy

**An Arabic-first (RTL) e-learning platform for school students, teachers and administrators.**

Teachers publish subjects, courses, video lessons, notes and quizzes. Students enroll, learn and track their progress. Admins oversee the whole platform.

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com)
[![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Cloudflare](https://img.shields.io/badge/Cloudflare-R2%20%7C%20Stream-F38020?logo=cloudflare&logoColor=white)](https://www.cloudflare.com)

[Features](#-features) · [Tech stack](#-tech-stack) · [Getting started](#-getting-started) · [Configuration](#-configuration) · [Architecture](#-architecture) · [API](#-api-overview)

</div>

---

## ✨ Features

<table>
<tr>
<td valign="top" width="33%">

### 🛡️ Admin
- Create teacher accounts with just **name + phone**; login details are generated and ready to copy
- Reset teacher passwords, block/unblock users
- Manage **levels** (e.g. *الصف الثالث الثانوي*)
- Platform **overview**: users, content, learning and ratings
- **Course status** board: lessons, video processing, quizzes, students, average progress
- Moderate subjects, teachers and reviews

</td>
<td valign="top" width="33%">

### 👩‍🏫 Teacher
- Own **subjects** (title + image), more than one per teacher
- **Courses**: title, image, level, free or paid, discount %
- **Lessons**: image, description, video (**Cloudflare Stream** upload or YouTube), PDF and **notes** with attachments
- **Quizzes** with text, code (12 languages) or image questions/answers, attachable to **many lessons and courses**
- **Students**: progress per lesson, grades and every quiz attempt
- **Profile**: about, education, social links

</td>
<td valign="top" width="33%">

### 🎓 Student
- Browse subjects, teachers and courses by level
- Enroll and watch video lessons
- Download lesson notes and PDFs
- Take timed quizzes, graded on the server (answers are hidden until submission)
- Track progress through each course
- Rate teachers and the platform

</td>
</tr>
</table>

---

## 🧰 Tech stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS 4, shadcn/ui |
| **Data fetching** | TanStack React Query, Axios (auto refresh-and-retry interceptor) |
| **Backend** | Node.js, Express 5, TypeScript, Zod validation |
| **Database** | PostgreSQL + Prisma 7 (driver adapter `@prisma/adapter-pg`, multi-file schema) |
| **Auth** | JWT access tokens (in memory) + rotating refresh tokens (httpOnly cookie, reuse detection) |
| **Media** | Cloudflare **R2** (images, PDFs, notes) via the S3 API · Cloudflare **Stream** (video) |

---

## 🚀 Getting started

### Prerequisites

- **Node.js** 20+
- **PostgreSQL** 14+ running locally or remotely
- *(Optional)* a **Cloudflare** account for R2 and Stream. Without it, files are stored in `server/uploads/` and lessons can use YouTube videos.

### 1 · Backend

```bash
cd server
npm install                 # also runs `prisma generate`
cp .env.example .env        # then set DATABASE_URL and the JWT secrets
npm run db:migrate          # apply migrations
npm run db:seed             # optional: demo data (wipes the database!)
npm run dev                 # → http://localhost:4000
```

### 2 · Frontend

```bash
cd frontend
npm install
echo "NEXT_PUBLIC_API_URL=http://localhost:4000/api" > .env.local
npm run dev                 # → http://localhost:3000
```

### Demo accounts

After `npm run db:seed`:

| Role | Login | Password |
|---|---|---|
| **Admin** | `admin@eduplatform.test` *(or your `ADMIN_EMAIL`)* | `Admin123!` *(or your `ADMIN_PASSWORD`)* |
| **Teachers / Students** | any seeded user's email or phone | `Password123!` |

> [!TIP]
> Users sign in with **email or phone number**. Teachers created by an admin log in with their phone.

| Area | URL |
|---|---|
| Public site | `http://localhost:3000` |
| Teacher dashboard | `http://localhost:3000/teacher/dashboard` |
| Admin panel | `http://localhost:3000/admin` |

---

## ⚙️ Configuration

### `server/.env`

| Variable | Required | Description |
|---|:---:|---|
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | ✅ | Long random strings |
| `JWT_ACCESS_EXPIRES_IN` / `JWT_REFRESH_EXPIRES_IN` | | Default `15m` / `30d` |
| `CORS_ORIGIN` | ✅ | Frontend origin, e.g. `http://localhost:3000` |
| `PUBLIC_API_URL` | | Base URL used for locally stored files |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | | Admin account created by the seed |
| `CLOUDFLARE_ACCOUNT_ID` | ☁️ | Cloudflare account ID |
| `CLOUDFLARE_R2_ACCESS_KEY_ID` / `CLOUDFLARE_R2_SECRET_ACCESS_KEY` | ☁️ | R2 API token (Object Read & Write) |
| `CLOUDFLARE_R2_BUCKET` | ☁️ | Bucket name |
| `CLOUDFLARE_R2_PUBLIC_URL` | ☁️ | Public bucket URL (`https://pub-xxx.r2.dev` or a custom domain) |
| `CLOUDFLARE_STREAM_API_TOKEN` | ☁️ | API token with **Stream: Edit** |
| `CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN` | | e.g. `customer-abc123.cloudflarestream.com` |
| `CLOUDFLARE_STREAM_MAX_DURATION_SECONDS` | | Max video length (default `14400`) |

☁️ = needed only to enable that Cloudflare service.

### `frontend/.env.local`

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_URL` | API base URL, e.g. `http://localhost:4000/api` |
| `NEXT_PUBLIC_MEDIA_URL` | *(Optional)* custom R2 domain, so `next/image` can load from it (`*.r2.dev` is already allowed) |

<details>
<summary><b>☁️ Setting up Cloudflare (step by step)</b></summary>

1. **Account ID**: copy it from the right sidebar of the Cloudflare dashboard.
2. **R2**:
   - Create a bucket, e.g. `masar-academy-media`.
   - Under **Settings → Public access**, enable the `r2.dev` URL or connect a custom domain.
   - Go to **Manage R2 API Tokens → Create API token** with *Object Read & Write* on that bucket.
   - Copy the access key ID and secret into `.env`.
3. **Stream**:
   - Open **My Profile → API Tokens → Create token** and choose *Account → Stream → Edit*.
   - Optionally copy the *customer subdomain* from the Stream page.
4. Restart the server. The teacher's lesson editor now uploads videos straight from the browser to Cloudflare and shows the encoding status.

> [!NOTE]
> Videos are sent with Cloudflare's direct upload, which is limited to **200 MB per file**.

</details>

---

## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph Client["Browser"]
        FE["Next.js 16 frontend<br/>React Query · shadcn/ui"]
    end
    subgraph API["server/ (Express 5)"]
        MW["Auth · Role · Zod validation"]
        MOD["Feature modules<br/>auth · courses · lessons · quizzes<br/>teacherConsole · admin · levels …"]
        SVC["storage.service · stream.service"]
    end
    DB[("PostgreSQL<br/>Prisma 7")]
    R2[("Cloudflare R2")]
    CS[("Cloudflare Stream")]

    FE -- "REST /api (JWT)" --> MW --> MOD
    MOD --> DB
    MOD --> SVC
    SVC --> R2
    SVC --> CS
    FE -. "direct video upload" .-> CS
    FE -. "images / files" .-> R2
```

### Project structure

```text
masar-academy/
├── frontend/                 Next.js app
│   └── src/
│       ├── app/
│       │   ├── (site)/       Public site: home, subjects, teachers, courses, lessons, quizzes
│       │   ├── teacher/      Teacher dashboard
│       │   └── admin/        Admin panel
│       ├── components/       UI (shadcn/ui), shared, teacher, admin
│       ├── hooks/            React Query hooks (use-*.ts)
│       ├── lib/              API client, API types, helpers
│       └── providers/        Auth, query and theme providers
│
└── server/                   Express API
    ├── prisma/
    │   ├── schema/           Multi-file Prisma schema
    │   ├── migrations/
    │   └── seed.ts
    └── src/
        ├── config/           env, upload limits
        ├── middlewares/      auth, roles, validation, errors
        ├── modules/          one folder per feature (routes → controller → service)
        ├── services/         Cloudflare R2 storage and Stream
        └── utils/
```

### Key design decisions

- **Security**: access tokens are kept in memory, never in `localStorage`. Refresh tokens are hashed, used once, and rotated; reusing one revokes the whole session chain. Teacher endpoints check ownership on every resource.
- **Quizzes are standalone**: one quiz can be attached to several lessons and courses. Correct answers never leave the server before a quiz is submitted.
- **Media goes to Cloudflare**: video bytes go straight from the browser to Stream through a one-time upload URL and never pass through the API. If R2 isn't configured, files are stored locally so development works with no setup.

---

## 📡 API overview

All routes are prefixed with `/api`.

| Area | Base path | Access |
|---|---|---|
| Auth (register, login, refresh, logout) | `/auth` | Public |
| Levels | `/levels` | Public |
| Subjects · Teachers · Courses | `/subjects` · `/teachers` · `/courses` | Public / Student |
| Lessons & progress | `/lessons` | Enrolled student · owner |
| Quizzes | `/quizzes` | Student |
| Reviews | `/reviews` | Student |
| Teacher console | `/teacher/*` | Teacher |
| Admin | `/admin/*` | Admin |

---

## 📜 Scripts

| Location | Command | Purpose |
|---|---|---|
| `server` | `npm run dev` | Start the API with hot reload |
| `server` | `npm run build` / `npm start` | Compile and run in production |
| `server` | `npm run db:migrate` | Create/apply migrations (development) |
| `server` | `npm run db:deploy` | Apply migrations (production) |
| `server` | `npm run db:seed` | Load demo data (**deletes all existing data**) |
| `server` | `npm run db:studio` | Open Prisma Studio |
| `frontend` | `npm run dev` | Start Next.js in development |
| `frontend` | `npm run build` / `npm start` | Production build and serve |
| `frontend` | `npm run lint` | Lint the frontend |

---

<div align="center">

Built with ❤️ for Arabic-speaking learners · **أكاديمية مسار**

</div>
