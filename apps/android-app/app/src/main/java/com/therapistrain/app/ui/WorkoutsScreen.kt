package com.therapistrain.app.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.therapistrain.app.data.AppState
import com.therapistrain.app.data.GameCatalog
import com.therapistrain.app.data.GameCategory
import com.therapistrain.app.data.GameSpec
import com.therapistrain.app.data.SpeedPreset
import com.therapistrain.app.data.TSColors
import com.therapistrain.app.data.WorkoutTab

@Composable
fun WorkoutsScreen(
    appState: AppState,
    onLaunchDrill: (GameSpec) -> Unit,
    onLaunchDailyRoutine: () -> Unit,
    onOpenSettings: () -> Unit
) {
    var selectedTab by remember { mutableStateOf(WorkoutTab.REGULAR) }
    var showProfileMenu by remember { mutableStateOf(false) }

    val filteredGames = remember(selectedTab, appState.isSignedIn, appState.favoriteGameIds) {
        when (selectedTab) {
            WorkoutTab.REGULAR -> GameCatalog.all.filter { !it.isProOnly && it.category == GameCategory.VISUAL_GAME }
            WorkoutTab.PRO -> GameCatalog.all.filter { it.isProOnly }
            WorkoutTab.COLOR -> GameCatalog.all.filter { it.category == GameCategory.COLOR_VISION }
            WorkoutTab.RECOVERY -> GameCatalog.all.filter { it.category == GameCategory.ERGONOMICS }
            WorkoutTab.FAVORITES -> if (!appState.isSignedIn) emptyList() else appState.favoriteGameIds.mapNotNull { GameCatalog.byId(it) }
        }
    }

    fun tabCount(tab: WorkoutTab): Int = when (tab) {
        WorkoutTab.REGULAR -> GameCatalog.all.count { !it.isProOnly && it.category == GameCategory.VISUAL_GAME }
        WorkoutTab.PRO -> GameCatalog.all.count { it.isProOnly }
        WorkoutTab.COLOR -> GameCatalog.all.count { it.category == GameCategory.COLOR_VISION }
        WorkoutTab.RECOVERY -> GameCatalog.all.count { it.category == GameCategory.ERGONOMICS }
        WorkoutTab.FAVORITES -> if (appState.isSignedIn) appState.favoriteGameIds.size else 0
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(TSColors.BgTop, TSColors.BgBottom))),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Header: Single Animated Logo + Account Dropdown / Sign In
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                TherapiStrainLogo(animateEye = true, showSubtitle = true)

                if (appState.isSignedIn) {
                    Box {
                        Surface(
                            shape = RoundedCornerShape(20.dp),
                            color = TSColors.CardBg,
                            border = BorderStroke(1.dp, if (appState.isPro) TSColors.Amber.copy(0.6f) else TSColors.Teal.copy(0.5f)),
                            modifier = Modifier.clickable { showProfileMenu = true }
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(24.dp)
                                        .clip(CircleShape)
                                        .background(Brush.linearGradient(listOf(TSColors.Emerald, TSColors.Cyan))),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Text(
                                        text = appState.displayName.take(1).uppercase(),
                                        color = Color.Black,
                                        fontWeight = FontWeight.Black,
                                        fontSize = 11.sp
                                    )
                                }
                                Spacer(Modifier.width(6.dp))
                                Text(
                                    text = appState.displayName.split(" ").first(),
                                    color = Color.White,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                    maxLines = 1
                                )
                                Icon(Icons.Default.ArrowDropDown, contentDescription = null, tint = TSColors.TextSecondary, modifier = Modifier.size(16.dp))
                            }
                        }

                        DropdownMenu(expanded = showProfileMenu, onDismissRequest = { showProfileMenu = false }) {
                            DropdownMenuItem(
                                text = { Text("Settings & Cloud Sync") },
                                onClick = { showProfileMenu = false; onOpenSettings() }
                            )
                            DropdownMenuItem(
                                text = { Text(if (appState.isPro) "TherapiStrain Pro Active" else "Buy / Compare Pro Plans") },
                                onClick = { showProfileMenu = false; appState.showProSheet = true }
                            )
                            DropdownMenuItem(
                                text = { Text("Sign Out", color = TSColors.Rose) },
                                onClick = { showProfileMenu = false; appState.signOut() }
                            )
                        }
                    }
                } else {
                    Button(
                        onClick = {
                            appState.authPromptReason = null
                            appState.showAuthDialog = true
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = TSColors.Emerald, contentColor = Color.Black),
                        shape = RoundedCornerShape(50),
                        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp)
                    ) {
                        Text("Sign In", fontWeight = FontWeight.Bold, fontSize = 12.sp)
                    }
                }
            }
        }

        // Hero Progress Ring + 3-Min Daily Workout + Buy Pro
        item {
            Surface(
                shape = RoundedCornerShape(24.dp),
                color = TSColors.CardBg,
                border = BorderStroke(1.dp, TSColors.Teal.copy(alpha = 0.35f)),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                        Box(modifier = Modifier.size(84.dp), contentAlignment = Alignment.Center) {
                            val prog = appState.dailyGoalProgress
                            Canvas(modifier = Modifier.fillMaxSize()) {
                                val stroke = Stroke(width = 8.dp.toPx(), cap = StrokeCap.Round)
                                drawCircle(color = Color.White.copy(alpha = 0.08f), style = stroke)
                                drawArc(
                                    brush = Brush.sweepGradient(listOf(TSColors.Emerald, TSColors.Teal, TSColors.Cyan, TSColors.Emerald)),
                                    startAngle = -90f,
                                    sweepAngle = maxOf(10f, prog * 360f),
                                    useCenter = false,
                                    style = stroke
                                )
                            }
                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                Text("${(appState.dailyGoalProgress * 100).toInt()}%", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 17.sp)
                                Text("Goal", color = TSColors.TextSecondary, fontSize = 10.sp)
                            }
                        }

                        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                Text("TODAY'S PROGRESS", color = TSColors.Emerald, fontSize = 10.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.sp)
                                if (appState.isPro) {
                                    Text(
                                        "PRO",
                                        color = Color.Black,
                                        fontSize = 9.sp,
                                        fontWeight = FontWeight.Black,
                                        modifier = Modifier
                                            .background(TSColors.Amber, RoundedCornerShape(50))
                                            .padding(horizontal = 6.dp, vertical = 1.dp)
                                    )
                                }
                            }
                            Text(
                                "${appState.todaySeconds / 60}m ${appState.todaySeconds % 60}s",
                                color = Color.White,
                                fontSize = 24.sp,
                                fontWeight = FontWeight.Bold
                            )
                            Text(
                                "Streak: ${appState.currentStreakDays}d · Goal: ${appState.dailyGoalMinutes}m",
                                color = TSColors.TextSecondary,
                                fontSize = 12.sp
                            )
                        }
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                        Button(
                            onClick = {
                                if (!appState.isSignedIn) {
                                    appState.authPromptReason = "Play Teleportation Saccades free as a guest, or sign in for the 3-Minute Guided Daily Workout."
                                    appState.showAuthDialog = true
                                } else {
                                    onLaunchDailyRoutine()
                                }
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = TSColors.Emerald, contentColor = Color.Black),
                            shape = RoundedCornerShape(50),
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(Icons.Default.PlayArrow, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("3-Min Daily Workout", fontWeight = FontWeight.Bold, fontSize = 12.sp, maxLines = 1)
                        }

                        Surface(
                            shape = RoundedCornerShape(50),
                            color = TSColors.Amber.copy(alpha = 0.16f),
                            border = BorderStroke(1.dp, TSColors.Amber.copy(alpha = 0.5f)),
                            modifier = Modifier.clickable { appState.showProSheet = true }
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)
                            ) {
                                Icon(Icons.Default.Star, contentDescription = null, tint = TSColors.Amber, modifier = Modifier.size(14.dp))
                                Spacer(Modifier.width(4.dp))
                                Text(if (appState.isPro) "Pro Hub" else "Buy Pro", color = TSColors.Amber, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                            }
                        }
                    }
                }
            }
        }

        // Quick Speed Preset Strip
        item {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.horizontalScroll(rememberScrollState())
            ) {
                Text("Speed:", color = TSColors.TextSecondary, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                SpeedPreset.entries.forEach { preset ->
                    val locked = preset.isProOnly && !appState.isPro
                    val active = appState.preferredSpeed == preset
                    Surface(
                        shape = RoundedCornerShape(50),
                        color = if (active) TSColors.Teal.copy(alpha = 0.30f) else Color.White.copy(alpha = 0.06f),
                        border = BorderStroke(1.dp, if (active) TSColors.Emerald else TSColors.CardBorder),
                        modifier = Modifier.clickable {
                            if (locked) appState.showProSheet = true else appState.updatePreferredSpeed(preset)
                        }
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.padding(horizontal = 11.dp, vertical = 6.dp)
                        ) {
                            if (locked) {
                                Icon(Icons.Default.Lock, contentDescription = null, tint = TSColors.Amber, modifier = Modifier.size(10.dp))
                                Spacer(Modifier.width(3.dp))
                            }
                            Text(preset.shortLabel, color = if (active) Color.White else if (locked) TSColors.Amber else TSColors.TextSecondary, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }

        // 5 Workout Category Tabs
        item {
            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.horizontalScroll(rememberScrollState())
            ) {
                WorkoutTab.entries.forEach { tab ->
                    val active = selectedTab == tab
                    Surface(
                        shape = RoundedCornerShape(50),
                        color = if (active) (if (tab == WorkoutTab.PRO) TSColors.Amber else TSColors.Emerald) else Color.White.copy(alpha = 0.06f),
                        modifier = Modifier.clickable { selectedTab = tab }
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.padding(horizontal = 13.dp, vertical = 8.dp),
                            horizontalArrangement = Arrangement.spacedBy(5.dp)
                        ) {
                            Text(tab.label, color = if (active) Color.Black else Color.White, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                            Text(
                                "${tabCount(tab)}",
                                color = if (active) Color.Black else TSColors.TextSecondary,
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }
            }
        }

        // Pro Upgrade Banner when browsing Pro tab as Free user
        if (selectedTab == WorkoutTab.PRO && !appState.isPro) {
            item {
                Surface(
                    shape = RoundedCornerShape(20.dp),
                    color = TSColors.CardBg,
                    border = BorderStroke(1.dp, TSColors.Amber.copy(alpha = 0.6f)),
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { appState.showProSheet = true }
                ) {
                    Row(
                        modifier = Modifier.padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("Unlock TherapiStrain Pro", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                            Text("All 7 Pro drills, 1.7× speed, coaching audio & research", color = TSColors.TextSecondary, fontSize = 11.sp)
                        }
                        Spacer(Modifier.width(8.dp))
                        Text(
                            "Buy Pro →",
                            color = Color.Black,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier
                                .background(TSColors.Amber, RoundedCornerShape(50))
                                .padding(horizontal = 12.dp, vertical = 7.dp)
                        )
                    }
                }
            }
        }

        // Favorites Sign-In Gate or Game Cards
        if (selectedTab == WorkoutTab.FAVORITES && !appState.isSignedIn) {
            item {
                Surface(
                    shape = RoundedCornerShape(22.dp),
                    color = TSColors.CardBg,
                    border = BorderStroke(1.dp, TSColors.Rose.copy(alpha = 0.4f)),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                        modifier = Modifier.padding(24.dp)
                    ) {
                        Icon(Icons.Default.Favorite, contentDescription = null, tint = TSColors.Rose, modifier = Modifier.size(34.dp))
                        Text("Sign in to save Favorites", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                        Text("Pin your favorite dynamic vision, color contrast, and screen recovery drills here.", color = TSColors.TextSecondary, fontSize = 12.sp)
                        Button(
                            onClick = {
                                appState.authPromptReason = "Sign in or create a free account to unlock your Favorites tab."
                                appState.showAuthDialog = true
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = TSColors.Emerald, contentColor = Color.Black),
                            shape = RoundedCornerShape(50)
                        ) {
                            Text("Sign In / Create Account", fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        } else if (filteredGames.isEmpty()) {
            item {
                Surface(shape = RoundedCornerShape(20.dp), color = TSColors.CardBg, modifier = Modifier.fillMaxWidth()) {
                    Text(
                        "Tap the ♥ icon on any drill card to pin it to Favorites.",
                        color = TSColors.TextSecondary,
                        fontSize = 13.sp,
                        modifier = Modifier.padding(22.dp)
                    )
                }
            }
        } else {
            items(filteredGames, key = { it.id }) { game ->
                val lockedLogin = !appState.isSignedIn && !game.isGuestFree
                val lockedPro = game.isProOnly && !appState.isPro
                val accent = if (game.isProOnly) TSColors.Amber else game.accent

                Surface(
                    shape = RoundedCornerShape(20.dp),
                    color = TSColors.CardBg,
                    border = BorderStroke(1.dp, if (lockedLogin || lockedPro) TSColors.CardBorder else accent.copy(alpha = 0.35f)),
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable {
                            when {
                                lockedLogin -> {
                                    appState.authPromptReason = "Play Teleportation Saccades free as a guest, or sign in to unlock ${game.name}."
                                    appState.showAuthDialog = true
                                }
                                lockedPro -> appState.showProSheet = true
                                else -> onLaunchDrill(game)
                            }
                        }
                ) {
                    Row(
                        modifier = Modifier.padding(13.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(46.dp)
                                .clip(RoundedCornerShape(14.dp))
                                .background(accent.copy(alpha = 0.16f)),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = if (lockedPro) Icons.Default.Star else Icons.Default.PlayArrow,
                                contentDescription = null,
                                tint = accent
                            )
                        }

                        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                Text(game.name, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 14.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                if (game.isGuestFree && !appState.isSignedIn) {
                                    Text(
                                        "FREE",
                                        color = TSColors.Emerald,
                                        fontSize = 9.sp,
                                        fontWeight = FontWeight.Black,
                                        modifier = Modifier
                                            .background(TSColors.Emerald.copy(alpha = 0.18f), RoundedCornerShape(50))
                                            .padding(horizontal = 6.dp, vertical = 1.dp)
                                    )
                                }
                            }
                            Text(game.tagline, color = TSColors.TextSecondary, fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text(
                                "${game.badge.uppercase()} · ${if (lockedLogin) "Sign In" else if (lockedPro) "PRO" else "${game.defaultDurationSeconds}s"}",
                                color = accent,
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }

                        IconButton(onClick = { appState.toggleFavorite(game) }) {
                            val fav = appState.isFavorite(game.id)
                            Icon(
                                imageVector = if (fav) Icons.Default.Favorite else Icons.Default.FavoriteBorder,
                                contentDescription = "Favorite",
                                tint = if (fav) TSColors.Rose else TSColors.TextSecondary
                            )
                        }
                    }
                }
            }
        }
    }
}
