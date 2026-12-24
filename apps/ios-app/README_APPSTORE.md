# TherapiStrain iOS — App Store Submission Guide

## Live Cloud Resources Already Provisioned
- **Supabase Production Project:** `therapistrain-prod` (`https://wrvrkhiryfqdfhcsduwo.supabase.co`)
- **Edge Functions Deployed:**
  - `https://wrvrkhiryfqdfhcsduwo.supabase.co/functions/v1/delete-account` (Apple Guideline 5.1.1(v))
  - `https://wrvrkhiryfqdfhcsduwo.supabase.co/functions/v1/revenuecat-webhook` (StoreKit 2 entitlement sync)
- **Public App Store Connect URLs:**
  - Privacy Policy: `https://admin-web-rho-tan.vercel.app/privacy`
  - Terms & Wellness Notice: `https://admin-web-rho-tan.vercel.app/terms`
  - Support URL: `https://admin-web-rho-tan.vercel.app/support`

---

## Step-by-Step Submission Checklist
1. **Install Full Xcode** from the Mac App Store (free) and open once to accept the license.
2. **Enroll in the Apple Developer Program (\$99/year):** https://developer.apple.com/programs/enroll/
3. **Configure Phone OTP SMS in Supabase Dashboard:**
   - Open Supabase → **Authentication → Providers → Phone** → enable **Twilio Verify** (or Vonage).
   - Add an **Apple App Review test phone number & static 6-digit OTP** in **Phone → Test Phone Numbers** (include those exact credentials in App Store Connect → App Review Information).
4. **Configure App Store Connect + RevenueCat:**
   - Create App ID `com.therapistrain.app` in App Store Connect.
   - Create In-App Purchase products matching `TherapiStrain.storekit`:
     - `pro_quarterly` (Auto-Renewable Subscription, 3 months)
     - `pro_yearly` (Auto-Renewable Subscription, 1 year)
     - `pro_lifetime` (Non-Consumable)
   - In RevenueCat, add your iOS app + point the webhook to `https://wrvrkhiryfqdfhcsduwo.supabase.co/functions/v1/revenuecat-webhook` with a `Bearer <REVENUECAT_WEBHOOK_SECRET>` header (set `REVENUECAT_WEBHOOK_SECRET` in Supabase → Edge Functions → Secrets).
5. **Open, Test & Archive in Xcode:**
   - Double-click `apps/ios-app/TherapiStrain.xcodeproj`.
   - Select the **TherapiStrain** target → **Signing & Capabilities** → pick your Apple Developer Team → add **In-App Purchase** capability.
   - Test locally on Simulator/iPhone using `TherapiStrain.storekit` (Edit Scheme → Run → StoreKit Configuration).
   - Switch destination to **Any iOS Device (arm64)** → **Product → Archive** → **Distribute App → App Store Connect → Upload**.
6. **TestFlight & Submit for App Store Review:**
   - Verify on a real iPhone via TestFlight: Phone OTP login, StoreKit 2 Sandbox purchase + **Restore Purchases**, eyes-closed voice guidance, and **Settings → Delete Account**.
   - Complete App Store Connect metadata (Age Rating `4+`, Privacy Nutrition Label declaring zero camera video storage, Privacy/Support URLs, 6.9" & 6.5" screenshots, and App Review test phone + OTP) → click **Submit for Review**.
