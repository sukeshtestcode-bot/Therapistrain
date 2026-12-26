package com.therapistrain.app.ui

import android.app.Activity
import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.Stop
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.therapistrain.app.BuildConfig
import com.therapistrain.app.data.AppConfig
import com.therapistrain.app.data.AppState
import com.therapistrain.app.data.CoachingRecordingItem
import com.therapistrain.app.data.EyeAnatomyPart
import com.therapistrain.app.data.GameCatalog
import com.therapistrain.app.data.GameCategory
import com.therapistrain.app.data.GameSpec
import com.therapistrain.app.data.ProComparisonRow
import com.therapistrain.app.data.ProPlanOption
import com.therapistrain.app.data.SpeedPreset
import com.therapistrain.app.data.TSColors
import com.therapistrain.app.data.VisionArticleItem
import com.therapistrain.app.data.VisionVideoLesson
import com.therapistrain.app.data.WeekdaySlot
import com.therapistrain.app.data.WeeklyPlanPresetTemplate
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.PI
import kotlin.math.sin

// ============================================================================
// 1. WEEKLY THERAPY PLAN + DAILY EYE COMFORT LOG TAB
// ============================================================================

@Composable
fun PlanAndComfortScreen(
    appState: AppState,
    onLaunchRoutine: (String, List<GameSpec>) -> Unit
) {
    var segment by remember { mutableIntStateOf(0) }
    var selectedDay by remember { mutableStateOf(WeekdaySlot.today()) }
    var showPicker by remember { mutableStateOf(false) }

    var strain by remember { mutableFloatStateOf((appState.todayComfortLog?.eyeStrainScore ?: 4).toFloat()) }
    var dryness by remember { mutableFloatStateOf((appState.todayComfortLog?.drynessScore ?: 4).toFloat()) }
    var screenHrs by remember { mutableFloatStateOf((appState.todayComfortLog?.screenHours ?: 7.5).toFloat()) }
    var notes by remember { mutableStateOf(appState.todayComfortLog?.notes ?: "") }
    var savedBanner by remember { mutableStateOf<String?>(null) }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(TSColors.BgTop, TSColors.BgBottom))),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Text(if (segment == 0) "Weekly Therapy Plan" else "Eye Comfort Log", color = Color.White, fontSize = 24.sp, fontWeight = FontWeight.Bold)
        }

        item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                listOf("Weekly Plan", "Eye Comfort Log").forEachIndexed { i, label ->
                    val active = segment == i
                    Button(
                        onClick = { segment = i },
                        colors = ButtonDefaults.buttonColors(
                            containerColor = if (active) TSColors.Emerald else TSColors.CardBg,
                            contentColor = if (active) Color.Black else Color.White
                        ),
                        shape = RoundedCornerShape(50),
                        modifier = Modifier.weight(1f)
                    ) { Text(label, fontWeight = FontWeight.Bold, fontSize = 12.sp) }
                }
            }
        }

        if (segment == 0) {
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                    WeekdaySlot.entries.forEach { day ->
                        val active = day == selectedDay
                        val count = appState.drillsFor(day).size
                        Surface(
                            shape = RoundedCornerShape(14.dp),
                            color = if (active) TSColors.Emerald else TSColors.CardBg,
                            modifier = Modifier.weight(1f).clickable { selectedDay = day }
                        ) {
                            Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.padding(vertical = 8.dp)) {
                                Text(day.shortName, color = if (active) Color.Black else Color.White, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                Text("$count", color = if (active) Color.Black else TSColors.TextSecondary, fontSize = 11.sp)
                            }
                        }
                    }
                }
            }

            item {
                val drills = appState.drillsFor(selectedDay)
                Surface(shape = RoundedCornerShape(22.dp), color = TSColors.CardBg, border = BorderStroke(1.dp, TSColors.Teal.copy(alpha = 0.4f)), modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Column {
                                Text(selectedDay.fullName.uppercase(), color = TSColors.Emerald, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                                Text("${drills.size} Drills Scheduled", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 17.sp)
                            }
                            TextButton(onClick = { showPicker = true }) { Text("+ Edit", color = TSColors.Emerald, fontWeight = FontWeight.Bold) }
                        }

                        if (drills.isEmpty()) {
                            Text("Rest day — tap + Edit to schedule dynamic vision or blink drills.", color = TSColors.TextSecondary, fontSize = 12.sp)
                        } else {
                            drills.forEach { d ->
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .background(Color.White.copy(alpha = 0.05f), RoundedCornerShape(12.dp))
                                        .padding(10.dp)
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(d.name, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                        Text("${d.badge} · ${d.defaultDurationSeconds}s", color = TSColors.TextSecondary, fontSize = 11.sp)
                                    }
                                    TextButton(onClick = { appState.toggleDrillOnDay(d.id, selectedDay) }) {
                                        Text("Remove", color = TSColors.TextSecondary, fontSize = 11.sp)
                                    }
                                }
                            }
                        }

                        Button(
                            onClick = { if (drills.isNotEmpty()) onLaunchRoutine("${selectedDay.fullName} Plan", drills) },
                            enabled = drills.isNotEmpty(),
                            colors = ButtonDefaults.buttonColors(containerColor = TSColors.Emerald, contentColor = Color.Black),
                            shape = RoundedCornerShape(50),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Icon(Icons.Default.PlayArrow, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Start ${selectedDay.shortName} Routine", fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }

            item {
                Text("CURATED 7-DAY TEMPLATES", color = TSColors.TextSecondary, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                    WeeklyPlanPresetTemplate.templates(appState.isPro).forEach { tpl ->
                        Surface(
                            shape = RoundedCornerShape(18.dp),
                            color = TSColors.CardBg,
                            border = BorderStroke(1.dp, tpl.accent.copy(alpha = 0.5f)),
                            modifier = Modifier.width(195.dp).clickable { appState.applyWeeklyTemplate(tpl) }
                        ) {
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Text(tpl.name, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                Text(tpl.tagline, color = TSColors.TextSecondary, fontSize = 11.sp, maxLines = 2)
                                Text("Apply Plan →", color = tpl.accent, fontWeight = FontWeight.Bold, fontSize = 11.sp)
                            }
                        }
                    }
                }
            }
        } else {
            item {
                Surface(shape = RoundedCornerShape(22.dp), color = TSColors.CardBg, border = BorderStroke(1.dp, TSColors.Cyan.copy(alpha = 0.4f)), modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text("TODAY'S EYE COMFORT CHECK-IN", color = TSColors.Emerald, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                        Text("Eye Fatigue / Strain: ${strain.toInt()}/10", color = Color.White, fontSize = 13.sp)
                        Slider(value = strain, onValueChange = { strain = it }, valueRange = 1f..10f, steps = 8)
                        Text("Dryness / Blink Comfort: ${dryness.toInt()}/10", color = Color.White, fontSize = 13.sp)
                        Slider(value = dryness, onValueChange = { dryness = it }, valueRange = 1f..10f, steps = 8)
                        Text("Screen Time: ${String.format("%.1f", screenHrs)} hrs", color = Color.White, fontSize = 13.sp)
                        Slider(value = screenHrs, onValueChange = { screenHrs = it }, valueRange = 0f..16f)
                        OutlinedTextField(value = notes, onValueChange = { notes = it }, label = { Text("Notes (optional)") }, modifier = Modifier.fillMaxWidth())
                        Button(
                            onClick = {
                                appState.saveTodayComfortLog(strain.toInt(), dryness.toInt(), screenHrs.toDouble(), notes)
                                savedBanner = "Today's comfort log saved & synced!"
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = TSColors.Emerald, contentColor = Color.Black),
                            shape = RoundedCornerShape(50),
                            modifier = Modifier.fillMaxWidth()
                        ) { Text("Save Check-In", fontWeight = FontWeight.Bold) }
                        savedBanner?.let { Text(it, color = TSColors.Emerald, fontSize = 12.sp) }
                    }
                }
            }

            items(appState.comfortLogs) { log ->
                Surface(shape = RoundedCornerShape(16.dp), color = TSColors.CardBg, modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text(log.dateKey, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                            Text("${String.format("%.1f", log.screenHours)} hrs screen", color = TSColors.Violet, fontSize = 12.sp)
                        }
                        Text("Strain ${log.eyeStrainScore}/10 · Dryness ${log.drynessScore}/10", color = TSColors.Cyan, fontSize = 12.sp)
                        if (log.notes.isNotBlank()) Text(log.notes, color = TSColors.TextSecondary, fontSize = 12.sp)
                    }
                }
            }
        }
    }

    if (showPicker) {
        AlertDialog(
            onDismissRequest = { showPicker = false },
            title = { Text("${selectedDay.fullName} Drills (Max 5)") },
            text = {
                Column(modifier = Modifier.height(340.dp).verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    GameCatalog.all.forEach { g ->
                        val selected = (appState.weeklyPlan[selectedDay] ?: emptyList()).contains(g.id)
                        val locked = g.isProOnly && !appState.isPro
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.fillMaxWidth().clickable {
                                if (locked) appState.showProSheet = true else appState.toggleDrillOnDay(g.id, selectedDay)
                            }.padding(vertical = 6.dp)
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(g.name, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                Text("${g.badge} · ${g.defaultDurationSeconds}s", color = TSColors.TextSecondary, fontSize = 11.sp)
                            }
                            Text(if (locked) "PRO" else if (selected) "✓" else "+", color = if (locked) TSColors.Amber else TSColors.Emerald, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            },
            confirmButton = { TextButton(onClick = { showPicker = false }) { Text("Done") } }
        )
    }
}

// ============================================================================
// 2. ACTIVITY & TELEMETRY TAB
// ============================================================================

@Composable
fun ActivityScreen(appState: AppState) {
    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(TSColors.BgTop, TSColors.BgBottom))),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item { Text("Activity", color = Color.White, fontSize = 24.sp, fontWeight = FontWeight.Bold) }

        item {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                StatCard("Today's Training", "${appState.todaySeconds / 60}m ${appState.todaySeconds % 60}s", TSColors.Emerald, Modifier.weight(1f))
                StatCard("Current Streak", "${appState.currentStreakDays} days", TSColors.Amber, Modifier.weight(1f))
            }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                StatCard("Avg Accuracy", appState.averageAccuracyPct?.let { "$it%" } ?: "—", TSColors.Cyan, Modifier.weight(1f))
                StatCard("Avg Reaction", appState.averageReactionMs?.let { "$it ms" } ?: "—", TSColors.Violet, Modifier.weight(1f))
            }
        }

        item {
            Text("RECENT TRAINING SESSIONS (${appState.recentSessions.size})", color = TSColors.TextSecondary, fontSize = 11.sp, fontWeight = FontWeight.Bold)
        }

        if (appState.recentSessions.isEmpty()) {
            item {
                Surface(shape = RoundedCornerShape(18.dp), color = TSColors.CardBg, modifier = Modifier.fillMaxWidth()) {
                    Text("Complete any drill to log scores, accuracy, reaction speed, and streaks across Web, Android, and iOS.", color = TSColors.TextSecondary, fontSize = 13.sp, modifier = Modifier.padding(20.dp))
                }
            }
        } else {
            items(appState.recentSessions) { s ->
                Surface(shape = RoundedCornerShape(16.dp), color = TSColors.CardBg, modifier = Modifier.fillMaxWidth()) {
                    Row(modifier = Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(s.title, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                            Text(s.completedAtIso.take(16).replace("T", " "), color = TSColors.TextSecondary, fontSize = 11.sp)
                        }
                        Column(horizontalAlignment = Alignment.End) {
                            Text("${s.score} pts · ${s.durationSeconds}s", color = TSColors.Emerald, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                            s.accuracyPct?.let { acc ->
                                Text("${acc.toInt()}% acc" + (s.avgReactionMs?.let { " · ${it}ms" } ?: ""), color = TSColors.TextSecondary, fontSize = 11.sp)
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun StatCard(label: String, value: String, accent: Color, modifier: Modifier = Modifier) {
    Surface(shape = RoundedCornerShape(18.dp), color = TSColors.CardBg, border = BorderStroke(1.dp, accent.copy(alpha = 0.35f)), modifier = modifier) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(value, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 20.sp)
            Text(label, color = TSColors.TextSecondary, fontSize = 11.sp)
        }
    }
}

// ============================================================================
// 3. DETAILS OF VISION (INTERACTIVE EYE ANATOMY + 6 PLAYABLE VIDEOS + PAPERS)
// ============================================================================

@Composable
fun VisionScienceScreen(appState: AppState) {
    var selectedPart by remember { mutableStateOf(EyeAnatomyPart.all.first()) }
    var selectedLesson by remember { mutableStateOf(VisionVideoLesson.library.first()) }
    var isVideoPlaying by remember { mutableStateOf(false) }
    var chapterIdx by remember { mutableIntStateOf(0) }
    var videoPhase by remember { mutableFloatStateOf(0f) }
    var selectedCat by remember { mutableStateOf("All") }
    var search by remember { mutableStateOf("") }

    LaunchedEffect(isVideoPlaying, selectedLesson.id) {
        if (!isVideoPlaying) return@LaunchedEffect
        val lesson = selectedLesson
        for (i in chapterIdx until lesson.chapters.size) {
            if (!isVideoPlaying) break
            chapterIdx = i
            appState.audio.speakCalm(lesson.chapters[i].caption)
            val end = System.currentTimeMillis() + 5500
            while (System.currentTimeMillis() < end && isVideoPlaying) {
                delay(32)
                videoPhase += 0.05f
            }
        }
        isVideoPlaying = false
    }

    DisposableEffect(Unit) {
        onDispose { appState.audio.stopVoice() }
    }

    val filteredArticles = VisionArticleItem.library.filter { a ->
        (selectedCat == "All" || a.category == selectedCat) &&
            (search.isBlank() || a.title.contains(search, true) || a.summary.contains(search, true) || a.citation.contains(search, true))
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(TSColors.BgTop, TSColors.BgBottom))),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item { Text("Details of Vision", color = Color.White, fontSize = 24.sp, fontWeight = FontWeight.Bold) }

        // Interactive Human Eye Anatomy Vector Explorer
        item {
            Surface(shape = RoundedCornerShape(22.dp), color = TSColors.CardBg, border = BorderStroke(1.dp, selectedPart.accent.copy(alpha = 0.5f)), modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text("INTERACTIVE HUMAN EYE ANATOMY", color = TSColors.Emerald, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                    BoxWithConstraints(modifier = Modifier.fillMaxWidth().height(175.dp).clip(RoundedCornerShape(16.dp)).background(Color.Black.copy(alpha = 0.28f))) {
                        Canvas(modifier = Modifier.fillMaxSize()) {
                            val cy = size.height * 0.52f
                            val gc = Offset(size.width * 0.53f, cy)
                            val r = minOf(size.height * 0.38f, size.width * 0.27f)
                            drawCircle(Color.White.copy(alpha = 0.06f), r, gc)
                            drawCircle(Color.White.copy(alpha = 0.35f), r, gc, style = Stroke(2.dp.toPx()))
                            drawArc(TSColors.Rose, -68f, 136f, false, Offset(gc.x - r * 0.85f, gc.y - r * 0.85f), Size(r * 1.7f, r * 1.7f), style = Stroke(4.dp.toPx(), cap = StrokeCap.Round))
                            drawArc(TSColors.Emerald, 120f, 120f, false, Offset(gc.x - r * 1.25f, gc.y - r * 0.55f), Size(r * 1.1f, r * 1.1f), style = Stroke(3.5.dp.toPx(), cap = StrokeCap.Round))
                            drawOval(TSColors.Amber.copy(alpha = 0.36f), Offset(gc.x - r * 0.62f, cy - r * 0.34f), Size(r * 0.28f, r * 0.68f))
                        }
                        EyeAnatomyPart.all.forEach { part ->
                            val active = part.id == selectedPart.id
                            Box(
                                modifier = Modifier
                                    .offset(x = maxWidth * part.hx - 10.dp, y = maxHeight * part.hy - 10.dp)
                                    .size(if (active) 20.dp else 14.dp)
                                    .clip(CircleShape)
                                    .background(part.accent)
                                    .clickable { selectedPart = part }
                            )
                        }
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                        EyeAnatomyPart.all.forEach { part ->
                            val active = part.id == selectedPart.id
                            Surface(
                                shape = RoundedCornerShape(50),
                                color = if (active) part.accent.copy(alpha = 0.28f) else Color.White.copy(alpha = 0.06f),
                                modifier = Modifier.clickable { selectedPart = part }
                            ) {
                                Text(part.name.substringBefore(" &"), color = if (active) Color.White else TSColors.TextSecondary, fontSize = 11.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp))
                            }
                        }
                    }

                    Column(modifier = Modifier.fillMaxWidth().background(Color.Black.copy(alpha = 0.28f), RoundedCornerShape(14.dp)).padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text("${selectedPart.name} · ${selectedPart.roleTag}", color = selectedPart.accent, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                        Text(selectedPart.summary, color = Color.White.copy(alpha = 0.9f), fontSize = 12.sp)
                        Text("Eye Yoga Tip: ${selectedPart.wellnessTip}", color = TSColors.Emerald, fontSize = 11.sp)
                    }
                }
            }
        }

        // Playable In-App Vision Science Videos (6 Lessons)
        item {
            val locked = selectedLesson.isProOnly && !appState.isPro
            val chapter = selectedLesson.chapters[chapterIdx.coerceIn(0, selectedLesson.chapters.lastIndex)]
            Surface(shape = RoundedCornerShape(22.dp), color = TSColors.CardBg, border = BorderStroke(1.dp, selectedLesson.accent.copy(alpha = 0.5f)), modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text("PLAYABLE IN-APP VISION VIDEOS (6)", color = TSColors.Emerald, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                        VisionVideoLesson.library.forEach { lesson ->
                            val active = lesson.id == selectedLesson.id
                            Surface(
                                shape = RoundedCornerShape(50),
                                color = if (active) lesson.accent.copy(alpha = 0.28f) else Color.White.copy(alpha = 0.06f),
                                modifier = Modifier.clickable {
                                    isVideoPlaying = false; appState.audio.stopVoice()
                                    selectedLesson = lesson; chapterIdx = 0
                                }
                            ) {
                                Text(lesson.category, color = if (active) Color.White else if (lesson.isProOnly && !appState.isPro) TSColors.Amber else TSColors.TextSecondary, fontSize = 11.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp))
                            }
                        }
                    }

                    Box(
                        modifier = Modifier.fillMaxWidth().height(145.dp).clip(RoundedCornerShape(16.dp)).background(Color.Black.copy(alpha = 0.34f)),
                        contentAlignment = Alignment.Center
                    ) {
                        if (locked) {
                            Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Icon(Icons.Default.Star, contentDescription = null, tint = TSColors.Amber)
                                Text(selectedLesson.title, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp, textAlign = TextAlign.Center)
                                Button(onClick = { appState.showProSheet = true }, colors = ButtonDefaults.buttonColors(containerColor = TSColors.Amber, contentColor = Color.Black), shape = RoundedCornerShape(50)) {
                                    Text("Unlock Pro Video →", fontWeight = FontWeight.Bold, fontSize = 12.sp)
                                }
                            }
                        } else {
                            Canvas(modifier = Modifier.fillMaxSize()) {
                                val cx = size.width / 2f; val cy = size.height / 2f
                                val r = 34.dp.toPx() + sin(videoPhase) * 18.dp.toPx()
                                drawCircle(selectedLesson.accent.copy(alpha = 0.28f), r, Offset(cx, cy))
                                drawCircle(selectedLesson.accent, r, Offset(cx, cy), style = Stroke(2.5.dp.toPx()))
                                val ox = cx + sin(videoPhase * 1.4f) * size.width * 0.28f
                                val oy = cy + sin(videoPhase * 2.8f) * size.height * 0.24f
                                drawCircle(Color.White, 8.dp.toPx(), Offset(ox, oy))
                            }
                        }
                    }

                    if (!locked) {
                        Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(selectedLesson.title, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                                Text(chapter.heading, color = selectedLesson.accent, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                            }
                            Button(
                                onClick = {
                                    if (isVideoPlaying) { isVideoPlaying = false; appState.audio.stopVoice() } else isVideoPlaying = true
                                },
                                colors = ButtonDefaults.buttonColors(containerColor = TSColors.Emerald, contentColor = Color.Black),
                                shape = RoundedCornerShape(50),
                                contentPadding = PaddingValues(horizontal = 14.dp, vertical = 6.dp)
                            ) {
                                Icon(if (isVideoPlaying) Icons.Default.Pause else Icons.Default.PlayArrow, contentDescription = null, modifier = Modifier.size(16.dp))
                                Text(if (isVideoPlaying) "Pause" else "Play", fontWeight = FontWeight.Bold, fontSize = 12.sp)
                            }
                        }
                        Text(chapter.caption, color = Color.White.copy(alpha = 0.88f), fontSize = 12.sp)
                    }
                }
            }
        }

        // Peer-Reviewed Research Library Search & Filter
        item {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("PEER-REVIEWED RESEARCH & GUIDES", color = TSColors.Cyan, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                OutlinedTextField(value = search, onValueChange = { search = it }, label = { Text("Search papers, authors, blink...") }, modifier = Modifier.fillMaxWidth())
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                    VisionArticleItem.categories.forEach { cat ->
                        val active = cat == selectedCat
                        Surface(shape = RoundedCornerShape(50), color = if (active) TSColors.Teal.copy(alpha = 0.35f) else Color.White.copy(alpha = 0.06f), modifier = Modifier.clickable { selectedCat = cat }) {
                            Text(cat, color = if (active) Color.White else TSColors.TextSecondary, fontSize = 11.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(horizontal = 11.dp, vertical = 6.dp))
                        }
                    }
                }
            }
        }

        items(filteredArticles) { art ->
            val locked = art.isProOnly && !appState.isPro
            Surface(shape = RoundedCornerShape(18.dp), color = TSColors.CardBg, border = BorderStroke(1.dp, if (art.isProOnly) TSColors.Amber.copy(alpha = 0.4f) else TSColors.CardBorder), modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text(art.category.uppercase(), color = TSColors.Emerald, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                        if (art.isProOnly) Text(if (locked) "PRO LOCKED" else "PRO", color = TSColors.Amber, fontSize = 10.sp, fontWeight = FontWeight.Black)
                    }
                    Text(art.title, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                    Text(art.summary, color = TSColors.TextSecondary, fontSize = 12.sp)
                    if (locked) {
                        TextButton(onClick = { appState.showProSheet = true }) { Text("Unlock Full Pro Research Paper →", color = TSColors.Amber) }
                    } else {
                        art.takeaways.forEach { tip ->
                            Text("• $tip", color = Color.White.copy(alpha = 0.85f), fontSize = 11.sp)
                        }
                    }
                    Text("${art.citation} (${art.year})", color = TSColors.Teal, fontSize = 11.sp)
                }
            }
        }
    }
}

// ============================================================================
// 4. PRO HUB (BUY PRO PLANS + 3 GUIDED COACHING RECORDINGS + COMPARISON)
// ============================================================================

@Composable
fun ProHubOverlay(appState: AppState, onDismiss: () -> Unit) {
    val context = LocalContext.current
    val activity = context as? Activity
    val scope = rememberCoroutineScope()
    var playingRecId by remember { mutableStateOf<String?>(null) }
    var recStepIdx by remember { mutableIntStateOf(0) }

    fun stopAudio() {
        playingRecId = null
        appState.audio.stopVoice()
        appState.audio.stopAmbient()
    }

    LaunchedEffect(Unit) {
        appState.billing.connect()
        if (appState.isSignedIn) {
            appState.syncFromSupabase()
        }
    }

    DisposableEffect(Unit) {
        onDispose { stopAudio() }
    }

    Box(modifier = Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(TSColors.BgTop, TSColors.BgBottom)))) {
        LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
            item {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text(if (appState.isPro) "TherapiStrain Pro Active" else "Upgrade to Pro", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 22.sp)
                    IconButton(onClick = { stopAudio(); onDismiss() }) { Icon(Icons.Default.Close, contentDescription = "Close", tint = Color.White) }
                }
            }

            appState.billing.statusMessage?.let { msg ->
                item {
                    Text(msg, color = TSColors.Emerald, fontSize = 12.sp, fontWeight = FontWeight.Bold, modifier = Modifier.fillMaxWidth().background(TSColors.Emerald.copy(alpha = 0.14f), RoundedCornerShape(14.dp)).padding(12.dp))
                }
            }

            // 3 Interactive Pro Plans (Google Play Billing v7 + Debug Simulator Unlock)
            items(ProPlanOption.tiers) { tier ->
                val isCurrent = appState.billing.activePlanId == tier.id || appState.cloudActivePlanTier == tier.id
                val price = appState.billing.displayPrice(tier)
                Surface(
                    shape = RoundedCornerShape(20.dp),
                    color = TSColors.CardBg,
                    border = BorderStroke(1.dp, if (tier.isPopular) TSColors.Amber else TSColors.Teal.copy(alpha = 0.4f)),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Column {
                                tier.badge?.let { Text(it, color = TSColors.Amber, fontSize = 9.sp, fontWeight = FontWeight.Black) }
                                Text(tier.name, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 17.sp)
                                Text(tier.sublabel, color = TSColors.TextSecondary, fontSize = 11.sp)
                            }
                            Column(horizontalAlignment = Alignment.End) {
                                Text(price, color = if (tier.isPopular) TSColors.Amber else TSColors.Emerald, fontWeight = FontWeight.Bold, fontSize = 22.sp)
                                Text(tier.cadence, color = TSColors.TextSecondary, fontSize = 11.sp)
                            }
                        }
                        tier.highlights.forEach { h -> Text("✓ $h", color = Color.White.copy(alpha = 0.88f), fontSize = 12.sp) }
                        Button(
                            onClick = { appState.billing.purchasePlan(activity, tier) },
                            enabled = !isCurrent && !appState.billing.isPurchasing,
                            colors = ButtonDefaults.buttonColors(containerColor = if (tier.isPopular) TSColors.Amber else TSColors.Emerald, contentColor = Color.Black),
                            shape = RoundedCornerShape(50),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(if (isCurrent) "Current Active Plan ✓" else "Unlock ${tier.name} ($price)", fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }

            item {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                    TextButton(onClick = { appState.billing.restorePurchases() }) { Text("Restore Purchases", color = TSColors.Teal) }
                    if (BuildConfig.DEBUG && appState.isPro) {
                        TextButton(onClick = { appState.billing.resetDebugPro() }) { Text("Test Free Tier", color = TSColors.TextSecondary) }
                    }
                }
            }

            // 3 Playable Pro Guided Coaching Audio Recordings
            item { Text("GUIDED COACHING RECORDINGS", color = TSColors.Emerald, fontSize = 11.sp, fontWeight = FontWeight.Bold) }
            items(CoachingRecordingItem.library) { rec ->
                val isPlaying = playingRecId == rec.id
                Surface(shape = RoundedCornerShape(16.dp), color = TSColors.CardBg, border = BorderStroke(1.dp, if (isPlaying) TSColors.Emerald else TSColors.CardBorder), modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                            IconButton(
                                onClick = {
                                    if (!appState.isPro) return@IconButton
                                    if (isPlaying) { stopAudio(); return@IconButton }
                                    stopAudio()
                                    playingRecId = rec.id; recStepIdx = 0
                                    appState.audio.startAmbient(GameCategory.ERGONOMICS)
                                    scope.launch {
                                        for (i in rec.scriptSteps.indices) {
                                            if (playingRecId != rec.id) break
                                            recStepIdx = i
                                            appState.audio.speakCalm(rec.scriptSteps[i])
                                            delay(7000)
                                        }
                                        if (playingRecId == rec.id) stopAudio()
                                    }
                                },
                                modifier = Modifier.clip(CircleShape).background(if (appState.isPro) TSColors.Emerald.copy(alpha = 0.2f) else TSColors.Amber.copy(alpha = 0.16f))
                            ) {
                                Icon(
                                    imageVector = if (!appState.isPro) Icons.Default.Lock else if (isPlaying) Icons.Default.Stop else Icons.Default.PlayArrow,
                                    contentDescription = "Play Recording",
                                    tint = if (appState.isPro) TSColors.Emerald else TSColors.Amber
                                )
                            }
                            Column(modifier = Modifier.weight(1f)) {
                                Text(rec.title, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                                Text("${rec.category} · ${rec.durationLabel}", color = TSColors.TextSecondary, fontSize = 11.sp)
                            }
                        }
                        Text(rec.summary, color = TSColors.TextSecondary, fontSize = 12.sp)
                        if (isPlaying && recStepIdx < rec.scriptSteps.size) {
                            LinearProgressIndicator(progress = { (recStepIdx + 1f) / rec.scriptSteps.size }, color = TSColors.Emerald, modifier = Modifier.fillMaxWidth())
                            Text("\"${rec.scriptSteps[recStepIdx]}\"", color = TSColors.Emerald, fontSize = 12.sp, fontStyle = FontStyle.Italic)
                        }
                    }
                }
            }

            // 8-Row Free vs Pro Feature Comparison Table
            item {
                Surface(shape = RoundedCornerShape(18.dp), color = TSColors.CardBg, border = BorderStroke(1.dp, TSColors.Amber.copy(alpha = 0.4f)), modifier = Modifier.fillMaxWidth()) {
                    Column {
                        Row(modifier = Modifier.fillMaxWidth().background(Color.White.copy(alpha = 0.06f)).padding(12.dp)) {
                            Text("FEATURE", color = TSColors.TextSecondary, fontSize = 10.sp, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                            Text("FREE", color = TSColors.TextSecondary, fontSize = 10.sp, fontWeight = FontWeight.Bold, modifier = Modifier.width(68.dp))
                            Text("PRO", color = TSColors.Amber, fontSize = 10.sp, fontWeight = FontWeight.Bold, modifier = Modifier.width(96.dp))
                        }
                        ProComparisonRow.rows.forEach { r ->
                            HorizontalDivider(color = Color.White.copy(alpha = 0.06f))
                            Row(modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 9.dp)) {
                                Text(r.feature, color = Color.White, fontSize = 12.sp, modifier = Modifier.weight(1f))
                                Text(r.freeValue, color = TSColors.TextSecondary, fontSize = 11.sp, modifier = Modifier.width(68.dp))
                                Text(r.proValue, color = TSColors.Emerald, fontSize = 11.sp, fontWeight = FontWeight.Bold, modifier = Modifier.width(96.dp))
                            }
                        }
                    }
                }
            }
        }
    }
}

// ============================================================================
// 5. SETTINGS TAB, EMAIL + PASSWORD AUTH DIALOG & FIRST-LAUNCH DISCLAIMER
// ============================================================================

@Composable
fun SettingsScreen(appState: AppState) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var confirmDelete by remember { mutableStateOf(false) }
    var statusMsg by remember { mutableStateOf<String?>(null) }
    var voiceOn by remember { mutableStateOf(appState.audio.voiceEnabled) }
    var musicOn by remember { mutableStateOf(appState.audio.musicEnabled) }

    fun openUrl(url: String) {
        runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) }
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(TSColors.BgTop, TSColors.BgBottom))),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item { Text("Settings", color = Color.White, fontSize = 24.sp, fontWeight = FontWeight.Bold) }

        item {
            Surface(shape = RoundedCornerShape(20.dp), color = TSColors.CardBg, modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("ACCOUNT & CLOUD SYNC", color = TSColors.Emerald, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                    if (appState.isSignedIn) {
                        Text(appState.displayName, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                        appState.emailAddress?.let { Text(it, color = TSColors.TextSecondary, fontSize = 12.sp) }
                        appState.phoneNumber?.let { Text("Phone: $it", color = TSColors.TextSecondary, fontSize = 12.sp) }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(
                                onClick = { scope.launch { appState.syncFromSupabase() } },
                                enabled = !appState.isSyncingCloud,
                                colors = ButtonDefaults.buttonColors(containerColor = TSColors.Teal, contentColor = Color.Black),
                                shape = RoundedCornerShape(50)
                            ) {
                                Icon(Icons.Default.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(4.dp))
                                Text(if (appState.isSyncingCloud) "Syncing..." else "Sync Cloud Data", fontWeight = FontWeight.Bold, fontSize = 12.sp)
                            }
                            OutlinedButton(onClick = { appState.signOut() }, shape = RoundedCornerShape(50)) {
                                Text("Sign Out", color = TSColors.Rose, fontSize = 12.sp)
                            }
                        }
                        appState.lastSyncedLabel?.let { Text("Last synced with Web & iOS at $it", color = TSColors.TextSecondary, fontSize = 11.sp) }
                    } else {
                        Button(
                            onClick = { appState.showAuthDialog = true },
                            colors = ButtonDefaults.buttonColors(containerColor = TSColors.Emerald, contentColor = Color.Black),
                            shape = RoundedCornerShape(50),
                            modifier = Modifier.fillMaxWidth()
                        ) { Text("Sign In / Create Free Account", fontWeight = FontWeight.Bold) }
                    }
                    OutlinedButton(onClick = { appState.showProSheet = true }, shape = RoundedCornerShape(50), modifier = Modifier.fillMaxWidth()) {
                        Text(if (appState.isPro) "Manage TherapiStrain Pro" else "Compare & Buy Pro Plans", color = TSColors.Amber, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        item {
            Surface(shape = RoundedCornerShape(20.dp), color = TSColors.CardBg, modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("TRAINING & AUDIO PREFERENCES", color = TSColors.Emerald, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                        Text("Daily Goal: ${appState.dailyGoalMinutes} min", color = Color.White, fontSize = 14.sp)
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedButton(onClick = { appState.updateDailyGoal(appState.dailyGoalMinutes - 1) }, contentPadding = PaddingValues(0.dp), modifier = Modifier.size(34.dp)) { Text("-") }
                            OutlinedButton(onClick = { appState.updateDailyGoal(appState.dailyGoalMinutes + 1) }, contentPadding = PaddingValues(0.dp), modifier = Modifier.size(34.dp)) { Text("+") }
                        }
                    }
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                        Text("Voice Coach (Close / Open Eye Cues)", color = Color.White, fontSize = 13.sp)
                        Switch(checked = voiceOn, onCheckedChange = { voiceOn = it; appState.audio.voiceEnabled = it })
                    }
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                        Text("Soothing Spa Ambient Music", color = Color.White, fontSize = 13.sp)
                        Switch(checked = musicOn, onCheckedChange = { musicOn = it; appState.audio.musicEnabled = it })
                    }
                }
            }
        }

        item {
            Surface(shape = RoundedCornerShape(20.dp), color = TSColors.CardBg, modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("WELLNESS & PRIVACY COMPLIANCE", color = TSColors.Emerald, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                    Text("TherapiStrain supports dynamic vision training, visual comfort, eye fatigue relief, reaction speed, and healthy blink habits. Not a medical device. Zero camera video is ever saved or uploaded.", color = TSColors.TextSecondary, fontSize = 12.sp)
                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        TextButton(onClick = { openUrl(AppConfig.PRIVACY_URL) }) { Text("Privacy Policy", color = TSColors.Teal, fontSize = 12.sp) }
                        TextButton(onClick = { openUrl(AppConfig.TERMS_URL) }) { Text("Terms", color = TSColors.Teal, fontSize = 12.sp) }
                        TextButton(onClick = { openUrl(AppConfig.SUPPORT_URL) }) { Text("Support", color = TSColors.Teal, fontSize = 12.sp) }
                    }
                }
            }
        }

        if (appState.isSignedIn) {
            item {
                OutlinedButton(
                    onClick = { confirmDelete = true },
                    border = BorderStroke(1.dp, TSColors.Rose.copy(alpha = 0.6f)),
                    shape = RoundedCornerShape(50),
                    modifier = Modifier.fillMaxWidth()
                ) { Text("Delete Account Permanently", color = TSColors.Rose, fontWeight = FontWeight.Bold) }
            }
        }

        statusMsg?.let { m ->
            item { Text(m, color = TSColors.Emerald, fontSize = 12.sp) }
        }
    }

    if (confirmDelete) {
        AlertDialog(
            onDismissRequest = { confirmDelete = false },
            title = { Text("Delete Account Permanently?") },
            text = { Text("This permanently erases your TherapiStrain profile, streaks, favorites, and workout history across Web, Android, and iOS.") },
            confirmButton = {
                TextButton(onClick = {
                    confirmDelete = false
                    scope.launch {
                        val res = appState.deleteAccountPermanently()
                        statusMsg = if (res.isSuccess) "Account permanently deleted." else res.exceptionOrNull()?.message
                    }
                }) { Text("Delete Permanently", color = TSColors.Rose) }
            },
            dismissButton = { TextButton(onClick = { confirmDelete = false }) { Text("Cancel") } }
        )
    }
}

@Composable
fun AuthDialog(appState: AppState) {
    val scope = rememberCoroutineScope()
    var isSignUp by remember { mutableStateOf(false) }
    var name by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var phone by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    var errorMsg by remember { mutableStateOf<String?>(null) }
    var infoMsg by remember { mutableStateOf<String?>(null) }

    AlertDialog(
        onDismissRequest = { appState.showAuthDialog = false },
        title = { Text(if (isSignUp) "Create Free Account" else "Sign In") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.verticalScroll(rememberScrollState())) {
                appState.authPromptReason?.let { Text(it, color = TSColors.Emerald, fontSize = 12.sp) }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    OutlinedButton(onClick = { isSignUp = false; errorMsg = null }, modifier = Modifier.weight(1f)) {
                        Text("Sign In", color = if (!isSignUp) TSColors.Emerald else TSColors.TextSecondary)
                    }
                    OutlinedButton(onClick = { isSignUp = true; errorMsg = null }, modifier = Modifier.weight(1f)) {
                        Text("Sign Up", color = if (isSignUp) TSColors.Emerald else TSColors.TextSecondary)
                    }
                }
                if (isSignUp) {
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Full Name") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                }
                OutlinedTextField(value = email, onValueChange = { email = it }, label = { Text("Email Address") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(
                    value = password,
                    onValueChange = { password = it },
                    label = { Text(if (isSignUp) "Password (min 8 chars)" else "Password") },
                    visualTransformation = PasswordVisualTransformation(),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                if (isSignUp) {
                    OutlinedTextField(value = phone, onValueChange = { phone = it }, label = { Text("Phone Number (Optional)") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                }
                errorMsg?.let { Text(it, color = TSColors.Rose, fontSize = 12.sp) }
                infoMsg?.let { Text(it, color = TSColors.Emerald, fontSize = 12.sp) }
            }
        },
        confirmButton = {
            Button(
                enabled = !loading && email.isNotBlank() && password.isNotBlank(),
                onClick = {
                    loading = true; errorMsg = null; infoMsg = null
                    scope.launch {
                        if (isSignUp) {
                            if (name.trim().length < 2) { errorMsg = "Enter your name (at least 2 characters)."; loading = false; return@launch }
                            if (password.length < 8) { errorMsg = "Password must be at least 8 characters."; loading = false; return@launch }
                            val res = appState.signUpWithEmailPassword(name, email, password, phone.ifBlank { null })
                            loading = false
                            res.onSuccess { signedIn ->
                                if (!signedIn) infoMsg = "Account created! Check $email to confirm, then Sign In."
                            }.onFailure { errorMsg = it.message }
                        } else {
                            val res = appState.signInWithEmailPassword(email, password)
                            loading = false
                            res.onFailure { errorMsg = it.message }
                        }
                    }
                }
            ) { Text(if (loading) "Please wait..." else if (isSignUp) "Create Account" else "Sign In") }
        },
        dismissButton = { TextButton(onClick = { appState.showAuthDialog = false }) { Text("Close") } }
    )
}

@Composable
fun WellnessDisclaimerScreen(onAccept: () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(TSColors.BgTop, TSColors.BgBottom)))
            .padding(28.dp),
        verticalArrangement = Arrangement.Center
    ) {
        TherapiStrainLogo(animateEye = true, showSubtitle = true)
        Spacer(Modifier.height(22.dp))
        Text("FIRST-LAUNCH WELLNESS NOTICE", color = TSColors.Emerald, fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.2.sp)
        Spacer(Modifier.height(10.dp))
        Text(
            "TherapiStrain is a general wellness and eye-ergonomics companion designed to support dynamic vision training, visual comfort, eye fatigue relief, reaction speed, and healthy blink habits.",
            color = Color.White,
            fontSize = 15.sp,
            lineHeight = 22.sp
        )
        Spacer(Modifier.height(14.dp))
        Surface(shape = RoundedCornerShape(16.dp), color = TSColors.CardBg, modifier = Modifier.fillMaxWidth()) {
            Text(
                "Important: TherapiStrain is not a medical device and does not diagnose, treat, cure, or prevent any eye disease or alter optical prescriptions. Zero camera video is ever saved or uploaded.",
                color = TSColors.TextSecondary,
                fontSize = 12.sp,
                lineHeight = 18.sp,
                modifier = Modifier.padding(14.dp)
            )
        }
        Spacer(Modifier.height(28.dp))
        Button(
            onClick = onAccept,
            colors = ButtonDefaults.buttonColors(containerColor = TSColors.Emerald, contentColor = Color.Black),
            shape = RoundedCornerShape(50),
            modifier = Modifier.fillMaxWidth().height(52.dp)
        ) { Text("I Understand — Start TherapiStrain", fontWeight = FontWeight.Bold, fontSize = 15.sp) }
    }
}
