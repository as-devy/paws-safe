# Supabase setup

1. Create a project at https://supabase.com
2. Copy `.env.example` to `.env` and fill in the values.
3. In the Supabase SQL Editor, run `supabase/migrations/001_init.sql`.
4. Optional demo data: `npm run seed`.
   - Set `SEED_PASSWORD` in `.env` to choose the demo password. If you leave it
     empty, a random one is generated and printed once at the end of the run.
   - Seeded accounts use the `@seed.pawssafe.local` domain and are cleared and
     recreated on each run. Passwords are stored as bcrypt hashes.
   - Never run the seed against a production project.
