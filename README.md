# Vision Workout MVP

Monorepo containing the Supabase PostgreSQL schema & RLS policies, the Next.js 15 Host Super-Admin Web Portal, and workspace scaffolding for the native SwiftUI iOS app and Supabase Edge Functions.

## Quick Start (macOS + Google Antigravity)

### 1. Open in Google Antigravity
1. Unzip `vision-workout-mvp.zip` into your projects folder (e.g. `~/agy2-projects/vision-workout-mvp`).
2. In the **Antigravity App**, click **New Project** -> **Add Folder**, select `vision-workout-mvp`, and approve workspace trust.

### 2. Push the Supabase Schema
1. Run `supabase/migrations/20261224000000_init_vision_workout.sql` in your Supabase SQL Editor or via `supabase db push`.
2. In **Supabase Dashboard -> Authentication -> Providers -> Phone**, enable Phone Auth (Twilio Verify) and configure a test number for App Store Review.
3. Sign up once with your phone number, then promote yourself to `super_admin`:
   ```sql
   UPDATE public.profiles
   SET role = 'super_admin'
   WHERE phone_number = '+1XXXXXXXXXX';
   ```

### 3. Run the Host Admin Portal
```bash
cd apps/admin-web
cp .env.example .env.local
# Fill in NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
npm install
npm run dev
```
Open `http://localhost:3000/admin/users` (unauthenticated requests redirect to `/login`).
