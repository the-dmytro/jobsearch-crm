# Optional CRM and analytics setup

The Python toolchain and its SQLite workflow do not need the CRM. This Next.js CRM is optional. It requires Node.js 20 or newer, hosted Supabase Auth, and the PostgreSQL schema and analytics views that the [jobsearch-toolchain](https://github.com/the-dmytro/jobsearch-toolchain) migrations create (apply them with `jobtracker migrate`).

```bash
npm ci
npm test
npm run lint
npm run build
```

Configure the CRM with ignored environment files: copy [`.env.example`](../.env.example) to `.env.local`. Variables and security notes are described in the [README](../README.md). A local Supabase/Docker stack is an advanced testing option, not the standard path.
