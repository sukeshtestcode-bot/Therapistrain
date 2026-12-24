import Foundation
import Observation

/// Central observable state for TherapiStrain iOS:
/// - Supabase Email + Password auth (optional phone number)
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

    // MARK: - Auth (Email + Password via Supabase, Phone Optional)

    func signInWithEmailPassword(email: String, password: String) async throws {
        let normalized = email.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        var components = URLComponents(
            url: AppConfig.supabaseURL.appendingPathComponent("auth/v1/token"),
            resolvingAgainstBaseURL: false
        )!
        components.queryItems = [URLQueryItem(name: "grant_type", value: "password")]

        var req = URLRequest(url: components.url!)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.setValue(AppConfig.supabasePublishableKey, forHTTPHeaderField: "apikey")
        req.httpBody = try JSONSerialization.data(withJSONObject: [
            "email": normalized,
            "password": password,
        ])

        let (data, response) = try await URLSession.shared.data(for: req)
        guard let http = response as? HTTPURLResponse, (200...299).contains(http.statusCode) else {
            let friendly = Self.parseSupabaseError(data: data, fallback: "Invalid email address or password.")
            throw NSError(
                domain: "TherapiStrainAuth",
                code: (response as? HTTPURLResponse)?.statusCode ?? 1,
                userInfo: [NSLocalizedDescriptionKey: friendly]
            )
        }
        applyAuthResponse(data: data, fallbackEmail: normalized, fallbackName: nil, fallbackPhone: nil)
    }

    private static func parseSupabaseError(data: Data, fallback: String) -> String {
        guard let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {
            return fallback
        }
        let code = (json["error_code"] as? String ?? "").lowercased()
        let rawMsg = (json["msg"] as? String)
            ?? (json["error_description"] as? String)
            ?? (json["message"] as? String)
            ?? ""

        if code == "email_not_confirmed" || rawMsg.lowercased().contains("email not confirmed") {
            return "Your email is not confirmed yet. Click the confirmation link in your inbox (or turn off 'Confirm email' in Supabase Auth settings), then sign in."
        }
        if code == "invalid_credentials" || rawMsg.lowercased().contains("invalid login credentials") {
            return "Invalid email address or password."
        }
        if code == "user_already_exists" || rawMsg.lowercased().contains("already registered") {
            return "An account with this email already exists. Switch to Sign In instead."
        }
        return rawMsg.isEmpty ? fallback : rawMsg
    }

    func signUpWithEmailPassword(
        name: String,
        email: String,
        password: String,
        optionalPhone: String?
    ) async throws -> Bool {
        let normalized = email.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        let cleanName = name.trimmingCharacters(in: .whitespacesAndNewlines)
        let cleanPhone = optionalPhone?.trimmingCharacters(in: .whitespacesAndNewlines)

        let url = AppConfig.supabaseURL.appendingPathComponent("auth/v1/signup")
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.setValue(AppConfig.supabasePublishableKey, forHTTPHeaderField: "apikey")

        var meta: [String: Any] = ["display_name": cleanName]
        if let cleanPhone, !cleanPhone.isEmpty {
            meta["phone_number"] = cleanPhone
        }

        req.httpBody = try JSONSerialization.data(withJSONObject: [
            "email": normalized,
            "password": password,
            "data": meta,
        ])

        let (data, response) = try await URLSession.shared.data(for: req)
        guard let http = response as? HTTPURLResponse, (200...299).contains(http.statusCode) else {
            let friendly = Self.parseSupabaseError(data: data, fallback: "Unable to create account.")
            throw NSError(
                domain: "TherapiStrainAuth",
                code: (response as? HTTPURLResponse)?.statusCode ?? 2,
                userInfo: [NSLocalizedDescriptionKey: friendly]
            )
        }

        return applyAuthResponse(
            data: data,
            fallbackEmail: normalized,
            fallbackName: cleanName,
            fallbackPhone: cleanPhone
        )
    }

    @discardableResult
    private func applyAuthResponse(
        data: Data,
        fallbackEmail: String,
        fallbackName: String?,
        fallbackPhone: String?
    ) -> Bool {
        guard let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let token = json["access_token"] as? String,
              let user = json["user"] as? [String: Any],
              let uid = user["id"] as? String else {
            return false
        }
        let userMeta = user["user_metadata"] as? [String: Any]
        let metaName = userMeta?["display_name"] as? String
        let resolvedName = [fallbackName, metaName, fallbackEmail]
            .compactMap { $0?.trimmingCharacters(in: .whitespacesAndNewlines) }
            .first(where: { !$0.isEmpty }) ?? fallbackEmail

        self.accessToken = token
        self.userID = uid
        self.emailAddress = fallbackEmail
        self.phoneNumber = (fallbackPhone?.isEmpty == false) ? fallbackPhone : (userMeta?["phone_number"] as? String)
        self.displayName = resolvedName
        self.isSignedIn = true
        self.showAuthSheet = false
        self.authPromptReason = nil
        persistLocalCache()
        return true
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
