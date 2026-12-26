# Keep BillingClient and OkHttp classes for release builds
-keep class com.android.billingclient.** { *; }
-dontwarn okhttp3.**
-dontwarn okio.**
