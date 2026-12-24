# AGENTS.md — Vision Workout MVP (iOS + Supabase + Next.js Admin)

## 1. Project Overview
A consumer visual-training and eye-ergonomics platform modeled on "Vision Workout: Eye Training" (3-minute daily workouts, 7 visual training games, speed customization, and Pro unlocks), upgraded with Phone OTP auth, on-device ARKit distance/blink coaching, cloud analytics, and a Host Super-Admin Web Portal.

## 2. Monorepo Structure
- `apps/ios-app/` — Native SwiftUI (iOS 17+), SpriteKit (7 games), ARKit (on-device face/blink/distance), StoreKit 2 via RevenueCat SDK.
- `apps/admin-web/` — Next.js 15 (App Router, TypeScript, Tailwind CSS) Host Super-Admin Dashboard.
- `supabase/` — PostgreSQL migrations, RLS policies, Edge Functions (RevenueCat & Stripe webhooks, admin RPCs).
- `docs/` — Compliance copy rules and game parameter specs.

## 3. Non-Negotiable Rules & Guardrails
1. **App Store & FDA Wellness Compliance:**
   - NEVER use language claiming to cure myopia, reduce prescription diopters, treat medical diseases, or eliminate glasses.
   - Frame all UI copy around "dynamic vision training", "visual comfort", "eye fatigue relief", "reaction speed", and "healthy blink habits".
   - Include a first-launch wellness disclaimer and in-app Settings -> Delete Account flow.
2. **Zero Off-Device Biometric Video:**
   - All ARKit face tracking, distance calculation, and blink blendshape scoring MUST run 100% on-device.
   - NEVER save, cache, or upload camera frames or video buffers. Store ONLY numeric session metrics in Supabase.
3. **Authentication & Security:**
   - Consumer login uses Supabase Phone OTP (Twilio Verify provider) with rate limiting and an Apple App Review test phone number hook.
   - Admin portal requires `profiles.role = 'super_admin'` enforced via PostgreSQL RLS and server-side middleware. NEVER expose `SUPABASE_SERVICE_ROLE_KEY` to client bundles or iOS.
4. **Payments & Billing:**
   - Digital Pro unlocks inside iOS MUST use Apple StoreKit 2 via RevenueCat (`pro_quarterly`, `pro_yearly`, `pro_lifetime`).
   - Stripe is used ONLY for web checkout and optional physical starter kits.
   - Both RevenueCat and Stripe webhooks write to a single `user_entitlements` table in Supabase.
5. **UX & Performance:**
   - Keep screen awake (`isIdleTimerDisabled = true`) during all active games/exercises.
   - Cap continuous ARKit sessions to 5 minutes max to prevent thermal throttling.

## 4. Agent Workflow Protocol
- Always run `/plan` and wait for human approval before modifying `supabase/migrations/` or Xcode project configuration.
- After editing `apps/admin-web`, verify login, user table, role toggle, and CMS CRUD using Antigravity's built-in browser agent.
- Keep TypeScript types (`packages/types` or generated `database.types.ts`) synchronized with Supabase migrations.
