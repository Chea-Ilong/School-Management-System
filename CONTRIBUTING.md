# Contributing

Thank you for helping. For a bug or an idea,
[open an issue](https://github.com/Chea-Ilong/school-management-fullstack/issues) first if the change is large.

**Found a security problem?** Do not describe it in a public issue. Open an issue that only asks
for a private way to reach the maintainer.

## Set up

Follow [getting started](docs/getting-started.md). The backend tests,
the lint and the build work without a Supabase project.

## Make a change

1. Create a branch from `main`.
2. Make the change. The rules below say what to watch for.
3. Run the [checks](#checks).
4. Commit in small steps, one topic each, and open a pull request that says what changed and why.

### Commit messages

`type(scope): what the change does`, in the imperative and without a final period:

```text
fix(parents): keep draft report cards from parents
docs: rewrite the project README
```

Types in use: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`.

## Rules that matter

- **Check who owns the row.** The database does not protect anything, so a role check alone lets
  one family read the data of another. Use `accessService`; see
  [access control](docs/architecture.md#access-control).
- **Keep features apart.** A backend module may use the models and services of another module, but
  not its controllers. Database queries belong in models.
- **Describe every endpoint.** Each route needs an entry in the `*.openapi.js` file of its module.
  The tests fail if it is missing or wrong.
- **Change the schema in two places:** a dated file in `backend/db/migrations/` and
  `backend/db/schema.sql`.
- **Use the shared colors and classes** from `frontend/src/styles.css`, or dark mode breaks.
- **Add a test for a bug you fix,** and check that it fails without the fix.
- **Never commit `.env`** or a real key.

[CLAUDE.md](CLAUDE.md) lists the conventions in more detail. It is
written for the Claude Code assistant but is just as useful to people.

## Checks

```bash
npm run check       # API tests, lint and build
npm run test:e2e    # for changes to pages, sign-in or queries
```

The browser tests need a Supabase project with the demo data. If you could not run them, say so in
the pull request. More in [testing](docs/testing.md).

## Update the documentation

| You changed | Update |
| --- | --- |
| An endpoint | the module's `*.openapi.js` and its document in `backend/doc/` |
| A setting | `.env.example` and the table in `backend/README.md` |
| The schema | `docs/database.md`, if a table or relation changed |
| Something people see | `docs/user-guide.md` |
