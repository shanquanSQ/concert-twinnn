# concert-twinnnn

Meet your audio twins at the concerts you are already going to. Supabase (Postgres, Auth, Storage, Edge Functions, pgvector, Realtime) + Cloudflare Workers.

`references/` (Spotify screenshots) stays local only.

## Deploy

Production: https://concert-twinnnn.shanquanthia.workers.dev (Cloudflare Workers static assets, `wrangler.jsonc`).

Needs a wrangler login (`pnpm dlx wrangler@4 login`) and a git-ignored `.env.local` copied from `.env.example` with the anon key filled in. Vite inlines `VITE_*` at build time. The `deploy` script sets `VITE_SITE_URL` to the production URL.

```sh
pnpm run deploy   # build + wrangler deploy; plain `pnpm deploy` is a different, built-in pnpm command
```

The database only needs pushing when `supabase/migrations/` changes (do not run `supabase config push`). Push **without** `--include-seed`: `seed.sql` truncates `personas` cascade, which would wipe joined attendances, messages and avatar paths.

```sh
supabase link --project-ref kefibfaibukrziwutwsy
supabase db push
```

`psql "$DATABASE_URL" -f supabase/seed.sql` is the full demo reset. Persona logins (`<handle>@concert-twinnnn.test`, password `twinnnn-demo`) survive it because identity is the email's local part; if the seed adds a persona, re-run the "seeded logins" block at the end of `supabase/migrations/20261210180000_auth_backend.sql`.
