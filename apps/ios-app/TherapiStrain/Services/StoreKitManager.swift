import Foundation
import Observation
import StoreKit

/// Native Apple StoreKit 2 manager for TherapiStrain Pro unlocks
/// (`pro_quarterly`, `pro_yearly`, `pro_lifetime`).
/// Complies with Apple App Store Guideline 3.1.1 (includes Restore Purchases).
@MainActor
@Observable
final class StoreKitManager {
    private(set) var products: [Product] = []
    private(set) var activeProductIDs: Set<String> = []
    private(set) var isPurchasing = false
    private(set) var statusMessage: String?

    var isProUnlocked: Bool { !activeProductIDs.isEmpty }

    @ObservationIgnored private var updatesTask: Task<Void, Never>?

    init() {
        updatesTask = listenForTransactions()
    }

    isolated deinit {
        updatesTask?.cancel()
    }

    func loadProducts() async {
        do {
            let loaded = try await Product.products(for: AppConfig.allProProductIDs)
            self.products = loaded.sorted { $0.price < $1.price }
            await refreshEntitlements()
        } catch {
            self.statusMessage = "Unable to load App Store products right now."
        }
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
                statusMessage = "TherapiStrain Pro unlocked!"
                return true
            case .userCancelled:
                return false
            case .pending:
                statusMessage = "Purchase pending approval."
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
            statusMessage = "Restore failed: \(error.localizedDescription)"
        }
    }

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
