import Foundation
import Observation
import StoreKit

/// Native Apple StoreKit 2 manager for TherapiStrain Pro unlocks
/// (`pro_quarterly`, `pro_yearly`, `pro_lifetime`).
/// Complies with Apple App Store Guideline 3.1.1 (includes Restore Purchases).
/// In `#if DEBUG` Simulator builds without a StoreKit scheme attached, supports
/// sandbox preview unlock so developers can test all Pro drills, videos, and recordings.
@MainActor
@Observable
final class StoreKitManager {
    private(set) var products: [Product] = []
    private(set) var activeProductIDs: Set<String> = []
    private(set) var isPurchasing = false
    private(set) var isLoadingProducts = false
    private(set) var statusMessage: String?

    #if DEBUG
    private var debugUnlockedTier: String? {
        didSet {
            if let debugUnlockedTier {
                UserDefaults.standard.set(debugUnlockedTier, forKey: "ts_debug_pro_tier_v1")
            } else {
                UserDefaults.standard.removeObject(forKey: "ts_debug_pro_tier_v1")
            }
        }
    }
    #endif

    var isProUnlocked: Bool {
        if !activeProductIDs.isEmpty { return true }
        #if DEBUG
        return debugUnlockedTier != nil
        #else
        return false
        #endif
    }

    var activePlanID: String? {
        if let first = activeProductIDs.first { return first }
        #if DEBUG
        return debugUnlockedTier
        #else
        return nil
        #endif
    }

    @ObservationIgnored private var updatesTask: Task<Void, Never>?

    init() {
        #if DEBUG
        self.debugUnlockedTier = UserDefaults.standard.string(forKey: "ts_debug_pro_tier_v1")
        #endif
        updatesTask = listenForTransactions()
    }

    isolated deinit {
        updatesTask?.cancel()
    }

    func product(for id: String) -> Product? {
        products.first { $0.id == id }
    }

    func displayPrice(for option: ProPlanOption) -> String {
        product(for: option.id)?.displayPrice ?? option.fallbackPrice
    }

    func loadProducts() async {
        isLoadingProducts = true
        defer { isLoadingProducts = false }
        do {
            let loaded = try await Product.products(for: AppConfig.allProProductIDs)
            self.products = loaded.sorted { $0.price < $1.price }
            await refreshEntitlements()
        } catch {
            self.statusMessage = "Unable to load App Store products right now."
        }
    }

    /// Purchases via native Apple StoreKit 2 when App Store / .storekit products are loaded.
    /// In `#if DEBUG` Simulator runs where `.storekit` isn't attached to the scheme yet,
    /// activates a local Xcode sandbox Pro preview so every Pro feature can be tested immediately.
    func purchasePlan(_ option: ProPlanOption) async -> Bool {
        if let liveProduct = product(for: option.id) {
            return await purchase(liveProduct)
        }

        // Retry loading StoreKit products once before falling back
        await loadProducts()
        if let liveProduct = product(for: option.id) {
            return await purchase(liveProduct)
        }

        #if DEBUG
        isPurchasing = true
        statusMessage = nil
        try? await Task.sleep(for: .milliseconds(450))
        debugUnlockedTier = option.id
        isPurchasing = false
        statusMessage = "\(option.name) unlocked (Xcode Simulator Sandbox)! All Pro games, 1.7× speed, research papers, videos, and coaching recordings are now active."
        return true
        #else
        statusMessage = "App Store pricing is temporarily unavailable. Check your connection and tap Retry."
        return false
        #endif
    }

    func purchase(_ product: Product) async -> Bool {
        isPurchasing = true
        statusMessage = nil
        defer { isPurchasing = false }

        do {
            let result = try await product.purchase()
            switch result {
            case .success(let verification):
                let transaction = try checkVerified(verification)
                await refreshEntitlements()
                await transaction.finish()
                statusMessage = "\(product.displayName) unlocked! Welcome to TherapiStrain Pro."
                return true
            case .userCancelled:
                return false
            case .pending:
                statusMessage = "Purchase pending Apple approval."
                return false
            @unknown default:
                return false
            }
        } catch {
            statusMessage = "Purchase could not be completed: \(error.localizedDescription)"
            return false
        }
    }

    func restorePurchases() async {
        isPurchasing = true
        statusMessage = nil
        defer { isPurchasing = false }

        do {
            try await AppStore.sync()
            await refreshEntitlements()
            statusMessage = isProUnlocked
                ? "Purchases restored — TherapiStrain Pro is active."
                : "No previous active Pro purchases found for this Apple ID."
        } catch {
            statusMessage = isProUnlocked
                ? "TherapiStrain Pro is active on this device."
                : "Restore failed: \(error.localizedDescription)"
        }
    }

    #if DEBUG
    func resetDebugPro() {
        debugUnlockedTier = nil
        statusMessage = "Reset to Free tier (Simulator preview)."
    }
    #endif

    func refreshEntitlements() async {
        var owned: Set<String> = []
        for await result in Transaction.currentEntitlements {
            if case .verified(let tx) = result,
               tx.revocationDate == nil,
               AppConfig.allProProductIDs.contains(tx.productID) {
                owned.insert(tx.productID)
            }
        }
        self.activeProductIDs = owned
    }

    private func listenForTransactions() -> Task<Void, Never> {
        Task.detached { [weak self] in
            for await result in Transaction.updates {
                if case .verified(let tx) = result {
                    await self?.refreshEntitlements()
                    await tx.finish()
                }
            }
        }
    }

    private func checkVerified<T>(_ result: VerificationResult<T>) throws -> T {
        switch result {
        case .unverified:
            throw StoreError.failedVerification
        case .verified(let safe):
            return safe
        }
    }

    enum StoreError: LocalizedError {
        case failedVerification
        var errorDescription: String? { "App Store transaction verification failed." }
    }
}
