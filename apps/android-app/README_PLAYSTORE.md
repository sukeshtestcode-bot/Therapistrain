# TherapiStrain Android — Google Play Launch Guide

Native Kotlin + Jetpack Compose Android app (`com.therapistrain.app`) synced in real time with the **TherapiStrain Web App** and **iOS App** via the shared **Supabase Production** database (`wrvrkhiryfqdfhcsduwo`).

## Features Included (100% Parity with Web & iOS)
- **23 Dynamic Vision, Color Blindness & Calm Screen Recovery Drills** rendered with crisp Compose vector `Canvas` graphics + `FLAG_KEEP_SCREEN_ON` wake lock.
- **Shared Supabase Production Auth & Two-Way Cloud Sync:** Email + Password (optional phone), Profiles, Training Sessions, Favorites, Weekly Plans, Daily Eye Comfort Logs, and unified Pro Entitlements (honoring Stripe Web, Google Play Billing, & Apple StoreKit).
- **Google Play Billing v7 (`BillingClient`):** `pro_quarterly` ($14.99 / 3 mos), `pro_yearly` ($39.99 / yr), `pro_lifetime` ($49.99 one-time) + instant Debug Emulator sandbox preview.
- **Voice Coach & Soothing Spa Audio:** Native Android `TextToSpeech` + synthesized ambient pad + 24-second Roll & Blink break overlay every 3 completed drills.
- **Details of Vision:** Interactive 7-part Human Eye Anatomy diagram, 6 playable animated Vision Science videos, and searchable peer-reviewed research papers.
- **Google Play Compliance:** First-launch general wellness disclaimer, in-app **Settings → Delete Account Permanently**, zero camera/video storage, and live Privacy/Terms/Support URLs.

## Opening & Running in Android Studio (Mac)
1. Download & install **Android Studio** (free, includes JDK + Android SDK + Emulator): https://developer.android.com/studio
2. Open Android Studio → click **Open** → select this folder:
   `apps/android-app`
3. Wait ~1–2 minutes for Gradle Sync to finish.
4. Click the **▶ Run** button at the top bar to launch **TherapiStrain** in the Android Emulator.

## Publishing to Google Play Store ($25 One-Time Fee)
1. Register your Google Play Console Developer account ($25 one-time): https://play.google.com/console/signup
2. In Play Console → **Create App** (`TherapiStrain`, App, Free) and set Privacy Policy URL to `https://admin-web-rho-tan.vercel.app/privacy`.
3. Under **Monetize → Products**, create matching product IDs:
   - Subscriptions: `pro_quarterly` ($14.99 / 3 mos), `pro_yearly` ($39.99 / yr)
   - In-app product: `pro_lifetime` ($49.99 one-time)
4. In Android Studio → **Build → Generate Signed App Bundle / APK → Android App Bundle (`.aab`)** → create a new upload keystore (save the keystore & password safely!).
5. Upload the signed `.aab` to **Play Console → Testing → Internal testing** (or Closed testing) and then submit for Production review.
