# Backlog

> **Derived file — do not hand-edit.** Regenerated in full by `/prep-repo` on every run;
> anything written here by hand is lost on the next run. Record state on the ticket instead.
>
> **Source of truth:** GitHub issues on `shanquanSQ/concert-twinnn`
> **Last regenerated:** 10 December 2026 (by `/build-ticket` #2; #2 closes when its PR merges)

## Frontier — ready to pick up now

- #2 Scaffold: single-page app, mock JSON + data contract, fx seed, Supabase local stack on 553xx ports (PR open)

## Blocked

- #3 Backend (no auth): schema, pgvector, seed from mock JSON, anon matching RPC — blocked by #2
- #5 Landing page: matched audio twin flow — blocked by #2
- #8 Effects: fx library and the matched-twin hero reveal (GSAP) — blocked by #2
- #9 Wire the landing page to the Supabase matching RPC (mock becomes fallback) — blocked by #3, #5, #8
- #10 Deploy: push schema + seed to hosted Supabase, landing page on Cloudflare Workers — blocked by #9

## Not ready

- #4 Later: persona login (Supabase Auth), Your taste and Concerts screens — needs-triage
- #6 Later: sync-taste Edge Function and avatar upload to Storage — needs-triage
- #7 Later: realtime 1:1 chat between concert matches — needs-triage
- #11 Later: auth-backed data layer (persona accounts, per-user RLS, attendances, messages) — needs-triage

## Cleared

Nothing cleared yet.

---

**Counts:** frontier 1 · blocked 5 · not ready 4 · cleared 0
