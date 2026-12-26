package com.therapistrain.app.ui

import android.app.Activity
import android.view.WindowManager
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.VolumeOff
import androidx.compose.material.icons.filled.VolumeUp
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.therapistrain.app.data.AppState
import com.therapistrain.app.data.GameCategory
import com.therapistrain.app.data.GameSpec
import com.therapistrain.app.data.SpeedPreset
import com.therapistrain.app.data.TSColors
import kotlinx.coroutines.delay
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.sin
import kotlin.random.Random

private enum class DrillPhase { READY, PLAYING, SUMMARY }

@Composable
fun DrillPlayerScreen(
    appState: AppState,
    spec: GameSpec,
    routineHeader: String? = null,
    onAdvanceRoutine: (() -> Unit)? = null,
    onClose: () -> Unit
) {
    val context = LocalContext.current
    var phase by remember(spec.id) { mutableStateOf(DrillPhase.READY) }
    var timeLeft by remember(spec.id) { mutableIntStateOf(spec.defaultDurationSeconds) }
    var score by remember(spec.id) { mutableIntStateOf(0) }
    var hits by remember(spec.id) { mutableIntStateOf(0) }
    var attempts by remember(spec.id) { mutableIntStateOf(0) }
    var rtSum by remember(spec.id) { mutableIntStateOf(0) }
    var rtCount by remember(spec.id) { mutableIntStateOf(0) }
    var blinkStep by remember(spec.id) { mutableStateOf("Close your eyes gently") }
    var blinkOpenness by remember(spec.id) { mutableFloatStateOf(0.08f) }
    var blinkCycles by remember(spec.id) { mutableIntStateOf(0) }
    var voiceEnabled by remember { mutableStateOf(appState.audio.voiceEnabled) }
    var musicEnabled by remember { mutableStateOf(appState.audio.musicEnabled) }
    var dichoptic by remember { mutableStateOf(spec.id == "dichoptic_chase") }

    // Keep screen awake during active drills (AGENTS.md Rule #5)
    DisposableEffect(phase) {
        val window = (context as? Activity)?.window
        if (phase == DrillPhase.PLAYING) {
            window?.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        } else {
            window?.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }
        onDispose {
            window?.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            appState.audio.stopVoice()
            appState.audio.stopAmbient()
        }
    }

    fun finishDrill() {
        if (phase != DrillPhase.PLAYING) return
        phase = DrillPhase.SUMMARY
        appState.audio.stopAmbient()
        val elapsed = maxOf(1, spec.defaultDurationSeconds - timeLeft)
        val acc = if (attempts > 0) (hits.toDouble() / attempts.toDouble()) * 100.0 else 100.0
        val avgRt = if (rtCount > 0) rtSum / rtCount else null
        appState.recordCompletedSession(
            spec = spec,
            durationSeconds = elapsed,
            score = if (spec.id == "squeeze_blink") blinkCycles else score,
            accuracyPct = acc,
            avgReactionMs = avgRt,
            blinkCount = if (spec.id == "squeeze_blink") blinkCycles else null
        )
        if (!appState.showRollAndBlinkOverlay) {
            appState.audio.speakCalm("Session complete. Take a calm breath.")
        }
    }

    fun startDrill() {
        timeLeft = minOf(spec.defaultDurationSeconds, spec.maxDurationSeconds)
        score = 0; hits = 0; attempts = 0; rtSum = 0; rtCount = 0; blinkCycles = 0
        blinkOpenness = 0.08f
        phase = DrillPhase.PLAYING
        appState.audio.startAmbient(spec.category)
        if (spec.id == "focus_20_20_20") {
            appState.audio.speakCalm("Look at something at least twenty feet away. Soften your gaze and blink naturally.")
        } else if (spec.id != "squeeze_blink") {
            appState.audio.speakCalm(spec.instructions)
        }
    }

    LaunchedEffect(phase) {
        if (phase != DrillPhase.PLAYING) return@LaunchedEffect
        var tick = 0
        while (phase == DrillPhase.PLAYING && timeLeft > 0) {
            if (spec.id == "squeeze_blink") {
                when (tick % 5) {
                    0 -> { blinkStep = "Close your eyes gently"; blinkOpenness = 0.08f; appState.audio.speakCalm("Close your eyes gently.") }
                    1 -> { blinkStep = "Gently squeeze eyelids"; blinkOpenness = 0.07f; appState.audio.speakCalm("Gently squeeze your eyelids.") }
                    3 -> { blinkStep = "Relax eyelids"; blinkOpenness = 0.35f; appState.audio.speakCalm("Relax your eyelids.") }
                    4 -> { blinkStep = "Open your eyes softly"; blinkOpenness = 1.0f; blinkCycles += 1; appState.audio.playSoftChime(); appState.audio.speakCalm("Open your eyes softly.") }
                }
            }
            delay(1000)
            tick += 1
            timeLeft = maxOf(0, timeLeft - 1)
        }
        if (phase == DrillPhase.PLAYING) finishDrill()
    }

    fun onHit(rtMs: Int) {
        score += 1; hits += 1; attempts += 1
        rtSum += maxOf(90, rtMs); rtCount += 1
        appState.audio.playSoftChime()
    }

    fun onMiss() {
        attempts += 1
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(TSColors.BgTop, TSColors.BgBottom)))
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // Header
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
                IconButton(onClick = onClose) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = Color.White)
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text((routineHeader ?: spec.badge).uppercase(), color = spec.accent, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                    Text(spec.name, color = Color.White, fontSize = 17.sp, fontWeight = FontWeight.Bold)
                }
                IconButton(onClick = { appState.toggleFavorite(spec) }) {
                    val fav = appState.isFavorite(spec.id)
                    Icon(if (fav) Icons.Default.Favorite else Icons.Default.FavoriteBorder, contentDescription = "Favorite", tint = if (fav) TSColors.Rose else TSColors.TextSecondary)
                }
            }

            when (phase) {
                DrillPhase.READY -> {
                    Surface(
                        shape = RoundedCornerShape(24.dp),
                        color = TSColors.CardBg,
                        border = BorderStroke(1.dp, spec.accent.copy(alpha = 0.4f)),
                        modifier = Modifier
                            .fillMaxWidth()
                            .verticalScroll(rememberScrollState())
                    ) {
                        Column(modifier = Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                            Text(spec.tagline, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                            Text(spec.instructions, color = TSColors.TextSecondary, fontSize = 13.sp, lineHeight = 19.sp)

                            if (spec.category != GameCategory.ERGONOMICS) {
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                                    SpeedPreset.entries.forEach { preset ->
                                        val locked = preset.isProOnly && !appState.isPro
                                        val active = appState.preferredSpeed == preset
                                        Surface(
                                            shape = RoundedCornerShape(50),
                                            color = if (active) TSColors.Teal.copy(alpha = 0.35f) else Color.White.copy(alpha = 0.06f),
                                            border = BorderStroke(1.dp, if (active) TSColors.Emerald else TSColors.CardBorder),
                                            modifier = Modifier
                                                .weight(1f)
                                                .clickable {
                                                    if (locked) appState.showProSheet = true else appState.updatePreferredSpeed(preset)
                                                }
                                        ) {
                                            Text(
                                                preset.shortLabel,
                                                color = if (active) Color.White else if (locked) TSColors.Amber else TSColors.TextSecondary,
                                                fontSize = 11.sp,
                                                fontWeight = FontWeight.Bold,
                                                textAlign = TextAlign.Center,
                                                modifier = Modifier.padding(vertical = 8.dp)
                                            )
                                        }
                                    }
                                }
                            }

                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                                Text("Voice Coach Guidance", color = Color.White, fontSize = 13.sp)
                                Switch(checked = voiceEnabled, onCheckedChange = { voiceEnabled = it; appState.audio.voiceEnabled = it })
                            }
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                                Text("Soothing Spa Ambient Music", color = Color.White, fontSize = 13.sp)
                                Switch(checked = musicEnabled, onCheckedChange = { musicEnabled = it; appState.audio.musicEnabled = it })
                            }
                            if (spec.supportsDichoptic) {
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                                    Text("Red / Cyan Dichoptic Tint", color = Color.White, fontSize = 13.sp)
                                    Switch(checked = dichoptic, onCheckedChange = { dichoptic = it })
                                }
                            }

                            Button(
                                onClick = { startDrill() },
                                colors = ButtonDefaults.buttonColors(containerColor = TSColors.Emerald, contentColor = Color.Black),
                                shape = RoundedCornerShape(50),
                                modifier = Modifier.fillMaxWidth().height(50.dp)
                            ) {
                                Icon(Icons.Default.PlayArrow, contentDescription = null)
                                Spacer(Modifier.width(6.dp))
                                Text("Start ${spec.shortName} Drill", fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }

                DrillPhase.PLAYING -> {
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text(
                            "${timeLeft}s",
                            color = TSColors.Emerald,
                            fontWeight = FontWeight.Bold,
                            fontSize = 13.sp,
                            modifier = Modifier
                                .background(TSColors.Emerald.copy(alpha = 0.16f), RoundedCornerShape(50))
                                .padding(horizontal = 12.dp, vertical = 5.dp)
                        )
                        if (spec.category != GameCategory.ERGONOMICS) {
                            Text("Score $score", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                        }
                        Spacer(Modifier.weight(1f))
                        IconButton(onClick = { voiceEnabled = !voiceEnabled; appState.audio.voiceEnabled = voiceEnabled }) {
                            Icon(if (voiceEnabled) Icons.Default.VolumeUp else Icons.Default.VolumeOff, contentDescription = "Voice", tint = if (voiceEnabled) TSColors.Emerald else TSColors.TextSecondary)
                        }
                        OutlinedButton(onClick = { finishDrill() }, shape = RoundedCornerShape(50), contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp)) {
                            Text("Finish", color = TSColors.Emerald, fontSize = 12.sp)
                        }
                    }

                    Surface(
                        shape = RoundedCornerShape(24.dp),
                        color = Color(0xFF060C1A),
                        border = BorderStroke(1.2.dp, spec.accent.copy(alpha = 0.4f)),
                        modifier = Modifier
                            .fillMaxWidth()
                            .weight(1f)
                    ) {
                        val speed = appState.preferredSpeed.multiplier
                        when (spec.id) {
                            "squeeze_blink", "focus_20_20_20" -> ErgonomicsArena(spec.id == "squeeze_blink", blinkStep, blinkOpenness, blinkCycles)
                            "teleportation" -> TeleportationArena(spec.accent, ::onHit, ::onMiss)
                            "clock_sweep" -> ClockSweepArena(spec.accent, ::onHit, ::onMiss)
                            "peripheral", "peripheral_dual", "tritan_pulse" -> PeripheralArena(spec.id, speed, ::onHit, ::onMiss)
                            "zigzag", "infinity_track" -> SmoothPursuitArena(spec.id == "infinity_track", spec.accent, speed, ::onHit, ::onMiss)
                            "depth_3d", "dichoptic_chase" -> DepthOrbitArena(spec.id == "dichoptic_chase", dichoptic, speed, ::onHit, ::onMiss)
                            "reflex_catcher" -> FallingStarsArena(speed, ::onHit, ::onMiss)
                            "focus_pulse" -> ContrastPulseArena(::onHit, ::onMiss)
                            "tile" -> TileScanArena(::onHit, ::onMiss)
                            "flash_memory" -> FlashMemoryArena(speed, ::onHit, ::onMiss)
                            "mot_skills" -> MotArena(speed, ::onHit, ::onMiss)
                            "mirror_match" -> MirrorMatchArena(::onHit, ::onMiss)
                            "stroop_reflex" -> StroopArena(::onHit, ::onMiss)
                            "quantum_sequence" -> SequenceMatrixArena(::onHit, ::onMiss)
                            "ishihara_plate" -> IshiharaPlateArena(::onHit, ::onMiss)
                            "hue_odd_one" -> SubtleHueArena(::onHit, ::onMiss)
                            "spectrum_sort" -> GradientSortArena(::onHit, ::onMiss)
                            "camo_shapes" -> CamoHuntArena(::onHit, ::onMiss)
                            else -> TeleportationArena(spec.accent, ::onHit, ::onMiss)
                        }
                    }
                }

                DrillPhase.SUMMARY -> {
                    Surface(
                        shape = RoundedCornerShape(24.dp),
                        color = TSColors.CardBg,
                        border = BorderStroke(1.dp, TSColors.Emerald.copy(alpha = 0.5f)),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(16.dp),
                            modifier = Modifier.padding(24.dp)
                        ) {
                            Text("Session Complete", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 22.sp)
                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                                SummaryMetric(if (spec.id == "squeeze_blink") "Blinks" else "Score", "${if (spec.id == "squeeze_blink") blinkCycles else score}", Modifier.weight(1f))
                                SummaryMetric("Accuracy", if (attempts > 0) "${(hits * 100) / attempts}%" else "100%", Modifier.weight(1f))
                                SummaryMetric("Avg RT", if (rtCount > 0) "${rtSum / rtCount} ms" else "—", Modifier.weight(1f))
                            }
                            if (onAdvanceRoutine != null) {
                                Button(
                                    onClick = onAdvanceRoutine,
                                    colors = ButtonDefaults.buttonColors(containerColor = TSColors.Emerald, contentColor = Color.Black),
                                    shape = RoundedCornerShape(50),
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Text("Next Drill in Routine →", fontWeight = FontWeight.Bold)
                                }
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                Button(onClick = { startDrill() }, colors = ButtonDefaults.buttonColors(containerColor = TSColors.Teal, contentColor = Color.Black), shape = RoundedCornerShape(50)) {
                                    Text("Play Again", fontWeight = FontWeight.Bold)
                                }
                                OutlinedButton(onClick = onClose, shape = RoundedCornerShape(50)) {
                                    Text("Done", color = Color.White)
                                }
                            }
                        }
                    }
                }
            }
        }

        if (appState.showRollAndBlinkOverlay) {
            RollAndBlinkOverlay(
                appState = appState,
                gamesCompleted = appState.completedDynamicDrillsCount,
                onDismiss = { appState.showRollAndBlinkOverlay = false }
            )
        }
    }
}

@Composable
private fun SummaryMetric(label: String, value: String, modifier: Modifier = Modifier) {
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = modifier
            .background(Color.Black.copy(alpha = 0.35f), RoundedCornerShape(14.dp))
            .padding(vertical = 12.dp)
    ) {
        Text(label, color = TSColors.TextSecondary, fontSize = 11.sp)
        Text(value, color = TSColors.Emerald, fontWeight = FontWeight.Bold, fontSize = 16.sp)
    }
}

// ============================================================================
// CRISP VECTOR ARENAS FOR ALL 23 DRILLS
// ============================================================================

@Composable
private fun ErgonomicsArena(isBlink: Boolean, stepText: String, openness: Float, cycles: Int) {
    Column(
        modifier = Modifier.fillMaxSize().padding(24.dp),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Box(contentAlignment = Alignment.Center, modifier = Modifier.size(200.dp)) {
            Canvas(modifier = Modifier.fillMaxSize()) {
                drawCircle(color = TSColors.Teal.copy(alpha = 0.22f), style = Stroke(width = 2.dp.toPx()))
                drawCircle(brush = Brush.radialGradient(listOf(TSColors.Emerald.copy(alpha = 0.24f), Color.Transparent)))
            }
            if (isBlink) {
                VectorEyeCanvas(openness = openness, width = 116.dp, height = 66.dp)
            } else {
                Text("20+ ft Away", color = TSColors.Emerald, fontSize = 20.sp, fontWeight = FontWeight.Bold)
            }
        }
        Spacer(Modifier.height(18.dp))
        Text(if (isBlink) stepText else "Soften your gaze on a distant object", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 18.sp, textAlign = TextAlign.Center)
        Spacer(Modifier.height(6.dp))
        Text(if (isBlink) "Complete Blinks: $cycles" else "Relax your shoulders and blink gently", color = TSColors.Emerald, fontSize = 13.sp)
    }
}

@Composable
private fun TeleportationArena(accent: Color, onHit: (Int) -> Unit, onMiss: () -> Unit) {
    var nx by remember { mutableFloatStateOf(0.5f) }
    var ny by remember { mutableFloatStateOf(0.5f) }
    var spawnedAt by remember { mutableLongStateOf(System.currentTimeMillis()) }

    BoxWithConstraints(
        modifier = Modifier
            .fillMaxSize()
            .pointerInput(nx, ny) {
                detectTapGestures { tap ->
                    val tx = size.width * nx
                    val ty = size.height * ny
                    if (hypot(tap.x - tx, tap.y - ty) <= 125f) {
                        onHit((System.currentTimeMillis() - spawnedAt).toInt())
                        nx = Random.nextFloat() * 0.68f + 0.16f
                        ny = Random.nextFloat() * 0.68f + 0.16f
                        spawnedAt = System.currentTimeMillis()
                    } else {
                        onMiss()
                    }
                }
            }
    ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val c = Offset(size.width * nx, size.height * ny)
            drawCircle(brush = Brush.radialGradient(listOf(accent.copy(alpha = 0.45f), Color.Transparent), c, 46.dp.toPx()), radius = 46.dp.toPx(), center = c)
            drawCircle(color = accent.copy(alpha = 0.8f), radius = 28.dp.toPx(), center = c, style = Stroke(width = 2.dp.toPx()))
            drawCircle(brush = Brush.radialGradient(listOf(Color.White, accent), c, 21.dp.toPx()), radius = 21.dp.toPx(), center = c)
            drawCircle(color = Color.White, radius = 3.dp.toPx(), center = c)
        }
    }
}

@Composable
private fun ClockSweepArena(accent: Color, onHit: (Int) -> Unit, onMiss: () -> Unit) {
    var activeHour by remember { mutableIntStateOf(12) }
    var spawnedAt by remember { mutableLongStateOf(System.currentTimeMillis()) }

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val cx = maxWidth / 2
        val cy = maxHeight / 2
        val radius = minOf(maxWidth, maxHeight) * 0.37f

        Canvas(modifier = Modifier.fillMaxSize()) {
            drawCircle(
                color = Color.White.copy(alpha = 0.12f),
                radius = radius.toPx(),
                style = Stroke(width = 1.5.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(12f, 14f)))
            )
            drawCircle(color = Color.White.copy(alpha = 0.3f), radius = 4.dp.toPx())
        }

        for (hr in 1..12) {
            val angle = (hr / 12.0) * 2.0 * PI - PI / 2.0
            val px = cx + (radius.value * cos(angle)).dp
            val py = cy + (radius.value * sin(angle)).dp
            val lit = hr == activeHour
            Box(
                modifier = Modifier
                    .offset(x = px - 20.dp, y = py - 20.dp)
                    .size(40.dp)
                    .clip(CircleShape)
                    .background(if (lit) accent else Color.White.copy(alpha = 0.08f))
                    .clickable {
                        if (lit) {
                            onHit((System.currentTimeMillis() - spawnedAt).toInt())
                            var next = Random.nextInt(1, 13)
                            while (next == activeHour) next = Random.nextInt(1, 13)
                            activeHour = next
                            spawnedAt = System.currentTimeMillis()
                        } else {
                            onMiss()
                        }
                    },
                contentAlignment = Alignment.Center
            ) {
                Text("$hr", color = if (lit) Color.Black else Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp)
            }
        }
    }
}

@Composable
private fun PeripheralArena(mode: String, speed: Float, onHit: (Int) -> Unit, onMiss: () -> Unit) {
    val isSplit = mode == "peripheral_dual"
    val isTritan = mode == "tritan_pulse"
    var activeIdx by remember { mutableIntStateOf(0) }
    var centerNum by remember { mutableIntStateOf(4) }
    var spawnedAt by remember { mutableLongStateOf(System.currentTimeMillis()) }

    fun nextCue() {
        var n = Random.nextInt(0, 8)
        while (n == activeIdx) n = Random.nextInt(0, 8)
        activeIdx = n
        centerNum = Random.nextInt(1, 10)
        spawnedAt = System.currentTimeMillis()
    }

    LaunchedEffect(isSplit, speed) {
        if (!isSplit) return@LaunchedEffect
        while (true) {
            delay((2200 / speed).toLong())
            nextCue()
        }
    }

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val cx = maxWidth / 2
        val cy = maxHeight / 2
        val radius = minOf(maxWidth, maxHeight) * 0.36f

        Box(
            modifier = Modifier
                .offset(x = cx - 29.dp, y = cy - 29.dp)
                .size(58.dp)
                .clip(CircleShape)
                .background(Color.White.copy(alpha = 0.08f)),
            contentAlignment = Alignment.Center
        ) {
            if (isSplit) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("$centerNum", color = if (centerNum % 2 == 0) TSColors.Emerald else TSColors.Amber, fontWeight = FontWeight.Black, fontSize = 20.sp)
                    Text(if (centerNum % 2 == 0) "EVEN" else "SKIP", color = TSColors.TextSecondary, fontSize = 8.sp)
                }
            } else {
                Text("+", color = TSColors.Emerald, fontWeight = FontWeight.Bold, fontSize = 22.sp)
            }
        }

        for (i in 0 until 8) {
            val angle = (i / 8.0) * 2.0 * PI - PI / 2.0
            val px = cx + (radius.value * cos(angle)).dp
            val py = cy + (radius.value * sin(angle)).dp
            val lit = i == activeIdx
            val col = when {
                lit && isTritan -> Color(0xFFF5D940)
                lit -> TSColors.Cyan
                isTritan -> Color(0xFF4770E0)
                else -> Color.White.copy(alpha = 0.1f)
            }
            Box(
                modifier = Modifier
                    .offset(x = px - 22.dp, y = py - 22.dp)
                    .size(44.dp)
                    .clip(CircleShape)
                    .background(col)
                    .clickable {
                        if (lit) {
                            if (isSplit && centerNum % 2 != 0) onMiss() else onHit((System.currentTimeMillis() - spawnedAt).toInt())
                            nextCue()
                        } else {
                            onMiss()
                        }
                    }
            )
        }
    }
}

@Composable
private fun SmoothPursuitArena(isInfinity: Boolean, accent: Color, speed: Float, onHit: (Int) -> Unit, onMiss: () -> Unit) {
    var phase by remember { mutableFloatStateOf(0f) }
    var lastTap by remember { mutableLongStateOf(0L) }

    LaunchedEffect(speed) {
        while (true) {
            delay(16)
            phase += 0.022f * speed
        }
    }

    val isPulse = if (isInfinity) abs(sin(phase)) < 0.24f else sin(phase * 2.5f) > 0.7f

    Box(
        modifier = Modifier
            .fillMaxSize()
            .pointerInput(isPulse) {
                detectTapGestures {
                    val now = System.currentTimeMillis()
                    if (now - lastTap > 320) {
                        lastTap = now
                        if (isPulse) onHit(200) else onMiss()
                    }
                }
            }
    ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val cx = size.width / 2f
            val cy = size.height / 2f
            val rx = size.width * 0.36f
            val ry = size.height * 0.26f

            val track = Path()
            for (i in 0..120) {
                val t = (i / 120f) * if (isInfinity) (2f * PI.toFloat()) else 4f
                val pt = if (isInfinity) {
                    Offset(cx + sin(t) * rx, cy + sin(t * 2f) * ry)
                } else {
                    val nx = if (t < 2f) t - 1f else 3f - t
                    Offset(cx + nx * rx, cy + sin(t * 2.4f) * ry)
                }
                if (i == 0) track.moveTo(pt.x, pt.y) else track.lineTo(pt.x, pt.y)
            }
            drawPath(track, color = Color.White.copy(alpha = 0.14f), style = Stroke(width = 2.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(12f, 14f))))

            val orbPos = if (isInfinity) {
                Offset(cx + sin(phase) * rx, cy + sin(phase * 2f) * ry)
            } else {
                val cyc = phase % 4f
                val nx = if (cyc < 2f) cyc - 1f else 3f - cyc
                Offset(cx + nx * rx, cy + sin(phase * 2.4f) * ry)
            }
            val orbColor = if (isPulse) TSColors.Amber else accent
            drawCircle(brush = Brush.radialGradient(listOf(orbColor.copy(alpha = 0.45f), Color.Transparent), orbPos, 38.dp.toPx()), radius = 38.dp.toPx(), center = orbPos)
            drawCircle(brush = Brush.radialGradient(listOf(Color.White, orbColor), orbPos, 20.dp.toPx()), radius = 20.dp.toPx(), center = orbPos)
        }
        Text(
            if (isInfinity) "Tap when the orb crosses the center ring" else "Tap when the orb flashes bright amber",
            color = TSColors.TextSecondary,
            fontSize = 11.sp,
            modifier = Modifier.align(Alignment.BottomCenter).padding(bottom = 14.dp)
        )
    }
}

@Composable
private fun DepthOrbitArena(isDichoptic: Boolean, stereo: Boolean, speed: Float, onHit: (Int) -> Unit, onMiss: () -> Unit) {
    var t by remember { mutableFloatStateOf(0f) }
    var lastTap by remember { mutableLongStateOf(0L) }

    LaunchedEffect(speed) {
        while (true) {
            delay(16)
            t += 0.025f * speed
        }
    }

    val aligned = if (isDichoptic) abs(sin(t * 1.4f)) < 0.24f else abs((56f + 68f * (0.5f + 0.5f * sin(t * 1.8f))) - 92f) < 16f

    Box(
        modifier = Modifier
            .fillMaxSize()
            .pointerInput(aligned) {
                detectTapGestures {
                    val now = System.currentTimeMillis()
                    if (now - lastTap > 320) {
                        lastTap = now
                        if (aligned) onHit(190) else onMiss()
                    }
                }
            }
    ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val cx = size.width / 2f
            val cy = size.height / 2f
            if (isDichoptic) {
                val r = minOf(size.width, size.height) * 0.32f
                val ox = sin(t * 1.4f) * r
                val oy = sin(t * 2.8f) * 26.dp.toPx()
                drawCircle(color = if (aligned) TSColors.Emerald else Color.White.copy(alpha = 0.25f), radius = 38.dp.toPx(), style = Stroke(width = 2.5.dp.toPx()))
                drawCircle(color = TSColors.Rose, radius = 20.dp.toPx(), center = Offset(cx + ox, cy + oy))
                drawCircle(color = TSColors.Cyan, radius = 20.dp.toPx(), center = Offset(cx - ox, cy - oy))
            } else {
                val ringR = (46f + 62f * (0.5f + 0.5f * sin(t * 1.8f))).dp.toPx()
                drawCircle(color = if (aligned) TSColors.Emerald else Color.White.copy(alpha = 0.25f), radius = 78.dp.toPx(), style = Stroke(width = 2.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(14f, 10f))))
                if (stereo) {
                    drawCircle(color = TSColors.Rose.copy(alpha = 0.85f), radius = ringR, center = Offset(cx - 5.dp.toPx(), cy), style = Stroke(width = 5.dp.toPx()))
                    drawCircle(color = TSColors.Cyan.copy(alpha = 0.85f), radius = ringR, center = Offset(cx + 5.dp.toPx(), cy), style = Stroke(width = 5.dp.toPx()))
                } else {
                    drawCircle(color = TSColors.Cyan, radius = ringR, style = Stroke(width = 5.dp.toPx()))
                }
            }
        }
        Text(
            if (isDichoptic) "Tap when Crimson & Cyan merge at center" else "Tap when the breathing ring aligns with the halo",
            color = if (aligned) TSColors.Emerald else TSColors.TextSecondary,
            fontSize = 11.sp,
            modifier = Modifier.align(Alignment.BottomCenter).padding(bottom = 14.dp)
        )
    }
}

private data class StarDrop(val id: Long, val lane: Int, val isStar: Boolean, val yFrac: Float, val speedPerSec: Float, val spawnedAt: Long)

@Composable
private fun FallingStarsArena(speed: Float, onHit: (Int) -> Unit, onMiss: () -> Unit) {
    var drops by remember { mutableStateOf(listOf(StarDrop(1L, 1, true, 0.05f, 0.28f * speed, System.currentTimeMillis()))) }

    LaunchedEffect(speed) {
        var acc = 0f
        var nextId = 2L
        while (true) {
            delay(16)
            val dt = 0.016f
            drops = drops.mapNotNull { d ->
                val ny = d.yFrac + d.speedPerSec * dt
                if (ny <= 1.05f) d.copy(yFrac = ny) else null
            }
            acc += dt
            if (acc >= maxOf(0.52f, 0.88f / speed)) {
                acc = 0f
                drops = drops + StarDrop(
                    id = nextId++,
                    lane = Random.nextInt(0, 4),
                    isStar = Random.nextFloat() > 0.28f,
                    yFrac = -0.04f,
                    speedPerSec = (0.24f + Random.nextFloat() * 0.1f) * speed,
                    spawnedAt = System.currentTimeMillis()
                )
            }
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .pointerInput(drops) {
                detectTapGestures { tap ->
                    val hit = drops.firstOrNull { d ->
                        val x = size.width * (0.125f + d.lane * 0.25f)
                        val y = size.height * d.yFrac
                        hypot(tap.x - x, tap.y - y) <= 110f
                    }
                    if (hit != null) {
                        drops = drops.filterNot { it.id == hit.id }
                        if (hit.isStar) onHit((System.currentTimeMillis() - hit.spawnedAt).toInt()) else onMiss()
                    }
                }
            }
    ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            for (i in 1..3) {
                val x = size.width * (i * 0.25f)
                drawLine(Color.White.copy(alpha = 0.06f), Offset(x, 0f), Offset(x, size.height), strokeWidth = 1.dp.toPx())
            }
            for (d in drops) {
                val cx = size.width * (0.125f + d.lane * 0.25f)
                val cy = size.height * d.yFrac
                if (d.isStar) {
                    drawCircle(TSColors.Emerald.copy(alpha = 0.25f), 26.dp.toPx(), Offset(cx, cy))
                    val star = Path()
                    val outer = 18.dp.toPx()
                    val inner = outer * 0.45f
                    for (k in 0 until 10) {
                        val a = k * PI / 5.0 - PI / 2.0
                        val r = if (k % 2 == 0) outer else inner
                        val px = cx + (cos(a) * r).toFloat()
                        val py = cy + (sin(a) * r).toFloat()
                        if (k == 0) star.moveTo(px, py) else star.lineTo(px, py)
                    }
                    star.close()
                    drawPath(star, color = TSColors.Emerald)
                } else {
                    drawCircle(Color.White.copy(alpha = 0.16f), 16.dp.toPx(), Offset(cx, cy))
                }
            }
        }
    }
}

@Composable
private fun ContrastPulseArena(onHit: (Int) -> Unit, onMiss: () -> Unit) {
    var target by remember { mutableIntStateOf(Random.nextInt(0, 6)) }
    var spawnedAt by remember { mutableLongStateOf(System.currentTimeMillis()) }

    Column(modifier = Modifier.fillMaxSize().padding(20.dp), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
        Text("Tap the sharpest luminous emerald orb", color = TSColors.TextSecondary, fontSize = 12.sp)
        Spacer(Modifier.height(22.dp))
        for (row in 0..1) {
            Row(horizontalArrangement = Arrangement.spacedBy(24.dp), modifier = Modifier.padding(vertical = 12.dp)) {
                for (col in 0..2) {
                    val idx = row * 3 + col
                    val isTarget = idx == target
                    Box(
                        modifier = Modifier
                            .size(58.dp)
                            .clip(CircleShape)
                            .background(if (isTarget) TSColors.Emerald else Color.White.copy(alpha = 0.12f))
                            .clickable {
                                if (isTarget) {
                                    onHit((System.currentTimeMillis() - spawnedAt).toInt())
                                    var next = Random.nextInt(0, 6)
                                    while (next == target) next = Random.nextInt(0, 6)
                                    target = next
                                    spawnedAt = System.currentTimeMillis()
                                } else onMiss()
                            }
                    )
                }
            }
        }
    }
}

@Composable
private fun TileScanArena(onHit: (Int) -> Unit, onMiss: () -> Unit) {
    var oddIdx by remember { mutableIntStateOf(Random.nextInt(0, 16)) }
    var baseRot by remember { mutableFloatStateOf(0f) }
    var oddRot by remember { mutableFloatStateOf(90f) }
    var spawnedAt by remember { mutableLongStateOf(System.currentTimeMillis()) }

    Column(modifier = Modifier.fillMaxSize().padding(18.dp), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
        Text("Tap the 1 tile rotated differently", color = TSColors.TextSecondary, fontSize = 12.sp)
        Spacer(Modifier.height(14.dp))
        for (r in 0..3) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(vertical = 4.dp)) {
                for (c in 0..3) {
                    val idx = r * 4 + c
                    val isOdd = idx == oddIdx
                    Box(
                        modifier = Modifier
                            .size(60.dp)
                            .clip(RoundedCornerShape(14.dp))
                            .background(Color.White.copy(alpha = 0.08f))
                            .clickable {
                                if (isOdd) {
                                    onHit((System.currentTimeMillis() - spawnedAt).toInt())
                                    val angles = listOf(0f, 90f, 180f, 270f)
                                    baseRot = angles.random()
                                    oddRot = angles.filter { it != baseRot }.random()
                                    oddIdx = Random.nextInt(0, 16)
                                    spawnedAt = System.currentTimeMillis()
                                } else onMiss()
                            },
                        contentAlignment = Alignment.Center
                    ) {
                        Text("▲", color = TSColors.Amber, fontSize = 24.sp, modifier = Modifier.rotate(if (isOdd) oddRot else baseRot))
                    }
                }
            }
        }
    }
}

@Composable
private fun FlashMemoryArena(speed: Float, onHit: (Int) -> Unit, onMiss: () -> Unit) {
    var targets by remember { mutableStateOf(setOf(0, 4, 8)) }
    var selected by remember { mutableStateOf(emptySet<Int>()) }
    var flashing by remember { mutableStateOf(true) }
    var roundTrigger by remember { mutableIntStateOf(0) }
    var startedAt by remember { mutableLongStateOf(System.currentTimeMillis()) }

    LaunchedEffect(roundTrigger) {
        selected = emptySet()
        targets = (0..8).shuffled().take(3).toSet()
        flashing = true
        delay((1150 / speed).toLong())
        flashing = false
        startedAt = System.currentTimeMillis()
    }

    Column(modifier = Modifier.fillMaxSize().padding(20.dp), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
        Text(if (flashing) "Memorize the glowing tiles..." else "Tap the 3 illuminated tiles!", color = if (flashing) TSColors.Emerald else Color.White, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(16.dp))
        for (r in 0..2) {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.padding(vertical = 5.dp)) {
                for (c in 0..2) {
                    val idx = r * 3 + c
                    val lit = (flashing && targets.contains(idx)) || selected.contains(idx)
                    Box(
                        modifier = Modifier
                            .size(74.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .background(if (lit) TSColors.Emerald.copy(alpha = 0.4f) else Color.White.copy(alpha = 0.08f))
                            .clickable {
                                if (flashing || selected.contains(idx)) return@clickable
                                if (targets.contains(idx)) {
                                    val next = selected + idx
                                    selected = next
                                    if (next == targets) {
                                        onHit((System.currentTimeMillis() - startedAt).toInt())
                                        roundTrigger += 1
                                    }
                                } else onMiss()
                            }
                    )
                }
            }
        }
    }
}

private data class MotBall(val id: Int, val x: Float, val y: Float, val vx: Float, val vy: Float, val isTarget: Boolean)

@Composable
private fun MotArena(speed: Float, onHit: (Int) -> Unit, onMiss: () -> Unit) {
    var stage by remember { mutableStateOf("memorize") }
    var balls by remember {
        mutableStateOf(
            (0 until 6).map { i ->
                val a = Random.nextDouble(0.0, 2.0 * PI)
                MotBall(i, 0.2f + Random.nextFloat() * 0.6f, 0.2f + Random.nextFloat() * 0.6f, (cos(a) * 0.28).toFloat(), (sin(a) * 0.28).toFloat(), i < 3)
            }
        )
    }
    var picked by remember { mutableStateOf(emptySet<Int>()) }
    var roundKey by remember { mutableIntStateOf(0) }
    var recallAt by remember { mutableLongStateOf(System.currentTimeMillis()) }

    LaunchedEffect(roundKey) {
        picked = emptySet()
        stage = "memorize"
        delay(1700)
        stage = "moving"
        val moveEnd = System.currentTimeMillis() + 3400
        while (System.currentTimeMillis() < moveEnd) {
            delay(16)
            balls = balls.map { b ->
                var nx = b.x + b.vx * 0.016f * speed
                var ny = b.y + b.vy * 0.016f * speed
                var vx = b.vx
                var vy = b.vy
                if (nx < 0.12f || nx > 0.88f) vx = -vx
                if (ny < 0.12f || ny > 0.88f) vy = -vy
                b.copy(x = nx.coerceIn(0.12f, 0.88f), y = ny.coerceIn(0.12f, 0.88f), vx = vx, vy = vy)
            }
        }
        stage = "recall"
        recallAt = System.currentTimeMillis()
    }

    Column(modifier = Modifier.fillMaxSize()) {
        Text(
            when (stage) {
                "memorize" -> "Memorize the 3 emerald spheres"
                "moving" -> "Keep tracking all 3 as they glide..."
                else -> "Tap the 3 original spheres!"
            },
            color = if (stage == "recall") TSColors.Emerald else Color.White,
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold,
            modifier = Modifier.align(Alignment.CenterHorizontally).padding(top = 10.dp)
        )
        BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
            balls.forEach { b ->
                val highlight = (stage == "memorize" && b.isTarget) || picked.contains(b.id)
                Box(
                    modifier = Modifier
                        .offset(x = maxWidth * b.x - 20.dp, y = maxHeight * b.y - 20.dp)
                        .size(40.dp)
                        .clip(CircleShape)
                        .background(if (highlight) TSColors.Emerald else TSColors.Indigo.copy(alpha = 0.65f))
                        .clickable {
                            if (stage != "recall" || picked.contains(b.id)) return@clickable
                            if (b.isTarget) {
                                val next = picked + b.id
                                picked = next
                                if (next.size == 3) {
                                    onHit((System.currentTimeMillis() - recallAt).toInt())
                                    roundKey += 1
                                }
                            } else onMiss()
                        }
                )
            }
        }
    }
}

@Composable
private fun MirrorMatchArena(onHit: (Int) -> Unit, onMiss: () -> Unit) {
    fun genPattern(): List<Boolean> {
        val arr = MutableList(9) { false }
        (0..8).shuffled().take(4).forEach { arr[it] = true }
        arr[0] = true; arr[2] = false
        return arr
    }
    fun mirror(p: List<Boolean>): List<Boolean> = List(9) { idx ->
        val r = idx / 3; val c = idx % 3
        p[r * 3 + (2 - c)]
    }

    var pattern by remember { mutableStateOf(genPattern()) }
    var topCorrect by remember { mutableStateOf(true) }
    var spawnedAt by remember { mutableLongStateOf(System.currentTimeMillis()) }
    val mirrored = remember(pattern) { mirror(pattern) }
    val decoy = remember(pattern) { mirrored.toMutableList().apply { this[4] = !this[4] } }

    fun pick(isTop: Boolean) {
        if (isTop == topCorrect) onHit((System.currentTimeMillis() - spawnedAt).toInt()) else onMiss()
        pattern = genPattern()
        topCorrect = Random.nextBoolean()
        spawnedAt = System.currentTimeMillis()
    }

    Column(modifier = Modifier.fillMaxSize().padding(18.dp), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
        Text("Pick the exact horizontal mirror reflection", color = TSColors.TextSecondary, fontSize = 12.sp)
        Spacer(Modifier.height(16.dp))
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(18.dp)) {
            MiniPatternGrid(pattern, TSColors.Emerald)
            Text("⇄", color = TSColors.TextSecondary, fontSize = 24.sp)
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Box(modifier = Modifier.clickable { pick(true) }) { MiniPatternGrid(if (topCorrect) mirrored else decoy, TSColors.Cyan) }
                Box(modifier = Modifier.clickable { pick(false) }) { MiniPatternGrid(if (topCorrect) decoy else mirrored, TSColors.Cyan) }
            }
        }
    }
}

@Composable
private fun MiniPatternGrid(cells: List<Boolean>, tint: Color) {
    Column(
        modifier = Modifier
            .background(Color.White.copy(alpha = 0.06f), RoundedCornerShape(14.dp))
            .padding(8.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp)
    ) {
        for (r in 0..2) {
            Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                for (c in 0..2) {
                    val lit = cells[r * 3 + c]
                    Box(modifier = Modifier.size(24.dp).clip(RoundedCornerShape(6.dp)).background(if (lit) tint else Color.White.copy(alpha = 0.08f)))
                }
            }
        }
    }
}

@Composable
private fun StroopArena(onHit: (Int) -> Unit, onMiss: () -> Unit) {
    val palette = listOf("EMERALD" to TSColors.Emerald, "CYAN" to TSColors.Cyan, "AMBER" to TSColors.Amber, "ROSE" to TSColors.Rose)
    var wordIdx by remember { mutableIntStateOf(0) }
    var inkIdx by remember { mutableIntStateOf(1) }
    var spawnedAt by remember { mutableLongStateOf(System.currentTimeMillis()) }

    fun next() {
        wordIdx = Random.nextInt(0, 4)
        var i = Random.nextInt(0, 4)
        while (i == wordIdx) i = Random.nextInt(0, 4)
        inkIdx = i
        spawnedAt = System.currentTimeMillis()
    }

    Column(modifier = Modifier.fillMaxSize().padding(20.dp), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
        Text("Tap the INK COLOR — ignore the word!", color = TSColors.TextSecondary, fontSize = 12.sp)
        Spacer(Modifier.height(18.dp))
        Text(palette[wordIdx].first, color = palette[inkIdx].second, fontSize = 42.sp, fontWeight = FontWeight.Black)
        Spacer(Modifier.height(22.dp))
        for (r in 0..1) {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth().padding(vertical = 5.dp)) {
                for (c in 0..1) {
                    val idx = r * 2 + c
                    Button(
                        onClick = {
                            if (idx == inkIdx) onHit((System.currentTimeMillis() - spawnedAt).toInt()) else onMiss()
                            next()
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = palette[idx].second.copy(alpha = 0.25f), contentColor = Color.White),
                        border = BorderStroke(1.dp, palette[idx].second),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.weight(1f).height(52.dp)
                    ) {
                        Text(palette[idx].first, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

@Composable
private fun SequenceMatrixArena(onHit: (Int) -> Unit, onMiss: () -> Unit) {
    var nums by remember { mutableStateOf((1..9).shuffled()) }
    var expected by remember { mutableIntStateOf(1) }
    var spawnedAt by remember { mutableLongStateOf(System.currentTimeMillis()) }

    Column(modifier = Modifier.fillMaxSize().padding(22.dp), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
        Text("Tap in ascending order · Next: $expected", color = TSColors.Emerald, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(16.dp))
        for (r in 0..2) {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.padding(vertical = 5.dp)) {
                for (c in 0..2) {
                    val n = nums[r * 3 + c]
                    val done = n < expected
                    Box(
                        modifier = Modifier
                            .size(76.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .background(if (done) TSColors.Emerald.copy(alpha = 0.2f) else Color.White.copy(alpha = 0.08f))
                            .clickable {
                                if (n == expected) {
                                    onHit((System.currentTimeMillis() - spawnedAt).toInt())
                                    spawnedAt = System.currentTimeMillis()
                                    if (expected == 9) { expected = 1; nums = (1..9).shuffled() } else expected += 1
                                } else if (!done) onMiss()
                            },
                        contentAlignment = Alignment.Center
                    ) {
                        Text("$n", color = if (done) TSColors.Emerald.copy(alpha = 0.5f) else Color.White, fontSize = 24.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

@Composable
private fun IshiharaPlateArena(onHit: (Int) -> Unit, onMiss: () -> Unit) {
    data class DotSpec(val cx: Float, val cy: Float, val r: Float, val col: Color)
    data class PlateData(val digit: String, val axis: String, val opts: List<String>, val dots: List<DotSpec>)

    val masks = remember {
        mapOf(
            "2" to listOf(".###.", "#...#", "....#", "..##.", ".#...", "#....", "#####"),
            "3" to listOf(".###.", "#...#", "....#", "..##.", "....#", "#...#", ".###."),
            "5" to listOf("#####", "#....", "####.", "....#", "....#", "#...#", ".###."),
            "6" to listOf(".###.", "#....", "####.", "#...#", "#...#", "#...#", ".###."),
            "7" to listOf("#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."),
            "8" to listOf(".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."),
            "9" to listOf(".###.", "#...#", "#...#", ".####", "....#", "...#.", ".##..")
        )
    }
    val palettes = remember {
        listOf(
            Triple(
                "Red-Green (Protan Axis)",
                listOf(Color(0xFF6F8B4B), Color(0xFF819B57), Color(0xFF5F7841), Color(0xFF94AB64)),
                listOf(Color(0xFFE26B52), Color(0xFFD75742), Color(0xFFEC8264), Color(0xFFCF4E41))
            ),
            Triple(
                "Green-Red (Deutan Axis)",
                listOf(Color(0xFFC78A40), Color(0xFFD49B4E), Color(0xFFB57836), Color(0xFFDFA959)),
                listOf(Color(0xFF47A66F), Color(0xFF58B87E), Color(0xFF3A925E), Color(0xFF68C48D))
            ),
            Triple(
                "Blue-Yellow (Tritan Axis)",
                listOf(Color(0xFF6065C8), Color(0xFF7378D8), Color(0xFF5257B6), Color(0xFF8387E0)),
                listOf(Color(0xFF6AC8A2), Color(0xFF86D88F), Color(0xFF54B794), Color(0xFFA1DE7F))
            )
        )
    }

    fun makePlate(roundNum: Int): PlateData {
        val digits = masks.keys.toList()
        val digit = digits.random()
        val mask = masks[digit]!!
        val (axis, bgList, fgList) = palettes[(roundNum - 1) % palettes.size]
        val dots = mutableListOf<DotSpec>()
        var gx = -90f
        while (gx <= 90f) {
            var gy = -90f
            while (gy <= 90f) {
                val jx = gx + (Random.nextFloat() - 0.5f) * 7.5f
                val jy = gy + (Random.nextFloat() - 0.5f) * 7.5f
                if (hypot(jx, jy) <= 90f) {
                    val col = (((jx + 44f) / 88f) * 5f).toInt()
                    val row = (((jy + 60f) / 120f) * 7f).toInt()
                    val isFg = row in 0..6 && col in 0..4 && mask[row][col] == '#'
                    val c = if (isFg) fgList.random() else bgList.random()
                    dots.add(DotSpec(110f + jx, 110f + jy, 3.6f + Random.nextFloat() * 2.5f, c))
                }
                gy += 12f
            }
            gx += 12f
        }
        val opts = mutableSetOf(digit)
        while (opts.size < 4) opts.add(digits.random())
        return PlateData(digit, axis, opts.shuffled(), dots)
    }

    var round by remember { mutableIntStateOf(1) }
    var plate by remember { mutableStateOf(makePlate(1)) }
    var spawnedAt by remember { mutableLongStateOf(System.currentTimeMillis()) }

    Column(modifier = Modifier.fillMaxSize().padding(18.dp), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
        Text("${plate.axis} · Spot the hidden numeral", color = TSColors.TextSecondary, fontSize = 12.sp)
        Spacer(Modifier.height(14.dp))
        Canvas(modifier = Modifier.size(220.dp)) {
            val scale = size.minDimension / 220f
            for (d in plate.dots) {
                drawCircle(color = d.col, radius = d.r * scale, center = Offset(d.cx * scale, d.cy * scale))
            }
        }
        Spacer(Modifier.height(16.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            plate.opts.forEach { opt ->
                Button(
                    onClick = {
                        if (opt == plate.digit) onHit((System.currentTimeMillis() - spawnedAt).toInt()) else onMiss()
                        round += 1
                        plate = makePlate(round)
                        spawnedAt = System.currentTimeMillis()
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = Color.White.copy(alpha = 0.1f), contentColor = Color.White),
                    shape = RoundedCornerShape(14.dp)
                ) {
                    Text(opt, fontWeight = FontWeight.Bold, fontSize = 18.sp)
                }
            }
        }
    }
}

@Composable
private fun SubtleHueArena(onHit: (Int) -> Unit, onMiss: () -> Unit) {
    data class HueAxis(val name: String, val baseHue: Float, val sat: Float, val value: Float)
    val axes = remember {
        listOf(
            HueAxis("Red-Green Contrast", 18f, 0.64f, 0.72f),
            HueAxis("Olive-Amber Contrast", 78f, 0.52f, 0.70f),
            HueAxis("Teal-Cyan Contrast", 174f, 0.58f, 0.68f),
            HueAxis("Blue-Violet Contrast", 235f, 0.62f, 0.78f)
        )
    }
    var round by remember { mutableIntStateOf(1) }
    var oddIdx by remember { mutableIntStateOf(Random.nextInt(0, 16)) }
    var dir by remember { mutableFloatStateOf(1f) }
    var spawnedAt by remember { mutableLongStateOf(System.currentTimeMillis()) }

    val axis = axes[(round - 1) % axes.size]
    val delta = maxOf(10f, 30f - round * 2f)
    val oddHue = (axis.baseHue + delta * dir + 360f) % 360f
    val oddVal = (axis.value + if (dir > 0) 0.06f else -0.06f).coerceIn(0.50f, 0.88f)

    Column(modifier = Modifier.fillMaxSize().padding(18.dp), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
        Text("${axis.name} · Tap the subtly shifted tile", color = TSColors.TextSecondary, fontSize = 12.sp)
        Spacer(Modifier.height(14.dp))
        for (r in 0..3) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(vertical = 4.dp)) {
                for (c in 0..3) {
                    val idx = r * 4 + c
                    val isOdd = idx == oddIdx
                    Box(
                        modifier = Modifier
                            .size(60.dp)
                            .clip(RoundedCornerShape(14.dp))
                            .background(Color.hsv(if (isOdd) oddHue else axis.baseHue, axis.sat, if (isOdd) oddVal else axis.value))
                            .clickable {
                                if (isOdd) {
                                    onHit((System.currentTimeMillis() - spawnedAt).toInt())
                                    round += 1
                                    oddIdx = Random.nextInt(0, 16)
                                    dir = if (Random.nextBoolean()) 1f else -1f
                                    spawnedAt = System.currentTimeMillis()
                                } else onMiss()
                            }
                    )
                }
            }
        }
    }
}

@Composable
private fun GradientSortArena(onHit: (Int) -> Unit, onMiss: () -> Unit) {
    data class Span(val name: String, val h1: Float, val s1: Float, val v1: Float, val h2: Float, val s2: Float, val v2: Float)
    val spans = remember {
        listOf(
            Span("Protan Span (Coral → Olive)", 8f, 0.70f, 0.80f, 96f, 0.52f, 0.68f),
            Span("Deutan Span (Amber → Emerald)", 38f, 0.76f, 0.82f, 152f, 0.58f, 0.70f),
            Span("Tritan Span (Violet → Cyan)", 262f, 0.64f, 0.82f, 186f, 0.68f, 0.76f)
        )
    }
    var round by remember { mutableIntStateOf(1) }
    var order by remember { mutableStateOf(listOf(0, 3, 1, 5, 2, 4, 6)) }
    var selected by remember { mutableStateOf<Int?>(null) }
    var spawnedAt by remember { mutableLongStateOf(System.currentTimeMillis()) }
    val span = spans[(round - 1) % spans.size]

    Column(modifier = Modifier.fillMaxSize().padding(14.dp), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
        Text(span.name, color = TSColors.Amber, fontWeight = FontWeight.Bold, fontSize = 13.sp)
        Text("Tap any two unlocked swatches to build a smooth gradient", color = TSColors.TextSecondary, fontSize = 11.sp, textAlign = TextAlign.Center)
        Spacer(Modifier.height(18.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
            order.forEachIndexed { slot, colorIdx ->
                val locked = slot == 0 || slot == 6
                val t = colorIdx / 6f
                val h = (span.h1 + (span.h2 - span.h1) * t + 360f) % 360f
                val s = span.s1 + (span.s2 - span.s1) * t
                val v = span.v1 + (span.v2 - span.v1) * t
                val isSel = selected == slot
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .height(118.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(Color.hsv(h, s, v))
                        .clickable {
                            if (locked) return@clickable
                            val prev = selected
                            if (prev == null) {
                                selected = slot
                            } else if (prev == slot) {
                                selected = null
                            } else {
                                val next = order.toMutableList()
                                val tmp = next[prev]; next[prev] = next[slot]; next[slot] = tmp
                                order = next
                                selected = null
                                if (next == listOf(0, 1, 2, 3, 4, 5, 6)) {
                                    onHit((System.currentTimeMillis() - spawnedAt).toInt())
                                    round += 1
                                    var mid = listOf(1, 2, 3, 4, 5).shuffled()
                                    while (mid == listOf(1, 2, 3, 4, 5)) mid = mid.shuffled()
                                    order = listOf(0) + mid + listOf(6)
                                    spawnedAt = System.currentTimeMillis()
                                }
                            }
                        },
                    contentAlignment = Alignment.BottomCenter
                ) {
                    if (locked) Icon(Icons.Default.Lock, contentDescription = null, tint = Color.White.copy(alpha = 0.85f), modifier = Modifier.padding(bottom = 8.dp).size(14.dp))
                    if (isSel) Text("●", color = Color.White, modifier = Modifier.align(Alignment.TopCenter).padding(top = 6.dp))
                }
            }
        }
    }
}

@Composable
private fun CamoHuntArena(onHit: (Int) -> Unit, onMiss: () -> Unit) {
    data class CamoToken(val shapeKind: String, val shapeLabel: String, val colorLabel: String, val fill: Color)

    val all12 = remember {
        val colors = listOf(
            "Coral" to Color(0xFFE06D58),
            "Olive" to Color(0xFF7C9A4E),
            "Teal" to Color(0xFF3CAEA3),
            "Indigo" to Color(0xFF6C72CB)
        )
        val shapes = listOf("circle" to "Circle", "diamond" to "Diamond", "triangle" to "Triangle")
        colors.flatMap { (cLabel, fill) -> shapes.map { (sKind, sLabel) -> CamoToken(sKind, sLabel, cLabel, fill) } }
    }

    var tokens by remember { mutableStateOf(all12.shuffled()) }
    var targetIdx by remember { mutableIntStateOf(Random.nextInt(0, 12)) }
    var spawnedAt by remember { mutableLongStateOf(System.currentTimeMillis()) }
    val target = tokens[targetIdx]

    Column(modifier = Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
        Surface(
            shape = RoundedCornerShape(50),
            color = TSColors.Indigo.copy(alpha = 0.24f),
            border = BorderStroke(1.dp, TSColors.Indigo.copy(alpha = 0.55f))
        ) {
            Text(
                "Find the ${target.colorLabel} ${target.shapeLabel}",
                color = Color.White,
                fontWeight = FontWeight.Bold,
                fontSize = 14.sp,
                modifier = Modifier.padding(horizontal = 18.dp, vertical = 8.dp)
            )
        }
        Spacer(Modifier.height(16.dp))
        // Exact 4x3 (12-token) vector mosaic matching Web & iOS
        for (r in 0..2) {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.padding(vertical = 5.dp)) {
                for (c in 0..3) {
                    val idx = r * 4 + c
                    val tok = tokens[idx]
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = Color.White.copy(alpha = 0.055f),
                        border = BorderStroke(1.dp, Color.White.copy(alpha = 0.1f)),
                        modifier = Modifier
                            .size(66.dp)
                            .clickable {
                                if (idx == targetIdx) {
                                    onHit((System.currentTimeMillis() - spawnedAt).toInt())
                                    tokens = all12.shuffled()
                                    targetIdx = Random.nextInt(0, 12)
                                    spawnedAt = System.currentTimeMillis()
                                } else onMiss()
                            }
                    ) {
                        Box(contentAlignment = Alignment.Center, modifier = Modifier.fillMaxSize()) {
                            Canvas(modifier = Modifier.size(34.dp)) {
                                val w = size.width
                                val h = size.height
                                when (tok.shapeKind) {
                                    "diamond" -> {
                                        val p = Path().apply {
                                            moveTo(w / 2f, 0f); lineTo(w, h / 2f); lineTo(w / 2f, h); lineTo(0f, h / 2f); close()
                                        }
                                        drawPath(p, color = tok.fill)
                                    }
                                    "triangle" -> {
                                        val p = Path().apply {
                                            moveTo(w / 2f, 0f); lineTo(w, h); lineTo(0f, h); close()
                                        }
                                        drawPath(p, color = tok.fill)
                                    }
                                    else -> drawCircle(color = tok.fill, radius = w / 2f)
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

// ============================================================================
// 24-SECOND VOICE-GUIDED ROLL & BLINK OVERLAY (Every 3 Completed Drills)
// ============================================================================

@Composable
fun RollAndBlinkOverlay(
    appState: AppState,
    gamesCompleted: Int,
    onDismiss: () -> Unit
) {
    var stage by remember { mutableStateOf("prompt") }
    var elapsed by remember { mutableFloatStateOf(0f) }
    var lastCue by remember { mutableStateOf("") }

    LaunchedEffect(stage) {
        if (stage != "guiding") return@LaunchedEffect
        appState.audio.startAmbient(GameCategory.ERGONOMICS)
        val start = System.currentTimeMillis()
        while (stage == "guiding") {
            val sec = (System.currentTimeMillis() - start) / 1000f
            if (sec >= 24f) {
                elapsed = 24f
                stage = "done"
                appState.audio.stopAmbient()
                appState.audio.speakCalm("Wonderful. Your eyes are refreshed.")
                break
            }
            elapsed = sec
            val (key, line) = when {
                sec < 6f -> "cw" to "Keep your head still, and slowly roll your eyes clockwise."
                sec < 12f -> "ccw" to "Now gently roll your eyes counter-clockwise."
                else -> {
                    val local = sec - 12f
                    val num = minOf(5, (local / 2.4f).toInt() + 1)
                    val closed = ((local % 2.4f) / 2.4f) < 0.5f
                    "b-$num-$closed" to (if (closed) "Close your eyes gently." else "Open your eyes softly.")
                }
            }
            if (key != lastCue) {
                lastCue = key
                appState.audio.playSoftChime()
                appState.audio.speakCalm(line)
            }
            delay(40)
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color.Black.copy(alpha = 0.85f))
            .padding(20.dp),
        contentAlignment = Alignment.Center
    ) {
        Surface(
            shape = RoundedCornerShape(26.dp),
            color = TSColors.CardBg,
            border = BorderStroke(1.dp, TSColors.Teal.copy(alpha = 0.5f)),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(22.dp), verticalArrangement = Arrangement.spacedBy(14.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Column {
                        Text("EYE YOGA BREAK · $gamesCompleted DRILLS", color = TSColors.Emerald, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                        Text(if (stage == "done") "Eyes Refreshed!" else "Pause, Roll & Blink :)", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 20.sp)
                    }
                    IconButton(onClick = { appState.audio.stopVoice(); appState.audio.stopAmbient(); onDismiss() }) {
                        Icon(Icons.Default.Close, contentDescription = "Close", tint = TSColors.TextSecondary)
                    }
                }

                when (stage) {
                    "prompt" -> {
                        Text("Take a soothing 24-second voice-guided break: roll clockwise (6s), counter-clockwise (6s), and take 5 full slow blinks.", color = TSColors.TextSecondary, fontSize = 13.sp)
                        Button(
                            onClick = { elapsed = 0f; lastCue = ""; stage = "guiding" },
                            colors = ButtonDefaults.buttonColors(containerColor = TSColors.Emerald, contentColor = Color.Black),
                            shape = RoundedCornerShape(50),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("Start Guided Roll & Blink →", fontWeight = FontWeight.Bold)
                        }
                        OutlinedButton(onClick = onDismiss, shape = RoundedCornerShape(50)) {
                            Text("Skip for Now", color = TSColors.TextSecondary)
                        }
                    }

                    "guiding" -> {
                        val phaseIdx = if (elapsed < 6f) 0 else if (elapsed < 12f) 1 else 2
                        val angle = if (phaseIdx == 0) (-PI / 2 + (elapsed / 6f) * 2 * PI) else (-PI / 2 - ((elapsed - 6f) / 6f) * 2 * PI)
                        val isClosed = phaseIdx == 2 && (((elapsed - 12f) % 2.4f) / 2.4f) < 0.5f
                        VectorEyeCanvas(
                            openness = if (isClosed) 0.08f else 1f,
                            pupilOffsetXFraction = if (phaseIdx < 2) (cos(angle) * 0.22).toFloat() else 0f,
                            pupilOffsetYFraction = if (phaseIdx < 2) (sin(angle) * 0.16).toFloat() else 0f,
                            width = 96.dp,
                            height = 56.dp
                        )
                        Text(
                            when (phaseIdx) {
                                0 -> "Step 1/3 · Roll Clockwise"
                                1 -> "Step 2/3 · Roll Counter-Clockwise"
                                else -> if (isClosed) "Step 3/3 · Close Eyes Gently" else "Step 3/3 · Open Eyes Softly"
                            },
                            color = TSColors.Emerald,
                            fontWeight = FontWeight.Bold
                        )
                        LinearProgressIndicator(progress = { (elapsed / 24f).coerceIn(0f, 1f) }, color = TSColors.Emerald, modifier = Modifier.fillMaxWidth())
                    }

                    else -> {
                        Text("Nice work! Your eyes just had a calming roll-and-blink reset.", color = TSColors.TextSecondary, textAlign = TextAlign.Center)
                        Button(
                            onClick = onDismiss,
                            colors = ButtonDefaults.buttonColors(containerColor = TSColors.Emerald, contentColor = Color.Black),
                            shape = RoundedCornerShape(50),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("Back to Training →", fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }
    }
}
