# Getting started

This guide takes you from nothing to a running copy with demo data. Allow about 15 minutes, most
of it for creating the Supabase project.

## Before you start

| You need | Notes |
| --- | --- |
| [Node.js 22](https://nodejs.org) | Check with `node --version`. Odd-numbered versions work for trying it out, but Angular warns about them |
| npm 10 or later | Comes with Node.js |
| A [Supabase](https://supabase.com) account | The free plan is enough |

```bash
git clone https://github.com/Chea-Ilong/school-management-fullstack.git
cd school-management-fullstack
npm install
```

`npm install` sets up the whole project, both the app and the API. It takes a few minutes.

## 1. Create the database

1. In the Supabase dashboard, create a new project and wait until it is ready.
2. Open the **SQL editor**.
3. Paste the contents of `backend/db/schema.sql` and run it.
4. Do the same with `backend/db/migrations/2026-04-01_add_analytics_rollups.sql`. It adds two views
   that the analytics page needs.

You should now see tables such as `users` and `classes` in the table editor.

Upgrading an older copy instead? See [changing the database](database.md#upgrade-an-existing-database).

## 2. Connect the database

```bash
cp backend/.env.example backend/.env
```

Open `backend/.env` and fill in three values from the API settings of your Supabase project:

| Variable | Value |
| --- | --- |
| `SUPABASE_URL` | The project address, like `https://abcd.supabase.co` |
| `SUPABASE_ANON_KEY` | The `anon` key |
| `SUPABASE_SERVICE_ROLE_KEY` | The `service_role` key |

The service-role key gives full access to all data. Keep it out of the frontend and out of git;
`.env` is already ignored.

The other settings have working defaults. They are listed in the
[backend README](../backend/README.md#configuration).

## 3. Add demo data

```bash
npm run seed
```

It ends with `Seed complete.` and a list of logins. The command adds two classes, four students,
three teachers and two parents, with coursework, invoices and messages.

> [!WARNING]
> `npm run seed` writes to the project named in `backend/.env`. Do not run it against real data.

To start with an empty school instead, skip this step and
[create the first admin](deployment.md#create-the-first-admin) by hand.

## 4. Start it

```bash
npm run dev
```

This starts the app and the API together. Press Ctrl+C to stop both. To run only one of them, use
`npm run dev:app` or `npm run dev:api`.

| Address | What it is |
| --- | --- |
| http://localhost:4200 | The app |
| http://localhost:5000/api/docs | API reference (Swagger) |
| http://localhost:5000/api/health | Answers `ok` when the backend runs |

## 5. Sign in

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@school.local` | `Admin123!` |
| Teacher | `teacher@school.local`, `science.teacher@school.local`, `english.teacher@school.local` | `Teacher123!` |
| Student | `student@school.local`, `maria.garcia@school.local`, `noah.lee@school.local`, `sara.kim@school.local` | `Student123!` |
| Parent | `parent@school.local`, `daniel.parent@school.local` | `Parent123!` |

Try this first: sign in as the teacher and open **Quizzes**, then sign in as the parent to see the
same class from the other side. The [user guide](user-guide.md) covers the rest.

## Common problems

| Problem | Cause and fix |
| --- | --- |
| Sign-in fails with "fetch failed", or a 503 | The backend cannot reach Supabase. Free projects are paused when unused: restore the project in the dashboard. Otherwise check `SUPABASE_URL` |
| `Missing required environment variable` | `backend/.env` is missing or incomplete |
| "Database schema is out of date" | Run `schema.sql`, or the migrations you have not applied yet |
| "Application user profile not found" | The login exists in Supabase but has no row in `users`. See [create the first admin](deployment.md#create-the-first-admin) |
| `EADDRINUSE` | Port 5000 or 4200 is in use. Stop the other program, or set `PORT` in `backend/.env` and the same port in `frontend/proxy.conf.json` |
| The build stops with "Inlining of fonts failed" | The build downloads a font from Google and could not. Check the connection and run it again |
| Pages load without data | Check http://localhost:5000/api/health |
| You are sent back to the login page | The session expired. Sign in again |
| "Too many requests" | The rate limit was reached. Wait 15 minutes, or raise the `RATE_LIMIT_` values in `backend/.env` |
| A parent sees nothing | No child is linked to them. An admin links them on the **Parents** page |
| A teacher sees no classes | They teach nothing yet. An admin adds it on the **Class subjects** page |

## Next

- [Set up a school](user-guide.md#set-up-a-school) with your own classes
- [Understand the architecture](architecture.md)
- [Put it online](deployment.md)
