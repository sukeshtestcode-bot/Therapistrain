package com.therapistrain.app.services

import android.app.Activity
import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.PurchasesUpdatedListener
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams
import com.therapistrain.app.BuildConfig
import com.therapistrain.app.data.AppConfig
import com.therapistrain.app.data.ProPlanOption

/**
 * Native Google Play Billing v7 manager for TherapiStrain Pro unlocks
 * (`pro_quarterly`, `pro_yearly`, `pro_lifetime`).
 * Complies with Google Play Payments Policy for in-app digital unlocks,
 * and includes a DEBUG-only Emulator sandbox unlock for immediate testing.
 */
class PlayBillingManager(context: Context) : PurchasesUpdatedListener {
    private val prefs = context.getSharedPreferences("ts_billing", Context.MODE_PRIVATE)
    private val productMap = mutableMapOf<String, ProductDetails>()

    var activePlayProductIds by mutableStateOf<Set<String>>(emptySet())
        private set
    var debugProTier by mutableStateOf<String?>(
        if (BuildConfig.DEBUG) prefs.getString("debug_pro_tier", null) else null
    )
        private set
    var isPurchasing by mutableStateOf(false)
        private set
    var statusMessage by mutableStateOf<String?>(null)
        private set

    val isPlayProUnlocked: Boolean
        get() = activePlayProductIds.isNotEmpty() || (BuildConfig.DEBUG && debugProTier != null)

    val activePlanId: String?
        get() = activePlayProductIds.firstOrNull() ?: if (BuildConfig.DEBUG) debugProTier else null

    private val billingClient: BillingClient = BillingClient.newBuilder(context.applicationContext)
        .setListener(this)
        .enablePendingPurchases()
        .build()

    fun connect() {
        if (billingClient.isReady) {
            queryCatalogAndPurchases()
            return
        }
        billingClient.startConnection(object : BillingClientStateListener {
            override fun onBillingSetupFinished(result: BillingResult) {
                if (result.responseCode == BillingClient.BillingResponseCode.OK) {
                    queryCatalogAndPurchases()
                }
            }

            override fun onBillingServiceDisconnected() {
                // Reconnects lazily when user opens Pro Hub
            }
        })
    }

    fun displayPrice(option: ProPlanOption): String {
        val details = productMap[option.id] ?: return option.fallbackPrice
        return details.subscriptionOfferDetails
            ?.firstOrNull()
            ?.pricingPhases
            ?.pricingPhaseList
            ?.firstOrNull()
            ?.formattedPrice
            ?: details.oneTimePurchaseOfferDetails?.formattedPrice
            ?: option.fallbackPrice
    }

    fun purchasePlan(activity: Activity?, option: ProPlanOption) {
        statusMessage = null
        val details = productMap[option.id]
        if (billingClient.isReady && details != null && activity != null) {
            isPurchasing = true
            val productParamsBuilder = BillingFlowParams.ProductDetailsParams.newBuilder()
                .setProductDetails(details)
            details.subscriptionOfferDetails?.firstOrNull()?.offerToken?.let { token ->
                productParamsBuilder.setOfferToken(token)
            }
            val flowParams = BillingFlowParams.newBuilder()
                .setProductDetailsParamsList(listOf(productParamsBuilder.build()))
                .build()
            val result = billingClient.launchBillingFlow(activity, flowParams)
            if (result.responseCode != BillingClient.BillingResponseCode.OK) {
                isPurchasing = false
                statusMessage = "Google Play checkout error: ${result.debugMessage}"
            }
            return
        }

        if (BuildConfig.DEBUG) {
            debugProTier = option.id
            prefs.edit().putString("debug_pro_tier", option.id).apply()
            statusMessage = "${option.name} unlocked (Android Emulator Sandbox)! All Pro games, 1.7× speed, videos, research, and coaching recordings are active."
        } else {
            statusMessage = "Google Play products are loading. Please ensure you're signed into Google Play and retry."
            connect()
        }
    }

    fun restorePurchases() {
        statusMessage = null
        if (!billingClient.isReady) {
            connect()
        }
        queryCatalogAndPurchases()
        statusMessage = if (isPlayProUnlocked) {
            "Purchases restored — TherapiStrain Pro is active."
        } else {
            "Checked Google Play purchases. If you subscribed on Web via Stripe, tap Sync Cloud Data in Settings."
        }
    }

    fun resetDebugPro() {
        if (!BuildConfig.DEBUG) return
        debugProTier = null
        prefs.edit().remove("debug_pro_tier").apply()
        statusMessage = "Reset to Free tier (Emulator preview)."
    }

    private fun queryCatalogAndPurchases() {
        // Query Subscriptions (Quarterly & Yearly)
        val subParams = QueryProductDetailsParams.newBuilder()
            .setProductList(
                listOf(AppConfig.PRODUCT_QUARTERLY, AppConfig.PRODUCT_YEARLY).map { id ->
                    QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(id)
                        .setProductType(BillingClient.ProductType.SUBS)
                        .build()
                }
            ).build()
        billingClient.queryProductDetailsAsync(subParams) { res, list ->
            if (res.responseCode == BillingClient.BillingResponseCode.OK) {
                list.forEach { productMap[it.productId] = it }
            }
        }

        // Query One-Time Lifetime Unlock
        val inAppParams = QueryProductDetailsParams.newBuilder()
            .setProductList(
                listOf(
                    QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(AppConfig.PRODUCT_LIFETIME)
                        .setProductType(BillingClient.ProductType.INAPP)
                        .build()
                )
            ).build()
        billingClient.queryProductDetailsAsync(inAppParams) { res, list ->
            if (res.responseCode == BillingClient.BillingResponseCode.OK) {
                list.forEach { productMap[it.productId] = it }
            }
        }

        // Query Active Purchases
        val owned = mutableSetOf<String>()
        billingClient.queryPurchasesAsync(
            QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.SUBS).build()
        ) { res, purchases ->
            if (res.responseCode == BillingClient.BillingResponseCode.OK) {
                purchases.filter { it.purchaseState == Purchase.PurchaseState.PURCHASED }
                    .forEach { p ->
                        owned.addAll(p.products)
                        acknowledgeIfNeeded(p)
                    }
                activePlayProductIds = activePlayProductIds + owned
            }
        }
        billingClient.queryPurchasesAsync(
            QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build()
        ) { res, purchases ->
            if (res.responseCode == BillingClient.BillingResponseCode.OK) {
                purchases.filter { it.purchaseState == Purchase.PurchaseState.PURCHASED }
                    .forEach { p ->
                        owned.addAll(p.products)
                        acknowledgeIfNeeded(p)
                    }
                activePlayProductIds = activePlayProductIds + owned
            }
        }
    }

    override fun onPurchasesUpdated(result: BillingResult, purchases: MutableList<Purchase>?) {
        isPurchasing = false
        if (result.responseCode == BillingClient.BillingResponseCode.OK && purchases != null) {
            val newIds = mutableSetOf<String>()
            for (p in purchases) {
                if (p.purchaseState == Purchase.PurchaseState.PURCHASED) {
                    newIds.addAll(p.products)
                    acknowledgeIfNeeded(p)
                }
            }
            if (newIds.isNotEmpty()) {
                activePlayProductIds = activePlayProductIds + newIds
                statusMessage = "TherapiStrain Pro unlocked via Google Play!"
            }
        } else if (result.responseCode != BillingClient.BillingResponseCode.USER_CANCELED) {
            statusMessage = "Purchase could not be completed: ${result.debugMessage}"
        }
    }

    private fun acknowledgeIfNeeded(purchase: Purchase) {
        if (!purchase.isAcknowledged) {
            val params = AcknowledgePurchaseParams.newBuilder()
                .setPurchaseToken(purchase.purchaseToken)
                .build()
            billingClient.acknowledgePurchase(params) {}
        }
    }

    fun endConnection() {
        runCatching { billingClient.endConnection() }
    }
}
