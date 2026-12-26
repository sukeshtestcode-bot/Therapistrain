package com.therapistrain.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.BarChart
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material.icons.filled.RemoveRedEye
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.sp
import androidx.lifecycle.lifecycleScope
import com.therapistrain.app.data.AppState
import com.therapistrain.app.data.GameCatalog
import com.therapistrain.app.data.GameSpec
import com.therapistrain.app.data.TSColors
import com.therapistrain.app.ui.ActivityScreen
import com.therapistrain.app.ui.AuthDialog
import com.therapistrain.app.ui.DrillPlayerScreen
import com.therapistrain.app.ui.PlanAndComfortScreen
import com.therapistrain.app.ui.ProHubOverlay
import com.therapistrain.app.ui.SettingsScreen
import com.therapistrain.app.ui.VisionScienceScreen
import com.therapistrain.app.ui.WellnessDisclaimerScreen
import com.therapistrain.app.ui.WorkoutsScreen
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    private lateinit var appState: AppState

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        appState = AppState(this)
        appState.billing.connect()

        setContent {
            val scheme = darkColorScheme(
                primary = TSColors.Emerald,
                secondary = TSColors.Teal,
                background = TSColors.BgTop,
                surface = TSColors.CardBg,
                onPrimary = Color.Black,
                onBackground = Color.White,
                onSurface = Color.White
            )
            MaterialTheme(colorScheme = scheme) {
                TherapiStrainRoot(appState)
            }
        }
    }

    override fun onResume() {
        super.onResume()
        if (::appState.isInitialized && appState.isSignedIn) {
            lifecycleScope.launch { appState.syncFromSupabase() }
        }
    }

    override fun onDestroy() {
        if (::appState.isInitialized) {
            appState.audio.shutdown()
            appState.billing.endConnection()
        }
        super.onDestroy()
    }
}

@Composable
private fun TherapiStrainRoot(appState: AppState) {
    var rootTab by remember { mutableIntStateOf(0) }
    var activeDrill by remember { mutableStateOf<GameSpec?>(null) }
    var activeRoutineTitle by remember { mutableStateOf<String?>(null) }
    var activeRoutineDrills by remember { mutableStateOf<List<GameSpec>>(emptyList()) }
    var activeRoutineIdx by remember { mutableIntStateOf(0) }

    LaunchedEffect(Unit) {
        appState.restoreSessionAndSync()
    }

    if (!appState.acceptedWellnessDisclaimer) {
        WellnessDisclaimerScreen(onAccept = { appState.acceptWellnessDisclaimer() })
        return
    }

    Box(modifier = Modifier.fillMaxSize()) {
        val currentRoutineDrill = activeRoutineDrills.getOrNull(activeRoutineIdx)
        val runningDrill = activeDrill ?: currentRoutineDrill

        if (runningDrill != null) {
            DrillPlayerScreen(
                appState = appState,
                spec = runningDrill,
                routineHeader = activeRoutineTitle?.let { "$it · Step ${activeRoutineIdx + 1} of ${activeRoutineDrills.size}" },
                onAdvanceRoutine = if (activeRoutineDrills.isNotEmpty() && activeRoutineIdx + 1 < activeRoutineDrills.size) {
                    { activeRoutineIdx += 1 }
                } else null,
                onClose = {
                    activeDrill = null
                    activeRoutineTitle = null
                    activeRoutineDrills = emptyList()
                    activeRoutineIdx = 0
                }
            )
        } else {
            Scaffold(
                containerColor = TSColors.BgTop,
                bottomBar = {
                    NavigationBar(containerColor = Color(0xFF060B16)) {
                        val items = listOf(
                            Triple("Workouts", Icons.Default.RemoveRedEye, 0),
                            Triple("Plan", Icons.Default.CalendarMonth, 1),
                            Triple("Activity", Icons.Default.BarChart, 2),
                            Triple("Vision", Icons.Default.MenuBook, 3),
                            Triple("Settings", Icons.Default.Settings, 4)
                        )
                        items.forEach { (label, icon, idx) ->
                            NavigationBarItem(
                                selected = rootTab == idx,
                                onClick = { rootTab = idx },
                                icon = { Icon(icon, contentDescription = label) },
                                label = { Text(label, fontSize = 10.sp) },
                                colors = NavigationBarItemDefaults.colors(
                                    selectedIconColor = TSColors.Emerald,
                                    selectedTextColor = TSColors.Emerald,
                                    unselectedIconColor = TSColors.TextSecondary,
                                    unselectedTextColor = TSColors.TextSecondary,
                                    indicatorColor = TSColors.Emerald.copy(alpha = 0.14f)
                                )
                            )
                        }
                    }
                }
            ) { innerPadding ->
                Box(modifier = Modifier.fillMaxSize().padding(innerPadding)) {
                    when (rootTab) {
                        0 -> WorkoutsScreen(
                            appState = appState,
                            onLaunchDrill = { activeDrill = it },
                            onLaunchDailyRoutine = {
                                activeRoutineTitle = "3-Min Daily Eye Yoga"
                                activeRoutineDrills = GameCatalog.dailyWorkoutIds.mapNotNull { GameCatalog.byId(it) }
                                activeRoutineIdx = 0
                            },
                            onOpenSettings = { rootTab = 4 }
                        )
                        1 -> PlanAndComfortScreen(
                            appState = appState,
                            onLaunchRoutine = { title, drills ->
                                activeRoutineTitle = title
                                activeRoutineDrills = drills
                                activeRoutineIdx = 0
                            }
                        )
                        2 -> ActivityScreen(appState = appState)
                        3 -> VisionScienceScreen(appState = appState)
                        4 -> SettingsScreen(appState = appState)
                    }
                }
            }
        }

        if (appState.showProSheet) {
            ProHubOverlay(appState = appState, onDismiss = { appState.showProSheet = false })
        }

        if (appState.showAuthDialog) {
            AuthDialog(appState = appState)
        }
    }
}
