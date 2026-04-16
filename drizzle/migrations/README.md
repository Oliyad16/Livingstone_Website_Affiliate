# drizzle/migrations

Hand-written Postgres migrations for the affiliate platform.

## Applying migrations to Supabase

There are two supported flows:

### 1. `drizzle-kit migrate` (recommended for CI)

```bash
DATABASE_URL=postgres://... npx drizzle-kit migrate
```

This reads `meta/_journal.json` in order, applies any entries not yet
recorded in the `drizzle.__drizzle_migrations` table, and records the
new ones.

### 2. Supabase SQL editor (quick one-shot)

If you just need the schema in place before a deploy and don't have
drizzle-kit handy, paste each SQL file into the Supabase SQL editor
in order. Remember to also insert the corresponding row into
`drizzle.__drizzle_migrations` so drizzle-kit doesn't try to re-apply
it later — or accept that the next `drizzle-kit migrate` will no-op
because the `CREATE TABLE IF NOT EXISTS` / `DO $$ BEGIN ... EXCEPTION`
blocks are idempotent.

## Known caveat: snapshot files

`0000_snapshot.json` is the only schema snapshot under `meta/`. The
0001 and 0002 migrations were authored by hand — not generated from a
schema diff — so there are no corresponding `0001_snapshot.json` or
`0002_snapshot.json` files.

Consequence: `drizzle-kit generate` cannot diff against the current
schema accurately. Before authoring a *generated* migration, run a
one-time `drizzle-kit introspect` against the production DB to
reconstruct a fresh snapshot baseline. Tracked as a Week 2 follow-up.

## Migration log

| idx | tag                              | purpose                                   |
| --- | -------------------------------- | ----------------------------------------- |
| 0   | `0000_smiling_mojo`              | Base schema (auto-generated)              |
| 1   | `0001_better_auth_text_ids`      | Switch BetterAuth tables to text PKs      |
| 2   | `0002_reconciliation_queue`      | Add reconciliation_queue table (B4 fix)   |
