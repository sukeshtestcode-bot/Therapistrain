package com.therapistrain.app.data

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.therapistrain.app.services.PlayBillingManager
import com.therapistrain.app.services.SoothingAudioEngine
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import java.util.UUID

/**
 * Shared observable app state for TherapiStrain Android with full two-way
 * Supabase Production Cloud Sync (matching Web & iOS accounts, favorites,
 * sessions, weekly plan, comfort logs, and Stripe/Apple/Play Pro entitlements).
 */
class AppState(context: Context) {
    private val prefs = context.getSharedPreferences("ts_app_state", Context.MODE_PRIVATE)
    private val http = OkHttpClient()
    private val jsonMedia = "application/json; charset=utf-8".toMediaType()
    val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)

    val audio = SoothingAudioEngine(context)
    val billing = PlayBillingManager(context)

    var isSignedIn by mutableStateOf(false)
    var userId by mutableStateOf<String?>(null)
    var emailAddress by mutableStateOf<String?>(null)
    var phoneNumber by mutableStateOf<String?>(null)
    var displayName by mutableStateOf("Guest")
    var accessToken by mutableStateOf<String?>(null)
    var cloudRole by mutableStateOf("free_user")
    var hasCloudPro by mutableStateOf(false)
    var cloudActivePlanTier by mutableStateOf<String?>(null)
    var isSyncingCloud by mutableStateOf(false)
    var lastSyncedLabel by mutableStateOf<String?>(null)

    var acceptedWellnessDisclaimer by mutableStateOf(prefs.getBoolean("disclaimer_v1", false))
    var dailyGoalMinutes by mutableIntStateOf(prefs.getInt("daily_goal_min", 3))
    var preferredSpeed by mutableStateOf(SpeedPreset.fromWeb(prefs.getString("speed_preset", "standard")))

    var favoriteGameIds by mutableStateOf<List<String>>(emptyList())
    var recentSessions by mutableStateOf<List<TrainingSessionRecord>>(emptyList())
    var comfortLogs by mutableStateOf<List<ComfortLogEntry>>(emptyList())
    var weeklyPlan by mutableStateOf<Map<WeekdaySlot, List<String>>>(
        WeeklyPlanPresetTemplate.templates(false)[2].days
    )
    var currentStreakDays by mutableIntStateOf(0)
    var longestStreakDays by mutableIntStateOf(0)
    var completedDynamicDrillsCount by mutableIntStateOf(0)

    var showAuthDialog by mutableStateOf(false)
    var authPromptReason by mutableStateOf<String?>(null)
    var showProSheet by mutableStateOf(false)
    var showRollAndBlinkOverlay by mutableStateOf(false)

    val isPro: Boolean
        get() = billing.isPlayProUnlocked || hasCloudPro || cloudRole == "super_admin" || cloudRole == "pro_user"

    val todaySeconds: Int
        get() {
            val todayPrefix = todayDateKey()
            return recentSessions
                .filter { it.completedAtIso.startsWith(todayPrefix) }
                .sumOf { it.durationSeconds }
        }

    val dailyGoalProgress: Float
        get() {
            val target = maxOf(60, dailyGoalMinutes * 60)
            return (todaySeconds.toFloat() / target.toFloat()).coerceIn(0f, 1f)
        }

    val averageAccuracyPct: Int?
        get() {
            val vals = recentSessions.mapNotNull { it.accuracyPct }
            return if (vals.isEmpty()) null else Math.round(vals.average()).toInt()
        }

    val averageReactionMs: Int?
        get() {
            val vals = recentSessions.mapNotNull { it.avgReactionMs }
            return if (vals.isEmpty()) null else (vals.sum() / vals.size)
        }

    val todayComfortLog: ComfortLogEntry?
        get() = comfortLogs.firstOrNull { it.dateKey == todayDateKey() }

    fun acceptWellnessDisclaimer() {
        acceptedWellnessDisclaimer = true
        prefs.edit().putBoolean("disclaimer_v1", true).apply()
    }

    fun updateDailyGoal(minutes: Int) {
        dailyGoalMinutes = minutes.coerceIn(1, 30)
        prefs.edit().putInt("daily_goal_min", dailyGoalMinutes).apply()
        scope.launch { pushProfilePreferences() }
    }

    fun updatePreferredSpeed(preset: SpeedPreset) {
        preferredSpeed = preset
        prefs.edit().putString("speed_preset", preset.webKey).apply()
        scope.launch { pushProfilePreferences() }
    }

    // MARK: - Auth (Shared Supabase Production Email + Password, Phone Optional)

    suspend fun restoreSessionAndSync() {
        val savedRefresh = prefs.getString("refresh_token", null) ?: return
        val savedEmail = prefs.getString("account_email", "") ?: ""
        val body = JSONObject().put("refresh_token", savedRefresh).toString()
        val req = Request.Builder()
            .url("${AppConfig.SUPABASE_URL}/auth/v1/token?grant_type=refresh_token")
            .header("apikey", AppConfig.SUPABASE_PUBLISHABLE_KEY)
            .header("Content-Type", "application/json")
            .post(body.toRequestBody(jsonMedia))
            .build()

        val result = withContext(Dispatchers.IO) {
            runCatching {
                http.newCall(req).execute().use { resp ->
                    if (resp.isSuccessful) resp.body?.string() else null
                }
            }.getOrNull()
        } ?: return

        if (applyAuthJson(result, savedEmail, null, null)) {
            syncFromSupabase()
        }
    }

    suspend fun signInWithEmailPassword(email: String, password: String): Result<Unit> {
        val normalized = email.trim().lowercase(Locale.US)
        val body = JSONObject()
            .put("email", normalized)
            .put("password", password)
            .toString()
        val req = Request.Builder()
            .url("${AppConfig.SUPABASE_URL}/auth/v1/token?grant_type=password")
            .header("apikey", AppConfig.SUPABASE_PUBLISHABLE_KEY)
            .header("Content-Type", "application/json")
            .post(body.toRequestBody(jsonMedia))
            .build()

        return withContext(Dispatchers.IO) {
            runCatching {
                http.newCall(req).execute().use { resp ->
                    val raw = resp.body?.string().orEmpty()
                    if (!resp.isSuccessful) {
                        throw IllegalStateException(parseSupabaseError(raw, "Invalid email address or password."))
                    }
                    raw
                }
            }
        }.mapCatching { raw ->
            applyAuthJson(raw, normalized, null, null)
            syncFromSupabase()
        }
    }

    suspend fun signUpWithEmailPassword(
        name: String,
        email: String,
        password: String,
        optionalPhone: String?
    ): Result<Boolean> {
        val normalized = email.trim().lowercase(Locale.US)
        val cleanName = name.trim()
        val cleanPhone = optionalPhone?.trim().orEmpty()
        val meta = JSONObject().put("display_name", cleanName)
        if (cleanPhone.isNotEmpty()) meta.put("phone_number", cleanPhone)

        val body = JSONObject()
            .put("email", normalized)
            .put("password", password)
            .put("data", meta)
            .toString()

        val req = Request.Builder()
            .url("${AppConfig.SUPABASE_URL}/auth/v1/signup")
            .header("apikey", AppConfig.SUPABASE_PUBLISHABLE_KEY)
            .header("Content-Type", "application/json")
            .post(body.toRequestBody(jsonMedia))
            .build()

        return withContext(Dispatchers.IO) {
            runCatching {
                http.newCall(req).execute().use { resp ->
                    val raw = resp.body?.string().orEmpty()
                    if (!resp.isSuccessful) {
                        throw IllegalStateException(parseSupabaseError(raw, "Unable to create account."))
                    }
                    raw
                }
            }
        }.mapCatching { raw ->
            val signedInNow = applyAuthJson(raw, normalized, cleanName, cleanPhone.ifEmpty { null })
            if (signedInNow) {
                pushInitialProfileMetadata(cleanName, cleanPhone.ifEmpty { null })
                syncFromSupabase()
            }
            signedInNow
        }
    }

    private fun applyAuthJson(
        raw: String,
        fallbackEmail: String,
        fallbackName: String?,
        fallbackPhone: String?
    ): Boolean {
        val json = runCatching { JSONObject(raw) }.getOrNull() ?: return false
        val token = json.optString("access_token", "")
        val user = json.optJSONObject("user") ?: return false
        val uid = user.optString("id", "")
        if (token.isEmpty() || uid.isEmpty()) return false

        val meta = user.optJSONObject("user_metadata")
        val resolvedEmail = user.optString("email", fallbackEmail).ifEmpty { fallbackEmail }
        val resolvedName = listOfNotNull(
            fallbackName?.trim()?.ifEmpty { null },
            meta?.optString("display_name")?.trim()?.ifEmpty { null },
            resolvedEmail
        ).first()

        accessToken = token
        val refresh = json.optString("refresh_token", "")
        if (refresh.isNotEmpty()) {
            prefs.edit()
                .putString("refresh_token", refresh)
                .putString("account_email", resolvedEmail)
                .apply()
        }

        userId = uid
        emailAddress = resolvedEmail
        phoneNumber = fallbackPhone ?: meta?.optString("phone_number")?.ifEmpty { null }
        displayName = resolvedName
        isSignedIn = true
        showAuthDialog = false
        authPromptReason = null
        return true
    }

    fun signOut() {
        prefs.edit().remove("refresh_token").remove("account_email").apply()
        isSignedIn = false
        userId = null
        emailAddress = null
        phoneNumber = null
        displayName = "Guest"
        accessToken = null
        cloudRole = "free_user"
        hasCloudPro = false
        cloudActivePlanTier = null
        lastSyncedLabel = null
        favoriteGameIds = emptyList()
        recentSessions = emptyList()
        comfortLogs = emptyList()
        currentStreakDays = 0
        longestStreakDays = 0
    }

    suspend fun deleteAccountPermanently(): Result<Unit> {
        val token = accessToken
        if (token != null) {
            val req = Request.Builder()
                .url("${AppConfig.SUPABASE_URL}/functions/v1/delete-account")
                .header("Authorization", "Bearer $token")
                .header("apikey", AppConfig.SUPABASE_PUBLISHABLE_KEY)
                .post("{}".toRequestBody(jsonMedia))
                .build()

            val res = withContext(Dispatchers.IO) {
                runCatching {
                    http.newCall(req).execute().use { resp ->
                        if (!resp.isSuccessful) throw IllegalStateException("Could not complete account deletion.")
                    }
                }
            }
            if (res.isFailure) return res
        }
        signOut()
        return Result.success(Unit)
    }

    // MARK: - Two-Way Supabase Cloud Sync (Shared with Web & iOS)

    suspend fun syncFromSupabase() {
        val uid = userId ?: return
        val token = accessToken ?: return
        if (!isSignedIn) return
        isSyncingCloud = true
        try {
            fetchProfile(uid, token)
            fetchEntitlements(uid, token)
            fetchSessions(uid, token)
            fetchFavorites(uid, token)
            fetchWeeklyPlan(uid, token)
            fetchComfortLogs(uid, token)
            lastSyncedLabel = SimpleDateFormat("h:mm a", Locale.getDefault()).format(Date())
        } finally {
            isSyncingCloud = false
        }
    }

    private suspend fun restGet(path: String, params: Map<String, String>, token: String): String? {
        val urlBuilder = "${AppConfig.SUPABASE_URL}/rest/v1/$path".toHttpUrl().newBuilder()
        params.forEach { (k, v) -> urlBuilder.addQueryParameter(k, v) }
        val req = Request.Builder()
            .url(urlBuilder.build())
            .header("Authorization", "Bearer $token")
            .header("apikey", AppConfig.SUPABASE_PUBLISHABLE_KEY)
            .get()
            .build()
        return withContext(Dispatchers.IO) {
            runCatching {
                http.newCall(req).execute().use { resp ->
                    if (resp.isSuccessful) resp.body?.string() else null
                }
            }.getOrNull()
        }
    }

    private suspend fun restMutate(
        path: String,
        method: String,
        params: Map<String, String> = emptyMap(),
        prefer: String? = null,
        bodyJson: String? = null
    ) {
        val token = accessToken ?: return
        val urlBuilder = "${AppConfig.SUPABASE_URL}/rest/v1/$path".toHttpUrl().newBuilder()
        params.forEach { (k, v) -> urlBuilder.addQueryParameter(k, v) }
        val builder = Request.Builder()
            .url(urlBuilder.build())
            .header("Authorization", "Bearer $token")
            .header("apikey", AppConfig.SUPABASE_PUBLISHABLE_KEY)
            .header("Content-Type", "application/json")
        if (prefer != null) builder.header("Prefer", prefer)
        when (method) {
            "POST" -> builder.post((bodyJson ?: "{}").toRequestBody(jsonMedia))
            "PATCH" -> builder.patch((bodyJson ?: "{}").toRequestBody(jsonMedia))
            "DELETE" -> builder.delete()
        }
        withContext(Dispatchers.IO) {
            runCatching { http.newCall(builder.build()).execute().close() }
        }
    }

    private suspend fun fetchProfile(uid: String, token: String) {
        val raw = restGet("profiles", mapOf("id" to "eq.$uid", "select" to "*", "limit" to "1"), token) ?: return
        val arr = runCatching { JSONArray(raw) }.getOrNull() ?: return
        if (arr.length() == 0) return
        val row = arr.getJSONObject(0)
        row.optString("display_name").takeIf { it.isNotBlank() && it != "null" }?.let { displayName = it }
        row.optString("phone_number").takeIf { it.isNotBlank() && it != "null" }?.let { phoneNumber = it }
        row.optString("role").takeIf { it.isNotBlank() }?.let { cloudRole = it }
        val goal = row.optInt("daily_goal_minutes", dailyGoalMinutes)
        if (goal in 1..60) dailyGoalMinutes = goal
        preferredSpeed = SpeedPreset.fromWeb(row.optString("preferred_speed_preset", "standard"))
        currentStreakDays = row.optInt("current_streak_days", currentStreakDays)
        longestStreakDays = row.optInt("longest_streak_days", longestStreakDays)
    }

    private suspend fun fetchEntitlements(uid: String, token: String) {
        val raw = restGet("user_entitlements", mapOf("user_id" to "eq.$uid", "select" to "plan_tier,status,expires_at"), token) ?: return
        val arr = runCatching { JSONArray(raw) }.getOrNull() ?: return
        var unlocked = false
        var activeTier: String? = null
        for (i in 0 until arr.length()) {
            val row = arr.getJSONObject(i)
            val tier = row.optString("plan_tier", "free")
            val status = row.optString("status", "")
            if (tier != "free" && status in setOf("active", "trialing", "grace_period")) {
                unlocked = true
                activeTier = tier
                break
            }
        }
        hasCloudPro = unlocked
        cloudActivePlanTier = activeTier
    }

    private suspend fun fetchSessions(uid: String, token: String) {
        val raw = restGet("training_sessions", mapOf("user_id" to "eq.$uid", "order" to "completed_at.desc", "limit" to "50"), token) ?: return
        val arr = runCatching { JSONArray(raw) }.getOrNull() ?: return
        val list = mutableListOf<TrainingSessionRecord>()
        for (i in 0 until arr.length()) {
            val r = arr.getJSONObject(i)
            val mode = r.optString("mode", "teleportation")
            list.add(
                TrainingSessionRecord(
                    id = r.optString("id", UUID.randomUUID().toString()),
                    modeId = mode,
                    title = GameCatalog.byId(mode)?.name ?: mode.replace("_", " "),
                    durationSeconds = r.optInt("duration_seconds", 30),
                    score = r.optInt("score", 0),
                    accuracyPct = if (r.isNull("accuracy_pct")) null else r.optDouble("accuracy_pct"),
                    avgReactionMs = if (r.isNull("avg_reaction_ms")) null else r.optInt("avg_reaction_ms"),
                    blinkCount = if (r.isNull("blink_count_total")) null else r.optInt("blink_count_total"),
                    completedAtIso = r.optString("completed_at", nowIso())
                )
            )
        }
        recentSessions = list
    }

    private suspend fun fetchFavorites(uid: String, token: String) {
        val raw = restGet("user_favorites", mapOf("user_id" to "eq.$uid", "select" to "game_mode", "order" to "created_at.desc"), token) ?: return
        val arr = runCatching { JSONArray(raw) }.getOrNull() ?: return
        val ids = mutableListOf<String>()
        for (i in 0 until arr.length()) {
            val mode = arr.getJSONObject(i).optString("game_mode")
            if (mode.isNotBlank()) ids.add(mode)
        }
        favoriteGameIds = ids
    }

    private suspend fun fetchWeeklyPlan(uid: String, token: String) {
        val raw = restGet("weekly_plans", mapOf("user_id" to "eq.$uid", "select" to "plan_json", "limit" to "1"), token) ?: return
        val arr = runCatching { JSONArray(raw) }.getOrNull() ?: return
        if (arr.length() == 0) return
        val daysObj = arr.getJSONObject(0).optJSONObject("plan_json")?.optJSONObject("days") ?: return
        val parsed = mutableMapOf<WeekdaySlot, List<String>>()
        for (slot in WeekdaySlot.entries) {
            val dayObj = daysObj.optJSONObject(slot.webKey) ?: continue
            val isRest = dayObj.optBoolean("isRestDay", false)
            val drillsArr = dayObj.optJSONArray("drills")
            val drills = mutableListOf<String>()
            if (!isRest && drillsArr != null) {
                for (i in 0 until drillsArr.length()) {
                    drills.add(drillsArr.getString(i))
                }
            }
            parsed[slot] = drills
        }
        if (parsed.isNotEmpty()) weeklyPlan = parsed
    }

    private suspend fun fetchComfortLogs(uid: String, token: String) {
        val raw = restGet("daily_comfort_logs", mapOf("user_id" to "eq.$uid", "order" to "log_date.desc", "limit" to "20"), token) ?: return
        val arr = runCatching { JSONArray(raw) }.getOrNull() ?: return
        val list = mutableListOf<ComfortLogEntry>()
        for (i in 0 until arr.length()) {
            val r = arr.getJSONObject(i)
            list.add(
                ComfortLogEntry(
                    id = r.optString("id", UUID.randomUUID().toString()),
                    dateKey = r.optString("log_date", todayDateKey()),
                    eyeStrainScore = r.optInt("eye_strain_score", 4),
                    drynessScore = r.optInt("dryness_score", 4),
                    screenHours = r.optDouble("screen_hours_estimate", 6.0),
                    notes = if (r.isNull("notes")) "" else r.optString("notes", "")
                )
            )
        }
        comfortLogs = list
    }

    private suspend fun pushInitialProfileMetadata(name: String, phone: String?) {
        val uid = userId ?: return
        val obj = JSONObject()
            .put("display_name", name)
            .put("wellness_disclaimer_accepted_at", nowIso())
        if (!phone.isNullOrBlank()) obj.put("phone_number", phone)
        restMutate("profiles", "PATCH", mapOf("id" to "eq.$uid"), bodyJson = obj.toString())
    }

    private suspend fun pushProfilePreferences() {
        val uid = userId ?: return
        if (!isSignedIn) return
        val obj = JSONObject()
            .put("daily_goal_minutes", dailyGoalMinutes)
            .put("preferred_speed_preset", preferredSpeed.webKey)
        restMutate("profiles", "PATCH", mapOf("id" to "eq.$uid"), bodyJson = obj.toString())
    }

    // MARK: - User Actions (Write-Through to Supabase)

    fun isFavorite(id: String): Boolean = isSignedIn && favoriteGameIds.contains(id)

    fun toggleFavorite(spec: GameSpec) {
        if (!isSignedIn) {
            authPromptReason = "Sign in or create a free account to pin ${spec.name} to your Favorites tab."
            showAuthDialog = true
            return
        }
        val removing = favoriteGameIds.contains(spec.id)
        favoriteGameIds = if (removing) {
            favoriteGameIds.filterNot { it == spec.id }
        } else {
            listOf(spec.id) + favoriteGameIds
        }
        val uid = userId ?: return
        scope.launch {
            if (removing) {
                restMutate("user_favorites", "DELETE", mapOf("user_id" to "eq.$uid", "game_mode" to "eq.${spec.id}"))
            } else {
                val payload = JSONObject().put("user_id", uid).put("game_mode", spec.id).toString()
                restMutate("user_favorites", "POST", mapOf("on_conflict" to "user_id,game_mode"), "resolution=merge-duplicates", payload)
            }
        }
    }

    fun drillsFor(day: WeekdaySlot): List<GameSpec> =
        (weeklyPlan[day] ?: emptyList()).mapNotNull { GameCatalog.byId(it) }

    fun toggleDrillOnDay(gameId: String, day: WeekdaySlot) {
        val cur = weeklyPlan[day].orEmpty().toMutableList()
        if (cur.contains(gameId)) cur.remove(gameId) else if (cur.size < 5) cur.add(gameId)
        weeklyPlan = weeklyPlan.toMutableMap().apply { put(day, cur) }
        scope.launch { pushWeeklyPlan() }
    }

    fun applyWeeklyTemplate(template: WeeklyPlanPresetTemplate) {
        weeklyPlan = template.days
        scope.launch { pushWeeklyPlan() }
    }

    private suspend fun pushWeeklyPlan() {
        val uid = userId ?: return
        if (!isSignedIn) return
        val daysObj = JSONObject()
        for (slot in WeekdaySlot.entries) {
            val drills = weeklyPlan[slot].orEmpty()
            daysObj.put(
                slot.webKey,
                JSONObject()
                    .put("day", slot.webKey)
                    .put("isRestDay", drills.isEmpty())
                    .put("drills", JSONArray(drills))
                    .put("note", if (drills.isEmpty()) "Rest day" else "Custom eye yoga routine")
            )
        }
        val planJson = JSONObject()
            .put("planName", "TherapiStrain Weekly Plan")
            .put("speedPreset", preferredSpeed.webKey)
            .put("updatedAt", nowIso())
            .put("days", daysObj)
        val body = JSONObject().put("user_id", uid).put("plan_json", planJson).toString()
        restMutate("weekly_plans", "POST", mapOf("on_conflict" to "user_id"), "resolution=merge-duplicates", body)
    }

    fun saveTodayComfortLog(strain: Int, dryness: Int, screenHours: Double, notes: String) {
        val key = todayDateKey()
        val entry = ComfortLogEntry(UUID.randomUUID().toString(), key, strain, dryness, screenHours, notes)
        comfortLogs = listOf(entry) + comfortLogs.filterNot { it.dateKey == key }
        val uid = userId ?: return
        if (!isSignedIn) return
        scope.launch {
            val payload = JSONObject()
                .put("user_id", uid)
                .put("log_date", key)
                .put("eye_strain_score", strain)
                .put("dryness_score", dryness)
                .put("screen_hours_estimate", Math.round(screenHours * 10.0) / 10.0)
                .put("notes", notes.ifBlank { JSONObject.NULL })
                .toString()
            restMutate("daily_comfort_logs", "POST", mapOf("on_conflict" to "user_id,log_date"), "resolution=merge-duplicates", payload)
        }
    }

    fun recordCompletedSession(spec: GameSpec, durationSeconds: Int, score: Int, accuracyPct: Double?, avgReactionMs: Int?, blinkCount: Int?) {
        val rec = TrainingSessionRecord(
            id = UUID.randomUUID().toString(),
            modeId = spec.id,
            title = spec.name,
            durationSeconds = durationSeconds.coerceIn(1, 3600),
            score = score.coerceAtLeast(0),
            accuracyPct = accuracyPct,
            avgReactionMs = avgReactionMs,
            blinkCount = blinkCount,
            completedAtIso = nowIso()
        )
        recentSessions = listOf(rec) + recentSessions
        if (currentStreakDays == 0) {
            currentStreakDays = 1
            longestStreakDays = maxOf(longestStreakDays, 1)
        }
        if (spec.category != GameCategory.ERGONOMICS) {
            completedDynamicDrillsCount += 1
            if (completedDynamicDrillsCount % 3 == 0) {
                showRollAndBlinkOverlay = true
            }
        }

        val uid = userId ?: return
        if (!isSignedIn) return
        scope.launch {
            val payload = JSONObject()
                .put("user_id", uid)
                .put("mode", spec.dbMode)
                .put("duration_seconds", rec.durationSeconds)
                .put("speed_setting", preferredSpeed.multiplier.toDouble())
                .put("score", rec.score)
                .put("dichoptic_mode_used", spec.id == "dichoptic_chase")
                .put("arkit_enabled", false)
            if (accuracyPct != null) payload.put("accuracy_pct", Math.round(accuracyPct * 100.0) / 100.0)
            if (avgReactionMs != null) payload.put("avg_reaction_ms", avgReactionMs)
            if (blinkCount != null) payload.put("blink_count_total", blinkCount)

            restMutate("training_sessions", "POST", bodyJson = payload.toString())
            accessToken?.let { fetchProfile(uid, it) }
        }
    }

    private fun parseSupabaseError(raw: String, fallback: String): String {
        val json = runCatching { JSONObject(raw) }.getOrNull() ?: return fallback
        val code = json.optString("error_code", "").lowercase(Locale.US)
        val msg = json.optString("msg").ifEmpty { json.optString("error_description") }.ifEmpty { json.optString("message") }
        return when {
            code == "email_not_confirmed" || msg.lowercase(Locale.US).contains("email not confirmed") ->
                "Your email is not confirmed yet. Click the confirmation link in your inbox (or turn off 'Confirm email' in Supabase Auth settings), then sign in."
            code == "invalid_credentials" || msg.lowercase(Locale.US).contains("invalid login credentials") ->
                "Invalid email address or password."
            code == "user_already_exists" || msg.lowercase(Locale.US).contains("already registered") ->
                "An account with this email already exists. Switch to Sign In instead."
            msg.isNotBlank() -> msg
            else -> fallback
        }
    }

    companion object {
        fun todayDateKey(): String = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
        fun nowIso(): String {
            val fmt = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US)
            fmt.timeZone = TimeZone.getTimeZone("UTC")
            return fmt.format(Date())
        }
    }
}
