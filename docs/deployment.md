# Deployment

You need three things online: a Supabase project, a host that runs Node.js for the backend, and a
static host for the frontend. The examples name Render and Vercel, but any host of that kind works.

## 1. Database

Use a separate Supabase project for real data. [Create the tables](getting-started.md#1-create-the-database),
but **do not run `npm run seed`**: its passwords are public.

## 2. Backend

| Setting | Value |
| --- | --- |
| Root folder | `backend` |
| Build command | `npm install` |
| Start command | `npm start` |
| Health check | `/api/health` |
| Instances | 1, because the cache and rate limits live in memory |

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | From the Supabase project |
| `CLIENT_URL` | The address of the frontend, without a slash at the end |
| `TRUST_PROXY` | `true` behind a proxy or load balancer, as on most hosts. Otherwise all visitors share one rate limit |

The remaining settings are in the [backend README](../backend/README.md#configuration).

## 3. Frontend

| Setting | Value |
| --- | --- |
| Root folder | `frontend` |
| Build command | `npm run build` |
| Output folder | `dist/frontend/browser` |
| Variable at build time | `FRONTEND_API_URL`, the address of the backend ending in `/api` |

Set the host to answer unknown paths with `index.html`. Otherwise reloading a page such as
`/teacher/grades` gives a 404.

The API address is written to `assets/app-config.js`. To change it later, edit that file; no new build
is needed.

## Create the first admin

Admins create all other accounts in the app, but the first one has to be made by hand:

1. In the Supabase dashboard, open **Authentication** and add a user with an email address and a strong
   password. Mark the email address as confirmed.
2. In the SQL editor, give that login a profile, with your own name and email address:

   ```sql
   insert into public.users (auth_user_id, full_name, email, role)
   select id, 'Your Name', email, 'admin'
   from auth.users
   where email = 'you@example.com';
   ```

3. Sign in, and continue with [setting up a school](user-guide.md#set-up-a-school).

## Before you open it to people

- [ ] `https://your-backend/api/health` answers `ok`.
- [ ] You can sign in, and reloading a page works.
- [ ] No demo account exists.
- [ ] `NODE_ENV` is `production`, so errors do not reveal code.
- [ ] The service-role key is only in the settings of the backend host.
- [ ] Backups are set up. Check what your Supabase plan includes.
- [ ] The Supabase plan fits: free projects are paused when unused.

## Update a running copy

1. Back up the database.
2. Run the [new migrations](database.md#upgrade-an-existing-database).
3. Deploy the backend, then the frontend.
