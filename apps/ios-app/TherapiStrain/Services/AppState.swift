import Foundation
import Observation
import Security

/// Lightweight Keychain storage for Supabase refresh token so iOS stays signed in
/// across Xcode launches and automatically syncs with Web production.
private enum KeychainTokenStore {
    private static let service = "com.therapistrain.supabase"
    private static let refreshKey = "refresh_token"
    private static let emailKey = "account_email"

    static func save(refreshToken: String, email: String?) {
        setValue(refreshToken, for: refreshKey)
        if let email, !email.isEmpty {
            setValue(email, for: emailKey)
        }
    }

    static func loadRefreshToken() -> String? { getValue(for: refreshKey) }
    static func loadEmail() -> String? { getValue(for: emailKey) }

    static func clear() {
        deleteValue(for: refreshKey)
        deleteValue(for: emailKey)
    }

    private static func setValue(_ value: String, for account: String) {
        let data = Data(value.utf8)
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
        ]
        SecItemDelete(query as CFDictionary)
        var attrs = query
        attrs[kSecValueData as String] = data
        attrs[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        SecItemAdd(attrs as CFDictionary, nil)
    }

    private static func getValue(for account: String) -> String? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne,
        ]
        var result: AnyObject?
        guard SecItemCopyMatching(query as CFDictionary, &result) == errSecSuccess,
              let data = result as? Data,
              let str = String(data: data, encoding: .utf8) else {
            return nil
        }
        return str
    }

    private static func deleteValue(for account: String) {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
        ]
        SecItemDelete(query as CFDictionary)
    }
}

/// Central observable state for TherapiStrain iOS with full two-way Supabase Production sync:
/// - Shared Supabase Email + Password auth (optional phone number) + Keychain session restore
/// - Real-time sync of Profiles, Training Sessions, Favorites, Weekly Plans, Eye Comfort Logs, & Pro Entitlements
/// - Login-gated Favorites, Today's Progress ring, Streaks, and Roll & Blink break counter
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
    var refreshToken: String?
    var cloudRole: String = "free_user"
    var hasCloudPro: Bool = false
    var cloudActivePlanTier: String? = nil
    var isSyncingCloud: Bool = false
    var lastSyncedAt: Date?

    var dailyGoalMinutes: Int = 3 {
        didSet {
            persistLocalCache()
            if !suppressCloudWrite {
                Task { await pushProfilePreferencesToSupabase() }
            }
        }
    }
    var preferredSpeed: SpeedPreset = .standard {
        didSet {
            persistLocalCache()
            if !suppressCloudWrite {
                Task { await pushProfilePreferencesToSupabase() }
            }
        }
    }

    var acceptedWellnessDisclaimer: Bool {
        didSet { UserDefaults.standard.set(acceptedWellnessDisclaimer, forKey: "ts_disclaimer_v1") }
    }

    var favoriteGameIDs: [String] = []
    var recentSessions: [TrainingSessionRecord] = []
    var comfortLogs: [ComfortLogEntry] = []
    var weeklyPlan: [WeekdaySlot: [String]] = [:]
    var currentStreakDays: Int = 0
    var longestStreakDays: Int = 0
    var completedDynamicDrillsCount: Int = 0

    var showAuthSheet: Bool = false
    var authPromptReason: String?
    var showPaywallSheet: Bool = false
    var showRollAndBlinkOverlay: Bool = false

    let storeKit = StoreKitManager()
    let arKit = ARKitErgonomicsManager()

    private var suppressCloudWrite = false

    var isPro: Bool {
        storeKit.isProUnlocked
            || hasCloudPro
            || cloudRole == "super_admin"
            || cloudRole == "pro_user"
    }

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

    var averageAccuracyPct: Int? {
        let vals = recentSessions.compactMap(\.accuracyPct)
        guard !vals.isEmpty else { return nil }
        return Int((vals.reduce(0, +) / Double(vals.count)).rounded())
    }

    var averageReactionMs: Int? {
        let vals = recentSessions.compactMap(\.avgReactionMs)
        guard !vals.isEmpty else { return nil }
        return vals.reduce(0, +) / vals.count
    }

    init() {
        self.acceptedWellnessDisclaimer = UserDefaults.standard.bool(forKey: "ts_disclaimer_v1")
        suppressCloudWrite = true
        loadLocalCache()
        if weeklyPlan.isEmpty {
            applyBalancedWeeklyPreset(pushToCloud: false)
        }
        suppressCloudWrite = false
    }

    // MARK: - Auth (Email + Password via Shared Supabase Production)

    func restoreSessionAndSync() async {
        guard let savedRefresh = KeychainTokenStore.loadRefreshToken() else { return }
        var components = URLComponents(
            url: AppConfig.supabaseURL.appendingPathComponent("auth/v1/token"),
            resolvingAgainstBaseURL: false
        )!
        components.queryItems = [URLQueryItem(name: "grant_type", value: "refresh_token")]

        var req = URLRequest(url: components.url!)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.setValue(AppConfig.supabasePublishableKey, forHTTPHeaderField: "apikey")
        req.httpBody = try? JSONSerialization.data(withJSONObject: [
            "refresh_token": savedRefresh,
        ])

        guard let (data, response) = try? await URLSession.shared.data(for: req),
              let http = response as? HTTPURLResponse,
              (200...299).contains(http.statusCode) else {
            return
        }

        if applyAuthResponse(
            data: data,
            fallbackEmail: KeychainTokenStore.loadEmail() ?? "",
            fallbackName: nil,
            fallbackPhone: nil
        ) {
            await syncFromSupabase()
        }
    }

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
        if applyAuthResponse(data: data, fallbackEmail: normalized, fallbackName: nil, fallbackPhone: nil) {
            await syncFromSupabase()
        }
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

        let signedInNow = applyAuthResponse(
            data: data,
            fallbackEmail: normalized,
            fallbackName: cleanName,
            fallbackPhone: cleanPhone
        )
        if signedInNow {
            await pushInitialProfileMetadataToSupabase(name: cleanName, phone: cleanPhone)
            await syncFromSupabase()
        }
        return signedInNow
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
        let resolvedEmail = (user["email"] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines)
            ?? fallbackEmail
        let resolvedName = [fallbackName, metaName, resolvedEmail]
            .compactMap { $0?.trimmingCharacters(in: .whitespacesAndNewlines) }
            .first(where: { !$0.isEmpty }) ?? resolvedEmail

        self.accessToken = token
        if let rt = json["refresh_token"] as? String, !rt.isEmpty {
            self.refreshToken = rt
            KeychainTokenStore.save(refreshToken: rt, email: resolvedEmail)
        }
        self.userID = uid
        self.emailAddress = resolvedEmail
        self.phoneNumber = (fallbackPhone?.isEmpty == false) ? fallbackPhone : (userMeta?["phone_number"] as? String)
        self.displayName = resolvedName
        self.isSignedIn = true
        self.showAuthSheet = false
        self.authPromptReason = nil
        persistLocalCache()
        return true
    }

    func signOut() {
        KeychainTokenStore.clear()
        isSignedIn = false
        userID = nil
        phoneNumber = nil
        emailAddress = nil
        displayName = "Guest"
        accessToken = nil
        refreshToken = nil
        cloudRole = "free_user"
        hasCloudPro = false
        cloudActivePlanTier = nil
        lastSyncedAt = nil
        favoriteGameIDs = []
        recentSessions = []
        comfortLogs = []
        currentStreakDays = 0
        longestStreakDays = 0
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
        signOut()
    }

    // MARK: - Two-Way Supabase Cloud Sync (Shared with Web Production)

    private func authorizedRESTRequest(
        path: String,
        queryItems: [URLQueryItem] = [],
        method: String = "GET",
        prefer: String? = nil,
        body: Any? = nil
    ) -> URLRequest? {
        guard let token = accessToken, !token.isEmpty else { return nil }
        var components = URLComponents(
            url: AppConfig.supabaseURL.appendingPathComponent("rest/v1/\(path)"),
            resolvingAgainstBaseURL: false
        )!
        if !queryItems.isEmpty {
            components.queryItems = queryItems
        }
        guard let url = components.url else { return nil }
        var req = URLRequest(url: url)
        req.httpMethod = method
        req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        req.setValue(AppConfig.supabasePublishableKey, forHTTPHeaderField: "apikey")
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        if let prefer {
            req.setValue(prefer, forHTTPHeaderField: "Prefer")
        }
        if let body {
            req.httpBody = try? JSONSerialization.data(withJSONObject: body)
        }
        return req
    }

    /// Pulls profile, entitlements, sessions, favorites, weekly plan, and comfort logs from Supabase.
    func syncFromSupabase() async {
        guard isSignedIn, let uid = userID, accessToken != nil else { return }
        isSyncingCloud = true
        defer { isSyncingCloud = false }

        async let profileTask: Void = fetchProfileFromSupabase(uid: uid)
        async let entitlementsTask: Void = fetchEntitlementsFromSupabase(uid: uid)
        async let sessionsTask: Void = fetchSessionsFromSupabase(uid: uid)
        async let favoritesTask: Void = fetchFavoritesFromSupabase(uid: uid)
        async let planTask: Void = fetchWeeklyPlanFromSupabase(uid: uid)
        async let comfortTask: Void = fetchComfortLogsFromSupabase(uid: uid)

        _ = await (profileTask, entitlementsTask, sessionsTask, favoritesTask, planTask, comfortTask)
        lastSyncedAt = Date()
        persistLocalCache()
    }

    private func fetchProfileFromSupabase(uid: String) async {
        guard let req = authorizedRESTRequest(
            path: "profiles",
            queryItems: [
                URLQueryItem(name: "id", value: "eq.\(uid)"),
                URLQueryItem(name: "select", value: "*"),
                URLQueryItem(name: "limit", value: "1"),
            ]
        ),
        let (data, resp) = try? await URLSession.shared.data(for: req),
        let http = resp as? HTTPURLResponse, (200...299).contains(http.statusCode),
        let rows = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]],
        let row = rows.first else {
            return
        }

        suppressCloudWrite = true
        defer { suppressCloudWrite = false }

        if let name = row["display_name"] as? String, !name.trimmingCharacters(in: .whitespaces).isEmpty {
            displayName = name
        }
        if let phone = row["phone_number"] as? String, !phone.isEmpty {
            phoneNumber = phone
        }
        if let role = row["role"] as? String {
            cloudRole = role
        }
        if let goal = row["daily_goal_minutes"] as? Int, (1...60).contains(goal) {
            dailyGoalMinutes = goal
        }
        if let speedRaw = row["preferred_speed_preset"] as? String {
            preferredSpeed = Self.mapWebSpeedToIOS(speedRaw)
        }
        if let cur = row["current_streak_days"] as? Int {
            currentStreakDays = cur
        }
        if let best = row["longest_streak_days"] as? Int {
            longestStreakDays = best
        }
    }

    private func fetchEntitlementsFromSupabase(uid: String) async {
        guard let req = authorizedRESTRequest(
            path: "user_entitlements",
            queryItems: [
                URLQueryItem(name: "user_id", value: "eq.\(uid)"),
                URLQueryItem(name: "select", value: "plan_tier,status,expires_at"),
            ]
        ),
        let (data, resp) = try? await URLSession.shared.data(for: req),
        let http = resp as? HTTPURLResponse, (200...299).contains(http.statusCode),
        let rows = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]] else {
            return
        }

        let now = Date()
        let activeRow = rows.first { row in
            let tier = (row["plan_tier"] as? String) ?? "free"
            let status = (row["status"] as? String) ?? ""
            guard tier != "free", ["active", "trialing", "grace_period"].contains(status) else {
                return false
            }
            if let expStr = row["expires_at"] as? String, let expDate = Self.parseISO8601(expStr) {
                return expDate > now
            }
            return true
        }
        hasCloudPro = activeRow != nil
        cloudActivePlanTier = activeRow?["plan_tier"] as? String
    }

    private func fetchSessionsFromSupabase(uid: String) async {
        guard let req = authorizedRESTRequest(
            path: "training_sessions",
            queryItems: [
                URLQueryItem(name: "user_id", value: "eq.\(uid)"),
                URLQueryItem(name: "order", value: "completed_at.desc"),
                URLQueryItem(name: "limit", value: "50"),
            ]
        ),
        let (data, resp) = try? await URLSession.shared.data(for: req),
        let http = resp as? HTTPURLResponse, (200...299).contains(http.statusCode),
        let rows = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]] else {
            return
        }

        let mapped: [TrainingSessionRecord] = rows.compactMap { row in
            guard let idStr = row["id"] as? String,
                  let uuid = UUID(uuidString: idStr),
                  let mode = row["mode"] as? String else { return nil }
            let duration = (row["duration_seconds"] as? Int) ?? 30
            let score = (row["score"] as? Int) ?? 0
            let acc = row["accuracy_pct"] as? Double
            let rt = row["avg_reaction_ms"] as? Int
            let blinks = row["blink_count_total"] as? Int
            let dist = row["avg_viewing_distance_cm"] as? Double
            let completed = (row["completed_at"] as? String).flatMap(Self.parseISO8601) ?? Date()
            let title = GameSpec.byID(mode)?.name ?? mode.replacingOccurrences(of: "_", with: " ").capitalized
            return TrainingSessionRecord(
                id: uuid,
                modeID: mode,
                title: title,
                durationSeconds: duration,
                score: score,
                accuracyPct: acc,
                avgReactionMs: rt,
                blinkCount: blinks,
                avgViewingDistanceCm: dist,
                completedAt: completed
            )
        }
        recentSessions = mapped
    }

    private func fetchFavoritesFromSupabase(uid: String) async {
        guard let req = authorizedRESTRequest(
            path: "user_favorites",
            queryItems: [
                URLQueryItem(name: "user_id", value: "eq.\(uid)"),
                URLQueryItem(name: "select", value: "game_mode"),
                URLQueryItem(name: "order", value: "created_at.desc"),
            ]
        ),
        let (data, resp) = try? await URLSession.shared.data(for: req),
        let http = resp as? HTTPURLResponse, (200...299).contains(http.statusCode),
        let rows = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]] else {
            return
        }
        favoriteGameIDs = rows.compactMap { $0["game_mode"] as? String }
    }

    private func fetchWeeklyPlanFromSupabase(uid: String) async {
        guard let req = authorizedRESTRequest(
            path: "weekly_plans",
            queryItems: [
                URLQueryItem(name: "user_id", value: "eq.\(uid)"),
                URLQueryItem(name: "select", value: "plan_json"),
                URLQueryItem(name: "limit", value: "1"),
            ]
        ),
        let (data, resp) = try? await URLSession.shared.data(for: req),
        let http = resp as? HTTPURLResponse, (200...299).contains(http.statusCode),
        let rows = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]],
        let planJSON = rows.first?["plan_json"] as? [String: Any],
        let daysObj = planJSON["days"] as? [String: Any] else {
            return
        }

        var parsed: [WeekdaySlot: [String]] = [:]
        for slot in WeekdaySlot.allCases {
            let webKey = slot.rawValue.lowercased()
            if let dayDict = daysObj[webKey] as? [String: Any] {
                let isRest = (dayDict["isRestDay"] as? Bool) ?? false
                let drills = isRest ? [] : ((dayDict["drills"] as? [String]) ?? [])
                parsed[slot] = drills
            }
        }
        if !parsed.isEmpty {
            weeklyPlan = parsed
        }
    }

    private func fetchComfortLogsFromSupabase(uid: String) async {
        guard let req = authorizedRESTRequest(
            path: "daily_comfort_logs",
            queryItems: [
                URLQueryItem(name: "user_id", value: "eq.\(uid)"),
                URLQueryItem(name: "order", value: "log_date.desc"),
                URLQueryItem(name: "limit", value: "20"),
            ]
        ),
        let (data, resp) = try? await URLSession.shared.data(for: req),
        let http = resp as? HTTPURLResponse, (200...299).contains(http.statusCode),
        let rows = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]] else {
            return
        }

        comfortLogs = rows.compactMap { row in
            guard let idStr = row["id"] as? String,
                  let uuid = UUID(uuidString: idStr),
                  let dateKey = row["log_date"] as? String else { return nil }
            let strain = (row["eye_strain_score"] as? Int) ?? 4
            let dryness = (row["dryness_score"] as? Int) ?? 4
            let screen = (row["screen_hours_estimate"] as? Double) ?? 6.0
            let notes = (row["notes"] as? String) ?? ""
            let created = (row["created_at"] as? String).flatMap(Self.parseISO8601) ?? Date()
            return ComfortLogEntry(
                id: uuid,
                dateKey: dateKey,
                eyeStrainScore: strain,
                drynessScore: dryness,
                screenHours: screen,
                notes: notes,
                updatedAt: created
            )
        }
    }

    private func pushInitialProfileMetadataToSupabase(name: String, phone: String?) async {
        guard let uid = userID else { return }
        var payload: [String: Any] = [
            "display_name": name,
            "wellness_disclaimer_accepted_at": ISO8601DateFormatter().string(from: Date()),
        ]
        if let phone, !phone.isEmpty {
            payload["phone_number"] = phone
        }
        guard let req = authorizedRESTRequest(
            path: "profiles",
            queryItems: [URLQueryItem(name: "id", value: "eq.\(uid)")],
            method: "PATCH",
            body: payload
        ) else { return }
        _ = try? await URLSession.shared.data(for: req)
    }

    private func pushProfilePreferencesToSupabase() async {
        guard isSignedIn, let uid = userID else { return }
        let payload: [String: Any] = [
            "daily_goal_minutes": dailyGoalMinutes,
            "preferred_speed_preset": Self.mapIOSSpeedToWeb(preferredSpeed),
        ]
        guard let req = authorizedRESTRequest(
            path: "profiles",
            queryItems: [URLQueryItem(name: "id", value: "eq.\(uid)")],
            method: "PATCH",
            body: payload
        ) else { return }
        _ = try? await URLSession.shared.data(for: req)
    }

    // MARK: - Favorites (Login-Gated + Two-Way Sync)

    func isFavorite(_ modeID: String) -> Bool {
        isSignedIn && favoriteGameIDs.contains(modeID)
    }

    func toggleFavorite(for spec: GameSpec) {
        guard isSignedIn else {
            authPromptReason = "Sign in or create a free account to add \(spec.name) to your Favorites tab."
            showAuthSheet = true
            return
        }
        let removing: Bool
        if let idx = favoriteGameIDs.firstIndex(of: spec.id) {
            favoriteGameIDs.remove(at: idx)
            removing = true
        } else {
            favoriteGameIDs.insert(spec.id, at: 0)
            removing = false
        }
        persistLocalCache()

        guard let uid = userID else { return }
        Task {
            if removing {
                if let req = authorizedRESTRequest(
                    path: "user_favorites",
                    queryItems: [
                        URLQueryItem(name: "user_id", value: "eq.\(uid)"),
                        URLQueryItem(name: "game_mode", value: "eq.\(spec.id)"),
                    ],
                    method: "DELETE"
                ) {
                    _ = try? await URLSession.shared.data(for: req)
                }
            } else {
                if let req = authorizedRESTRequest(
                    path: "user_favorites",
                    queryItems: [URLQueryItem(name: "on_conflict", value: "user_id,game_mode")],
                    method: "POST",
                    prefer: "resolution=merge-duplicates",
                    body: ["user_id": uid, "game_mode": spec.id]
                ) {
                    _ = try? await URLSession.shared.data(for: req)
                }
            }
        }
    }

    // MARK: - Weekly Therapy Plan (Synced with Web `weekly_plans` JSON)

    func drills(for day: WeekdaySlot) -> [GameSpec] {
        (weeklyPlan[day] ?? []).compactMap { GameSpec.byID($0) }
    }

    func toggleDrill(_ gameID: String, on day: WeekdaySlot) {
        var list = weeklyPlan[day] ?? []
        if let idx = list.firstIndex(of: gameID) {
            list.remove(at: idx)
        } else if list.count < 5 {
            list.append(gameID)
        }
        weeklyPlan[day] = list
        persistLocalCache()
        Task { await pushWeeklyPlanToSupabase() }
    }

    func applyWeeklyTemplate(_ template: WeeklyPlanPresetTemplate) {
        weeklyPlan = template.days
        persistLocalCache()
        Task { await pushWeeklyPlanToSupabase() }
    }

    func applyBalancedWeeklyPreset(pushToCloud: Bool = true) {
        weeklyPlan = [
            .mon: ["teleportation", "infinity_track", "squeeze_blink"],
            .tue: ["peripheral", "tile", "focus_20_20_20"],
            .wed: ["clock_sweep", "focus_pulse", "squeeze_blink"],
            .thu: ["zigzag", "flash_memory", "focus_20_20_20"],
            .fri: ["reflex_catcher", "mirror_match", "squeeze_blink"],
            .sat: ["depth_3d", "mot_skills"],
            .sun: [],
        ]
        persistLocalCache()
        if pushToCloud {
            Task { await pushWeeklyPlanToSupabase() }
        }
    }

    private func pushWeeklyPlanToSupabase() async {
        guard isSignedIn, let uid = userID else { return }
        var daysDict: [String: Any] = [:]
        for slot in WeekdaySlot.allCases {
            let key = slot.rawValue.lowercased()
            let drills = weeklyPlan[slot] ?? []
            daysDict[key] = [
                "day": key,
                "isRestDay": drills.isEmpty,
                "drills": drills,
                "note": drills.isEmpty ? "Rest day" : "Custom eye yoga routine",
            ]
        }
        let planJSON: [String: Any] = [
            "planName": "TherapiStrain Weekly Plan",
            "speedPreset": Self.mapIOSSpeedToWeb(preferredSpeed),
            "updatedAt": ISO8601DateFormatter().string(from: Date()),
            "days": daysDict,
        ]
        guard let req = authorizedRESTRequest(
            path: "weekly_plans",
            queryItems: [URLQueryItem(name: "on_conflict", value: "user_id")],
            method: "POST",
            prefer: "resolution=merge-duplicates",
            body: ["user_id": uid, "plan_json": planJSON]
        ) else { return }
        _ = try? await URLSession.shared.data(for: req)
    }

    // MARK: - Daily Eye Comfort Check-In (Synced with Web `daily_comfort_logs`)

    static func todayDateKey() -> String {
        let fmt = DateFormatter()
        fmt.dateFormat = "yyyy-MM-dd"
        return fmt.string(from: Date())
    }

    var todayComfortLog: ComfortLogEntry? {
        let key = Self.todayDateKey()
        return comfortLogs.first { $0.dateKey == key }
    }

    func saveTodayComfortLog(strain: Int, dryness: Int, screenHours: Double, notes: String) {
        let key = Self.todayDateKey()
        if let idx = comfortLogs.firstIndex(where: { $0.dateKey == key }) {
            comfortLogs[idx].eyeStrainScore = strain
            comfortLogs[idx].drynessScore = dryness
            comfortLogs[idx].screenHours = screenHours
            comfortLogs[idx].notes = notes
            comfortLogs[idx].updatedAt = Date()
        } else {
            let entry = ComfortLogEntry(
                id: UUID(),
                dateKey: key,
                eyeStrainScore: strain,
                drynessScore: dryness,
                screenHours: screenHours,
                notes: notes,
                updatedAt: Date()
            )
            comfortLogs.insert(entry, at: 0)
        }
        persistLocalCache()

        guard isSignedIn, let uid = userID else { return }
        Task {
            let payload: [String: Any] = [
                "user_id": uid,
                "log_date": key,
                "eye_strain_score": strain,
                "dryness_score": dryness,
                "screen_hours_estimate": Double(round(screenHours * 10) / 10),
                "notes": notes.isEmpty ? NSNull() : notes,
            ]
            if let req = authorizedRESTRequest(
                path: "daily_comfort_logs",
                queryItems: [URLQueryItem(name: "on_conflict", value: "user_id,log_date")],
                method: "POST",
                prefer: "resolution=merge-duplicates",
                body: payload
            ) {
                _ = try? await URLSession.shared.data(for: req)
            }
        }
    }

    // MARK: - Session Recording & Roll-and-Blink Trigger (Synced with Web `training_sessions`)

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

        guard isSignedIn, let uid = userID else { return }
        Task {
            var payload: [String: Any] = [
                "user_id": uid,
                "mode": spec.dbMode,
                "duration_seconds": max(1, min(3600, record.durationSeconds)),
                "speed_setting": preferredSpeed.multiplier,
                "score": max(0, record.score),
                "dichoptic_mode_used": spec.id == "dichoptic_chase",
                "arkit_enabled": record.avgViewingDistanceCm != nil,
            ]
            if let acc = record.accuracyPct {
                payload["accuracy_pct"] = Double(round(acc * 100) / 100)
            }
            if let rt = record.avgReactionMs {
                payload["avg_reaction_ms"] = max(0, rt)
            }
            if let blinks = record.blinkCount {
                payload["blink_count_total"] = max(0, blinks)
            }
            if let dist = record.avgViewingDistanceCm {
                payload["avg_viewing_distance_cm"] = Double(round(dist * 100) / 100)
            }

            if let req = authorizedRESTRequest(
                path: "training_sessions",
                method: "POST",
                body: payload
            ) {
                _ = try? await URLSession.shared.data(for: req)
                // Re-fetch profile so Postgres streak trigger updates immediately
                await fetchProfileFromSupabase(uid: uid)
                lastSyncedAt = Date()
            }
        }
    }

    // MARK: - Helpers & Local Cache Persistence

    private static func mapWebSpeedToIOS(_ raw: String) -> SpeedPreset {
        switch raw {
        case "gentle": return .gentle
        case "brisk", "agile": return .agile
        case "pro_turbo", "pro_reflex": return .proReflex
        default: return .standard
        }
    }

    private static func mapIOSSpeedToWeb(_ preset: SpeedPreset) -> String {
        switch preset {
        case .gentle: return "gentle"
        case .standard: return "standard"
        case .agile: return "brisk"
        case .proReflex: return "pro_turbo"
        }
    }

    private static func parseISO8601(_ str: String) -> Date? {
        let withFrac = ISO8601DateFormatter()
        withFrac.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        if let d = withFrac.date(from: str) { return d }
        let plain = ISO8601DateFormatter()
        plain.formatOptions = [.withInternetDateTime]
        return plain.date(from: str)
    }

    private func persistLocalCache() {
        UserDefaults.standard.set(favoriteGameIDs, forKey: "ts_favorites_v1")
        UserDefaults.standard.set(currentStreakDays, forKey: "ts_streak_cur")
        UserDefaults.standard.set(longestStreakDays, forKey: "ts_streak_best")
        UserDefaults.standard.set(completedDynamicDrillsCount, forKey: "ts_drills_count")
        UserDefaults.standard.set(dailyGoalMinutes, forKey: "ts_daily_goal_min")
        UserDefaults.standard.set(preferredSpeed.rawValue, forKey: "ts_speed_preset")
        if let encoded = try? JSONEncoder().encode(Array(recentSessions.prefix(80))) {
            UserDefaults.standard.set(encoded, forKey: "ts_sessions_v1")
        }
        if let encodedLogs = try? JSONEncoder().encode(Array(comfortLogs.prefix(30))) {
            UserDefaults.standard.set(encodedLogs, forKey: "ts_comfort_v1")
        }
        let rawPlan = Dictionary(uniqueKeysWithValues: weeklyPlan.map { ($0.key.rawValue, $0.value) })
        if let encodedPlan = try? JSONEncoder().encode(rawPlan) {
            UserDefaults.standard.set(encodedPlan, forKey: "ts_weekly_plan_v1")
        }
    }

    private func loadLocalCache() {
        favoriteGameIDs = UserDefaults.standard.stringArray(forKey: "ts_favorites_v1") ?? []
        currentStreakDays = UserDefaults.standard.integer(forKey: "ts_streak_cur")
        longestStreakDays = UserDefaults.standard.integer(forKey: "ts_streak_best")
        completedDynamicDrillsCount = UserDefaults.standard.integer(forKey: "ts_drills_count")
        let savedGoal = UserDefaults.standard.integer(forKey: "ts_daily_goal_min")
        if savedGoal > 0 { dailyGoalMinutes = savedGoal }
        if let rawSpeed = UserDefaults.standard.string(forKey: "ts_speed_preset"),
           let preset = SpeedPreset(rawValue: rawSpeed) {
            preferredSpeed = preset
        }
        if let data = UserDefaults.standard.data(forKey: "ts_sessions_v1"),
           let decoded = try? JSONDecoder().decode([TrainingSessionRecord].self, from: data) {
            recentSessions = decoded
        }
        if let data = UserDefaults.standard.data(forKey: "ts_comfort_v1"),
           let decoded = try? JSONDecoder().decode([ComfortLogEntry].self, from: data) {
            comfortLogs = decoded
        }
        if let data = UserDefaults.standard.data(forKey: "ts_weekly_plan_v1"),
           let decoded = try? JSONDecoder().decode([String: [String]].self, from: data) {
            var restored: [WeekdaySlot: [String]] = [:]
            for (k, v) in decoded {
                if let slot = WeekdaySlot(rawValue: k) { restored[slot] = v }
            }
            weeklyPlan = restored
        }
    }
}
