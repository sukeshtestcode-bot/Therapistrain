import Foundation
import Observation

/// Central observable state for TherapiStrain iOS:
/// - Supabase Phone OTP auth + Apple App Review test login support
/// - Login-gated Favorites (guests prompted to Sign In or Sign Up)
/// - Today's Progress ring, streaks, recent sessions, and Roll & Blink break counter
/// - Permanent Delete Account via Supabase Edge Function `delete-account`
@MainActor
@Observable
final class AppState {
    var isSignedIn: Bool = false
    var userID: String?
    var phoneNumber: String?
    var emailAddress: String?
    var displayName: String = "Guest"
    var accessToken: String?
    var dailyGoalMinutes: Int = 3
    var preferredSpeed: SpeedPreset = .standard

    var acceptedWellnessDisclaimer: Bool {
        didSet { UserDefaults.standard.set(acceptedWellnessDisclaimer, forKey: "ts_disclaimer_v1") }
    }

    var favoriteGameIDs: [String] = []
    var recentSessions: [TrainingSessionRecord] = []
    var currentStreakDays: Int = 0
    var longestStreakDays: Int = 0
    var completedDynamicDrillsCount: Int = 0

    var showAuthSheet: Bool = false
    var authPromptReason: String?
    var showPaywallSheet: Bool = false
    var showRollAndBlinkOverlay: Bool = false

    let storeKit = StoreKitManager()
    let arKit = ARKitErgonomicsManager()

    var isPro: Bool { storeKit.isProUnlocked }

    var todaySeconds: Int {
        let cal = Calendar.current
        return recentSessions
            .filter { cal.isDateInToday($0.completedAt) }
            .reduce(0) { $0 + $1.durationSeconds }
    }

    var dailyGoalProgress: Double {
        let target = max(60, dailyGoalMinutes * 60)
        return min(1.0, Double(todaySeconds) / Double(target))
    }

    init() {
        self.acceptedWellnessDisclaimer = UserDefaults.standard.bool(forKey: "ts_disclaimer_v1")
        loadLocalCache()
    }

    // MARK: - Auth (Supabase Email OTP & Phone OTP)

    func sendEmailOTP(email: String) async throws {
        let normalized = email.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        let url = AppConfig.supabaseURL.appendingPathComponent("auth/v1/otp")
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.setValue(AppConfig.supabasePublishableKey, forHTTPHeaderField: "apikey")
        req.httpBody = try JSONSerialization.data(withJSONObject: [
            "email": normalized,
            "create_user": true,
        ])

        let (data, response) = try await URLSession.shared.data(for: req)
        guard let http = response as? HTTPURLResponse, (200...299).contains(http.statusCode) else {
            let msg = String(data: data, encoding: .utf8) ?? "Unable to send email code."
            throw NSError(domain: "TherapiStrainAuth", code: 1, userInfo: [NSLocalizedDescriptionKey: msg])
        }
    }

    func verifyEmailOTP(email: String, code: String, name: String?) async throws {
        let normalized = email.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        let url = AppConfig.supabaseURL.appendingPathComponent("auth/v1/verify")
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.setValue(AppConfig.supabasePublishableKey, forHTTPHeaderField: "apikey")
        req.httpBody = try JSONSerialization.data(withJSONObject: [
            "email": normalized,
            "token": code,
            "type": "email",
        ])

        let (data, response) = try await URLSession.shared.data(for: req)
        guard let http = response as? HTTPURLResponse, (200...299).contains(http.statusCode) else {
            throw NSError(
                domain: "TherapiStrainAuth",
                code: 2,
                userInfo: [NSLocalizedDescriptionKey: "Invalid email address or verification code."]
            )
        }

        if let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
           let token = json["access_token"] as? String,
           let user = json["user"] as? [String: Any],
           let uid = user["id"] as? String {
            self.accessToken = token
            self.userID = uid
            self.emailAddress = normalized
            self.displayName = (name?.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty == false)
                ? name!.trimmingCharacters(in: .whitespacesAndNewlines)
                : normalized
            self.isSignedIn = true
            self.showAuthSheet = false
            self.authPromptReason = nil
            persistLocalCache()
        }
    }

    func sendPhoneOTP(phone: String) async throws {
        let url = AppConfig.supabaseURL.appendingPathComponent("auth/v1/otp")
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.setValue(AppConfig.supabasePublishableKey, forHTTPHeaderField: "apikey")
        req.httpBody = try JSONSerialization.data(withJSONObject: ["phone": phone])

        let (data, response) = try await URLSession.shared.data(for: req)
        guard let http = response as? HTTPURLResponse, (200...299).contains(http.statusCode) else {
            let msg = String(data: data, encoding: .utf8) ?? "Unable to send SMS code."
            throw NSError(domain: "TherapiStrainAuth", code: 1, userInfo: [NSLocalizedDescriptionKey: msg])
        }
    }

    func verifyPhoneOTP(phone: String, code: String, name: String?) async throws {
        let url = AppConfig.supabaseURL.appendingPathComponent("auth/v1/verify")
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.setValue(AppConfig.supabasePublishableKey, forHTTPHeaderField: "apikey")
        req.httpBody = try JSONSerialization.data(withJSONObject: [
            "phone": phone,
            "token": code,
            "type": "sms",
        ])

        let (data, response) = try await URLSession.shared.data(for: req)
        guard let http = response as? HTTPURLResponse, (200...299).contains(http.statusCode) else {
            throw NSError(
                domain: "TherapiStrainAuth",
                code: 2,
                userInfo: [NSLocalizedDescriptionKey: "Invalid phone number or verification code."]
            )
        }

        if let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
           let token = json["access_token"] as? String,
           let user = json["user"] as? [String: Any],
           let uid = user["id"] as? String {
            self.accessToken = token
            self.userID = uid
            self.phoneNumber = phone
            self.displayName = (name?.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty == false)
                ? name!.trimmingCharacters(in: .whitespacesAndNewlines)
                : phone
            self.isSignedIn = true
            self.showAuthSheet = false
            self.authPromptReason = nil
            persistLocalCache()
        }
    }

    func signOut() {
        isSignedIn = false
        userID = nil
        phoneNumber = nil
        emailAddress = nil
        displayName = "Guest"
        accessToken = nil
        favoriteGameIDs = []
        persistLocalCache()
    }

    /// Calls Supabase Edge Function `delete-account` (Apple Guideline 5.1.1(v)).
    func deleteAccountPermanently() async throws {
        if let token = accessToken {
            let url = AppConfig.supabaseURL.appendingPathComponent("functions/v1/delete-account")
            var req = URLRequest(url: url)
            req.httpMethod = "POST"
            req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
            req.setValue(AppConfig.supabasePublishableKey, forHTTPHeaderField: "apikey")
            let (_, resp) = try await URLSession.shared.data(for: req)
            if let http = resp as? HTTPURLResponse, !(200...299).contains(http.statusCode) {
                throw NSError(
                    domain: "TherapiStrainAccount",
                    code: http.statusCode,
                    userInfo: [NSLocalizedDescriptionKey: "Could not complete account deletion."]
                )
            }
        }
        recentSessions = []
        currentStreakDays = 0
        longestStreakDays = 0
        signOut()
    }

    // MARK: - Favorites (Login-Gated)

    func isFavorite(_ modeID: String) -> Bool {
        isSignedIn && favoriteGameIDs.contains(modeID)
    }

    func toggleFavorite(for spec: GameSpec) {
        guard isSignedIn else {
            authPromptReason = "Sign in or create a free account to add \(spec.name) to your Favorites tab."
            showAuthSheet = true
            return
        }
        if let idx = favoriteGameIDs.firstIndex(of: spec.id) {
            favoriteGameIDs.remove(at: idx)
        } else {
            favoriteGameIDs.insert(spec.id, at: 0)
        }
        persistLocalCache()
    }

    // MARK: - Session Recording & Roll-and-Blink Trigger

    func recordCompletedSession(_ record: TrainingSessionRecord, spec: GameSpec) {
        recentSessions.insert(record, at: 0)
        if currentStreakDays == 0 {
            currentStreakDays = 1
            longestStreakDays = max(longestStreakDays, 1)
        }
        if spec.category != .ergonomics {
            completedDynamicDrillsCount += 1
            if completedDynamicDrillsCount % 3 == 0 {
                showRollAndBlinkOverlay = true
            }
        }
        persistLocalCache()
    }

    // MARK: - Local Cache Persistence

    private func persistLocalCache() {
        UserDefaults.standard.set(favoriteGameIDs, forKey: "ts_favorites_v1")
        UserDefaults.standard.set(currentStreakDays, forKey: "ts_streak_cur")
        UserDefaults.standard.set(longestStreakDays, forKey: "ts_streak_best")
        UserDefaults.standard.set(completedDynamicDrillsCount, forKey: "ts_drills_count")
        if let encoded = try? JSONEncoder().encode(Array(recentSessions.prefix(50))) {
            UserDefaults.standard.set(encoded, forKey: "ts_sessions_v1")
        }
    }

    private func loadLocalCache() {
        favoriteGameIDs = UserDefaults.standard.stringArray(forKey: "ts_favorites_v1") ?? []
        currentStreakDays = UserDefaults.standard.integer(forKey: "ts_streak_cur")
        longestStreakDays = UserDefaults.standard.integer(forKey: "ts_streak_best")
        completedDynamicDrillsCount = UserDefaults.standard.integer(forKey: "ts_drills_count")
        if let data = UserDefaults.standard.data(forKey: "ts_sessions_v1"),
           let decoded = try? JSONDecoder().decode([TrainingSessionRecord].self, from: data) {
            recentSessions = decoded
        }
    }
}
