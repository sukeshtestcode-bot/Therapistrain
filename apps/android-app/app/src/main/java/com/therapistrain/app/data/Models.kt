package com.therapistrain.app.data

import androidx.compose.ui.graphics.Color

object AppConfig {
    const val APP_NAME = "TherapiStrain"
    const val TAGLINE = "Improve Vision with Eye Yoga"
    const val PACKAGE_ID = "com.therapistrain.app"

    // Shared production Supabase backend (publishable key only — NEVER embed service_role)
    const val SUPABASE_URL = "https://wrvrkhiryfqdfhcsduwo.supabase.co"
    const val SUPABASE_PUBLISHABLE_KEY = "sb_publishable_5fkQprb1HZTal81JPhzXPA_EIqsSNEU"

    // Public Google Play & App Store compliance URLs
    const val WEB_PRO_URL = "https://admin-web-rho-tan.vercel.app/pro"
    const val PRIVACY_URL = "https://admin-web-rho-tan.vercel.app/privacy"
    const val TERMS_URL = "https://admin-web-rho-tan.vercel.app/terms"
    const val SUPPORT_URL = "https://admin-web-rho-tan.vercel.app/support"

    // Unified Pro Product IDs across Web (Stripe), Android (Google Play Billing), & iOS (StoreKit 2)
    const val PRODUCT_QUARTERLY = "pro_quarterly"
    const val PRODUCT_YEARLY = "pro_yearly"
    const val PRODUCT_LIFETIME = "pro_lifetime"
}

object TSColors {
    val BgTop = Color(0xFF050B18)
    val BgBottom = Color(0xFF030710)
    val CardBg = Color(0xFF0E182A)
    val CardBorder = Color(0x26FFFFFF)
    val Emerald = Color(0xFF34D399)
    val Teal = Color(0xFF2DD4BF)
    val Cyan = Color(0xFF38BDF8)
    val Amber = Color(0xFFFBBF24)
    val Rose = Color(0xFFF43F5E)
    val Violet = Color(0xFFA78BFA)
    val Indigo = Color(0xFF818CF8)
    val TextPrimary = Color(0xFFF8FAFC)
    val TextSecondary = Color(0xFF94A3B8)
}

enum class WorkoutTab(val label: String) {
    REGULAR("Regular"),
    PRO("Pro"),
    COLOR("Color Vision"),
    RECOVERY("Calm Recovery"),
    FAVORITES("Favorites")
}

enum class GameCategory {
    VISUAL_GAME, COLOR_VISION, ERGONOMICS
}

enum class SpeedPreset(
    val webKey: String,
    val label: String,
    val shortLabel: String,
    val multiplier: Float,
    val isProOnly: Boolean = false
) {
    GENTLE("gentle", "Gentle (0.75×)", "0.75×", 0.75f, false),
    STANDARD("standard", "Standard (1.0×)", "1.0×", 1.0f, false),
    BRISK("brisk", "Brisk (1.35×)", "1.35×", 1.35f, false),
    PRO_REFLEX("pro_turbo", "Pro Reflex (1.7×)", "1.7×", 1.7f, true);

    companion object {
        fun fromWeb(raw: String?): SpeedPreset = when (raw) {
            "gentle" -> GENTLE
            "brisk", "agile" -> BRISK
            "pro_turbo", "pro_reflex" -> PRO_REFLEX
            else -> STANDARD
        }
    }
}

enum class WeekdaySlot(val shortName: String, val fullName: String, val webKey: String) {
    MON("Mon", "Monday", "mon"),
    TUE("Tue", "Tuesday", "tue"),
    WED("Wed", "Wednesday", "wed"),
    THU("Thu", "Thursday", "thu"),
    FRI("Fri", "Friday", "fri"),
    SAT("Sat", "Saturday", "sat"),
    SUN("Sun", "Sunday", "sun");

    companion object {
        fun today(): WeekdaySlot {
            val cal = java.util.Calendar.getInstance()
            return when (cal.get(java.util.Calendar.DAY_OF_WEEK)) {
                java.util.Calendar.MONDAY -> MON
                java.util.Calendar.TUESDAY -> TUE
                java.util.Calendar.WEDNESDAY -> WED
                java.util.Calendar.THURSDAY -> THU
                java.util.Calendar.FRIDAY -> FRI
                java.util.Calendar.SATURDAY -> SAT
                else -> SUN
            }
        }
    }
}

data class GameSpec(
    val id: String,
    val dbMode: String,
    val name: String,
    val shortName: String,
    val badge: String,
    val tagline: String,
    val instructions: String,
    val category: GameCategory,
    val isProOnly: Boolean,
    val isGuestFree: Boolean,
    val defaultDurationSeconds: Int,
    val maxDurationSeconds: Int,
    val accent: Color,
    val supportsDichoptic: Boolean = false
)

object GameCatalog {
    val dailyWorkoutIds = listOf("teleportation", "zigzag", "squeeze_blink")

    /**
     * Complete 23-drill catalog matching Web & iOS:
     * 12 Regular Dynamic + 4 Pro Core + 5 Color Vision (2 Free, 3 Pro) + 2 Calm Screen Recovery
     */
    val all: List<GameSpec> = listOf(
        // REGULAR DYNAMIC VISUAL GAMES (12)
        GameSpec("teleportation", "teleportation", "Teleportation Saccades", "Teleportation", "Saccades",
            "Rapid eye-jump agility & reaction speed",
            "Keep your head still and move only your eyes. Tap each crisp glowing reticle the instant it appears.",
            GameCategory.VISUAL_GAME, isProOnly = false, isGuestFree = true, 45, 180, TSColors.Emerald),
        GameSpec("peripheral", "peripheral", "Peripheral Awareness", "Peripheral", "Wide Field",
            "Expand outer-field attention while anchored",
            "Rest your gaze softly on the center crosshair and tap the lit outer node around the orbital ring.",
            GameCategory.VISUAL_GAME, isProOnly = false, isGuestFree = false, 45, 180, TSColors.Cyan),
        GameSpec("zigzag", "zigzag", "Zig-Zag Smooth Pursuit", "Zig-Zag", "Pursuit",
            "Fluid horizontal & diagonal tracking",
            "Follow the gliding luminous orb smoothly with your eyes and tap anywhere when it flashes bright amber.",
            GameCategory.VISUAL_GAME, isProOnly = false, isGuestFree = false, 45, 180, TSColors.Violet),
        GameSpec("tile", "tile", "Dynamic Tile Scan", "Tile Scan", "Scanning",
            "Fast pattern recognition & visual search",
            "Scan the crisp 4×4 geometric grid and tap the single tile rotated differently from the rest.",
            GameCategory.VISUAL_GAME, isProOnly = false, isGuestFree = false, 45, 180, TSColors.Amber),
        GameSpec("depth_3d", "depth_3d", "3D Depth & Focus Shift", "3D Depth", "Depth",
            "Smooth near-to-far visual transition drill",
            "Track the smoothly breathing depth ring and tap the instant it aligns with the emerald target halo.",
            GameCategory.VISUAL_GAME, isProOnly = false, isGuestFree = false, 45, 180, TSColors.Cyan, supportsDichoptic = true),
        GameSpec("flash_memory", "flash_memory", "Flash Visual Memory", "Flash Memory", "Recall",
            "Brief visual snapshot & spatial recall",
            "Observe the brief illuminated tile flash carefully, then tap the matching positions from memory.",
            GameCategory.VISUAL_GAME, isProOnly = false, isGuestFree = false, 60, 180, TSColors.Rose),
        GameSpec("mot_skills", "mot_skills", "Multiple Object Tracking", "MOT Skills", "Tracking",
            "Simultaneous dynamic target tracking",
            "Memorize the emerald glowing orbs before they blend in and glide across the arena, then tap them when motion stops.",
            GameCategory.VISUAL_GAME, isProOnly = false, isGuestFree = false, 60, 180, TSColors.Indigo),
        GameSpec("infinity_track", "zigzag", "Figure-8 Infinity Flow", "Infinity 8", "Eye Yoga",
            "Fluid lemniscate smooth ocular pursuit",
            "Keep your head steady and trace the luminous orb smoothly along the figure-8 loop. Tap as it glides through center.",
            GameCategory.VISUAL_GAME, isProOnly = false, isGuestFree = false, 45, 180, TSColors.Teal),
        GameSpec("clock_sweep", "teleportation", "12-Point Clock Sweep", "Clock Sweep", "Directional",
            "Full-compass 360° directional eye jumps",
            "Keep your head centered and move only your eyes. Tap each glowing clock point around the 12-hour dial.",
            GameCategory.VISUAL_GAME, isProOnly = false, isGuestFree = false, 45, 180, TSColors.Cyan),
        GameSpec("focus_pulse", "depth_3d", "Contrast Rhythm Pulse", "Contrast Pulse", "Contrast",
            "Subtle luminance & clarity detection",
            "Watch the softly pulsing constellation and tap the single orb that sharpens to bright emerald-white clarity.",
            GameCategory.VISUAL_GAME, isProOnly = false, isGuestFree = false, 45, 180, TSColors.Violet),
        GameSpec("reflex_catcher", "mot_skills", "Falling Star Reflex", "Falling Stars", "Reflex",
            "Vertical smooth pursuit & rapid reflexes",
            "Follow the luminous falling stars gliding across four lanes and tap each emerald star before it exits. Avoid muted decoys.",
            GameCategory.VISUAL_GAME, isProOnly = false, isGuestFree = false, 45, 180, TSColors.Amber),
        GameSpec("mirror_match", "tile", "Rapid Mirror Match", "Mirror Match", "Symmetry",
            "Spatial symmetry & fast visual processing",
            "Compare the left 3×3 star pattern and quickly tap which candidate grid is its exact left-to-right mirror reflection.",
            GameCategory.VISUAL_GAME, isProOnly = false, isGuestFree = false, 45, 180, TSColors.Rose),

        // PRO EXCLUSIVE CORE GAMES (4)
        GameSpec("stroop_reflex", "flash_memory", "Color-Word Reflex", "Color-Word", "Pro Cognitive",
            "Visual-cognitive filtering & rapid speed",
            "Ignore what the word spells — rapidly tap the button matching the INK COLOR of the displayed word.",
            GameCategory.VISUAL_GAME, isProOnly = true, isGuestFree = false, 45, 180, TSColors.Amber),
        GameSpec("dichoptic_chase", "depth_3d", "Dichoptic Orbit Chase", "Dichoptic Orbit", "Pro Binocular",
            "Dual-channel crimson/cyan eye-teaming",
            "Track both counter-rotating crimson and cyan orbs and tap smoothly when they merge inside the center fusion ring.",
            GameCategory.VISUAL_GAME, isProOnly = true, isGuestFree = false, 45, 180, TSColors.Cyan, supportsDichoptic = true),
        GameSpec("peripheral_dual", "peripheral", "Split-Field Dual Focus", "Split-Field", "Pro Split-Field",
            "Central numeric cue + outer-ring agility",
            "Watch the center number. Tap the lit outer orb ONLY when the center number is EVEN. Skip odd numbers.",
            GameCategory.VISUAL_GAME, isProOnly = true, isGuestFree = false, 45, 180, TSColors.Violet),
        GameSpec("quantum_sequence", "tile", "Rapid Sequence Matrix", "Sequence 1–9", "Pro Saccades",
            "High-speed Schulte 1→9 saccadic sweep",
            "Keep your head relaxed and sweep the scattered 3×3 matrix by tapping numbers 1 through 9 in strict ascending order.",
            GameCategory.VISUAL_GAME, isProOnly = true, isGuestFree = false, 60, 180, TSColors.Emerald),

        // COLOR VISION & COLOR BLINDNESS SUITE (5 = 2 Free + 3 Pro)
        GameSpec("ishihara_plate", "tile", "Chromatic Dot Plate", "Dot Plates", "Red-Green & Tritan",
            "Ishihara-inspired chromatic dot mosaics",
            "Relax your gaze on the circular dot mosaic and tap the numeral formed by the contrasting colored dots.",
            GameCategory.COLOR_VISION, isProOnly = false, isGuestFree = false, 60, 180, TSColors.Rose),
        GameSpec("hue_odd_one", "tile", "Subtle Hue Finder", "Hue Finder", "Hue Contrast",
            "Progressive color-contrast discrimination",
            "Scan the smooth chromatic tile grid and tap the single tile whose hue subtly shifts along the confusion axis.",
            GameCategory.COLOR_VISION, isProOnly = false, isGuestFree = false, 45, 180, TSColors.Teal),
        GameSpec("spectrum_sort", "flash_memory", "Chromatic Gradient Sort", "Gradient Sort", "Pro Hue Order",
            "Farnsworth-inspired fine hue ordering",
            "Tap any two unlocked color swatches to swap them until the gradient transitions smoothly from left anchor to right anchor.",
            GameCategory.COLOR_VISION, isProOnly = true, isGuestFree = false, 60, 180, TSColors.Amber),
        GameSpec("tritan_pulse", "peripheral", "Blue-Yellow Tritan Radar", "Tritan Radar", "Pro Tritan",
            "Blue-yellow & violet-teal chromatic radar",
            "Keep your gaze softly on the center prism and tap the outer orb shifting along the blue-yellow chromatic axis.",
            GameCategory.COLOR_VISION, isProOnly = true, isGuestFree = false, 45, 180, TSColors.Cyan),
        GameSpec("camo_shapes", "mot_skills", "Chromatic Camouflage Hunt", "Camo Hunt", "Pro Contrast",
            "Figure-ground chromatic shape separation",
            "Read the prompt above the mosaic and rapidly tap the matching colored shape hidden among similar-brightness decoys.",
            GameCategory.COLOR_VISION, isProOnly = true, isGuestFree = false, 45, 180, TSColors.Indigo),

        // CALM SCREEN RECOVERY (2 Ergonomics Drills — Capped at 5 min)
        GameSpec("squeeze_blink", "squeeze_blink", "Squeeze-Blink Coach", "Squeeze-Blink", "Blink Habit",
            "Voice-guided complete blink cadence",
            "Follow the calm voice and singing-bowl cues: Close gently → Hold soft squeeze → Relax → Open softly.",
            GameCategory.ERGONOMICS, isProOnly = false, isGuestFree = false, 60, 300, TSColors.Teal),
        GameSpec("focus_20_20_20", "focus_20_20_20", "20-20-20 Focus Reset", "20-20-20", "Far Gaze",
            "20 seconds looking 20+ feet away",
            "Shift your gaze to an object at least 20 feet away, soften your shoulders, and blink naturally until the chime.",
            GameCategory.ERGONOMICS, isProOnly = false, isGuestFree = false, 20, 300, TSColors.Emerald),
    )

    fun byId(id: String): GameSpec? = all.firstOrNull { it.id == id }
}

data class TrainingSessionRecord(
    val id: String,
    val modeId: String,
    val title: String,
    val durationSeconds: Int,
    val score: Int,
    val accuracyPct: Double?,
    val avgReactionMs: Int?,
    val blinkCount: Int?,
    val completedAtIso: String
)

data class ComfortLogEntry(
    val id: String,
    val dateKey: String,
    val eyeStrainScore: Int,
    val drynessScore: Int,
    val screenHours: Double,
    val notes: String
)

data class ProPlanOption(
    val id: String,
    val name: String,
    val badge: String?,
    val fallbackPrice: String,
    val cadence: String,
    val sublabel: String,
    val isPopular: Boolean,
    val highlights: List<String>
) {
    companion object {
        val tiers = listOf(
            ProPlanOption(
                AppConfig.PRODUCT_QUARTERLY, "Pro Quarterly", null, "$14.99", "/ 3 months",
                "~$5.00/mo · Flexible seasonal access", false,
                listOf(
                    "All 7 Pro dynamic & color-contrast drills",
                    "Full Details of Vision research & Pro videos",
                    "All 3 guided coaching audio recordings",
                    "Pro Reflex (1.7×) elite training speed"
                )
            ),
            ProPlanOption(
                AppConfig.PRODUCT_YEARLY, "Pro Yearly", "MOST POPULAR · SAVE 33%", "$39.99", "/ year",
                "~$3.33/mo · Billed annually", true,
                listOf(
                    "Everything in Pro Quarterly for 12 months",
                    "Full 7-day Weekly Plan templates with Pro drills",
                    "Complete Chromatic Gradient & Tritan color suite",
                    "Unified Pro sync across Android, Web & iOS"
                )
            ),
            ProPlanOption(
                AppConfig.PRODUCT_LIFETIME, "Pro Lifetime", "BEST LONG-TERM VALUE", "$49.99", "one-time",
                "Pay once · Permanent Pro access forever", false,
                listOf(
                    "Permanent unlock — zero recurring renewals",
                    "All current & future Pro vision & color drills",
                    "Lifetime access to coaching recordings & videos",
                    "Unified Pro sync across Android, Web & iOS"
                )
            )
        )
    }
}

data class ProComparisonRow(val feature: String, val freeValue: String, val proValue: String) {
    companion object {
        val rows = listOf(
            ProComparisonRow("Dynamic Vision Games", "12 Core", "12 Core + 4 Pro"),
            ProComparisonRow("Color Blindness Suite", "2 Starter", "All 5 (+ Tritan & Sort)"),
            ProComparisonRow("Guided Coaching Audio", "Locked", "All 3 Workshops"),
            ProComparisonRow("In-App Vision Videos", "4 Lessons", "All 6 (+ Pro Binocular)"),
            ProComparisonRow("Speed Presets", "Up to 1.35×", "Pro Reflex 1.7×"),
            ProComparisonRow("Weekly Plan Builder", "Free Drills", "Full + Pro Drills"),
            ProComparisonRow("Research Papers", "5 Guides", "Full Pro Library"),
            ProComparisonRow("Cross-Platform Sync", "Included", "Android + Web + iOS")
        )
    }
}

data class CoachingRecordingItem(
    val id: String,
    val title: String,
    val durationLabel: String,
    val category: String,
    val summary: String,
    val scriptSteps: List<String>
) {
    companion object {
        val library = listOf(
            CoachingRecordingItem(
                "rec-fatigue-reset", "5-Minute Deep Eye-Fatigue Reset", "5:00", "Ergonomics Audio",
                "Calm voice-paced far-gaze, shoulder release, and gentle eyelid rest for screen recovery.",
                listOf(
                    "Sit back comfortably from your screen, drop your shoulders, and take a slow deep breath.",
                    "Let your gaze drift past your device to an object at least twenty feet away without squinting.",
                    "Close your eyes gently and let your eyelids feel warm and completely relaxed for five calm breaths.",
                    "Slowly open your eyes, blink three full relaxed blinks, and notice how light your focus feels."
                )
            ),
            CoachingRecordingItem(
                "rec-blink-mechanics", "Complete Blink Mechanics Workshop", "8:20", "Blink Science Audio",
                "Step-by-step coaching on replacing partial screen blinks with relaxed, complete lid closure.",
                listOf(
                    "During intense screen focus, most blinks stop halfway down, leaving the lower cornea exposed.",
                    "Close your eyes smoothly until upper and lower lashes meet gently. Pause for two calm seconds.",
                    "Add a feather-light squeeze to support natural tear-oil spread, then relax your lids completely.",
                    "Open your eyes softly and repeat this relaxed cadence whenever you switch tasks."
                )
            ),
            CoachingRecordingItem(
                "rec-color-ergonomics", "Screen Contrast & Workspace Setup", "11:45", "Workspace Audio",
                "Practical guide to ambient desk lighting, viewing distance, and comfortable screen contrast.",
                listOf(
                    "Position your screen roughly an arm's length away with the top edge slightly below eye level.",
                    "Balance display brightness to match your surrounding room light to prevent pupil fatigue.",
                    "Tilt screens slightly to eliminate overhead glare and keep reading contrast effortless.",
                    "Pair comfortable posture with a 3-minute TherapiStrain eye yoga reset each afternoon."
                )
            )
        )
    }
}

data class EyeAnatomyPart(
    val id: String,
    val name: String,
    val roleTag: String,
    val summary: String,
    val wellnessTip: String,
    val accent: Color,
    val hx: Float,
    val hy: Float
) {
    companion object {
        val all = listOf(
            EyeAnatomyPart("tear_film", "Tear Film & Meibomian Glands", "Surface Hydration",
                "A 3-layer protective film (lipid, aqueous, mucin) keeps the front surface optically smooth.",
                "Screen focus cuts blink rate by ~60%. Use Squeeze-Blink Coach to restore complete blinks.",
                TSColors.Cyan, 0.14f, 0.50f),
            EyeAnatomyPart("cornea", "Cornea", "Primary Refraction",
                "The crystal-clear curved dome providing roughly two-thirds of the eye's total focusing power.",
                "Even tear coverage across the cornea keeps text sharp without squinting.",
                TSColors.Emerald, 0.23f, 0.40f),
            EyeAnatomyPart("iris", "Iris & Pupil", "Light Aperture",
                "Smooth muscles automatically adjust pupil diameter for screen brightness and near focus.",
                "Match screen brightness to room lighting to prevent unnecessary pupil fatigue.",
                TSColors.Teal, 0.31f, 0.36f),
            EyeAnatomyPart("lens", "Crystalline Lens & Ciliary Muscle", "Near–Far Focus",
                "The ciliary muscle flexes for near screens and relaxes when gazing 20+ feet away.",
                "Use the 20-20-20 Focus Reset every 20 minutes to release near-focus tension.",
                TSColors.Amber, 0.39f, 0.50f),
            EyeAnatomyPart("muscles", "Six Extraocular Muscles", "Saccades & Pursuit",
                "Six paired muscles steer both eyes in exact synchrony during reading jumps and pursuit.",
                "Figure-8 Infinity Flow and Clock Sweep guide smooth, balanced ocular mobility.",
                TSColors.Violet, 0.55f, 0.17f),
            EyeAnatomyPart("retina", "Retina, Fovea & Cones", "Sharp Detail & Color",
                "L, M, and S cones in the central fovea encode red-green and blue-yellow chromatic detail.",
                "Chromatic Dot Plates and Subtle Hue Finder exercise relaxed color-contrast awareness.",
                TSColors.Rose, 0.72f, 0.50f),
            EyeAnatomyPart("optic_nerve", "Optic Nerve & Visual Cortex", "Processing Speed",
                "Over 1.2 million nerve fibers transmit visual signals for spatial attention and reaction speed.",
                "Multiple Object Tracking and Flash Memory train brisk visual processing.",
                TSColors.Indigo, 0.88f, 0.54f)
        )
    }
}

data class VisionVideoChapter(val heading: String, val caption: String)

data class VisionVideoLesson(
    val id: String,
    val title: String,
    val category: String,
    val isProOnly: Boolean,
    val accent: Color,
    val chapters: List<VisionVideoChapter>
) {
    companion object {
        val library = listOf(
            VisionVideoLesson("light_journey", "How Light Enters the Eye & Forms Vision", "Eye Anatomy", false, TSColors.Cyan, listOf(
                VisionVideoChapter("1. Cornea & Pupil Entry", "Incoming light passes through the clear cornea, which provides ~70% of focusing bend."),
                VisionVideoChapter("2. Crystalline Lens Fine-Focus", "Behind the iris, the flexible lens fine-tunes light rays so they converge accurately."),
                VisionVideoChapter("3. Retina & Fovea Projection", "Focused light lands on the macula and fovea, activating rod and cone photoreceptors."),
                VisionVideoChapter("4. Optic Nerve to Cortex", "Photoreceptors convert light into neural pulses traveling along 1.2M optic nerve fibers.")
            )),
            VisionVideoLesson("ciliary_20_20_20", "How the 20-20-20 Rule Relaxes Focus", "Ergonomics", false, TSColors.Emerald, listOf(
                VisionVideoChapter("1. Prolonged Near Focus", "Looking closely at phones keeps the internal ciliary muscle continuously contracted."),
                VisionVideoChapter("2. Accommodative Fatigue", "Hours of uninterrupted near work create tired eyes and sluggish distance refocusing."),
                VisionVideoChapter("3. Shift Gaze 20+ ft Away", "Looking far away relaxes the ciliary ring so the crystalline lens gently flattens."),
                VisionVideoChapter("4. 20-Second Comfort Reset", "Repeating a 20-second far-gaze break every 20 minutes restores all-day screen comfort.")
            )),
            VisionVideoLesson("tear_film_blink", "The 3-Layer Tear Film & Complete Blinking", "Blink Science", false, TSColors.Teal, listOf(
                VisionVideoChapter("1. Three Tear Layers", "Mucin, aqueous moisture, and a protective outer lipid oil seal keep vision crisp."),
                VisionVideoChapter("2. Partial Screen Blinks", "Screen focus cuts blink frequency in half and leaves the lower cornea exposed."),
                VisionVideoChapter("3. Gentle Squeeze-Blink", "Full lid closure expresses protective meibomian oils evenly across the cornea."),
                VisionVideoChapter("4. Restored Clarity", "A sealed tear film reduces glare scatter and improves end-of-day eye comfort.")
            )),
            VisionVideoLesson("extraocular_motion", "6 Extraocular Muscles: Saccades & Pursuit", "Eye Movement", false, TSColors.Violet, listOf(
                VisionVideoChapter("1. Six Steering Muscles", "Four rectus and two oblique muscles rotate each eye in balanced pairs."),
                VisionVideoChapter("2. Smooth Pursuit", "During Zig-Zag and Infinity Flow, both eyes glide smoothly to track targets."),
                VisionVideoChapter("3. Rapid Saccades", "Teleportation and Clock Sweep exercise brisk gaze shifts across the full field."),
                VisionVideoChapter("4. Balanced Mobility", "Short daily eye yoga relieves the stiff tunnel-gaze posture of monitor work.")
            )),
            VisionVideoLesson("color_cones", "L, M & S Cones: Protan, Deutan & Tritan", "Pro Color", true, TSColors.Amber, listOf(
                VisionVideoChapter("1. Trichromatic Cones", "L, M, and S cones in the fovea encode millions of color shades."),
                VisionVideoChapter("2. Red–Green Channel", "Protan and Deutan variations narrow separation between L and M cone responses."),
                VisionVideoChapter("3. Blue–Yellow Tritan", "S-cone sensitivity shapes subtle blue-yellow and violet-teal contrast."),
                VisionVideoChapter("4. Chromatic Wellness", "Dot plates and hue grids offer engaging contrast practice—not clinical diagnosis.")
            )),
            VisionVideoLesson("binocular_fusion", "Binocular Eye Teaming & Depth Fusion", "Pro Binocular", true, TSColors.Rose, listOf(
                VisionVideoChapter("1. Dual-Eye Alignment", "Comfortable single vision requires both eyes to aim at the exact same point."),
                VisionVideoChapter("2. Vergence Agility", "Eyes turn smoothly inward for near text and relax outward for distant views."),
                VisionVideoChapter("3. Dichoptic Orbits", "Tracking separate crimson and cyan orbits trains calm simultaneous attention."),
                VisionVideoChapter("4. Sustained Comfort", "Pairing binocular drills with 20-20-20 resets supports effortless screen stamina.")
            ))
        )
    }
}

data class VisionArticleItem(
    val id: String,
    val category: String,
    val title: String,
    val summary: String,
    val takeaways: List<String>,
    val citation: String,
    val year: String,
    val isProOnly: Boolean
) {
    companion object {
        val categories = listOf("All", "Ergonomics", "Blink Science", "Anatomy", "Color Vision", "Research")
        val library = listOf(
            VisionArticleItem("20-20-20", "Ergonomics", "How the 20-20-20 Rule Relaxes Your Focusing Muscle",
                "Scheduled 20-second far-gaze breaks at 20+ feet reduce sustained accommodative effort during screen work.",
                listOf("Releases ciliary muscle tension built up during near focus.", "Pairing far gaze with 3–5 relaxed blinks refreshes the tear film."),
                "Talens-Estarelles et al., Contact Lens & Anterior Eye", "2023", false),
            VisionArticleItem("complete-blinking", "Blink Science", "Complete vs. Partial Blinking & Tear Film Stability",
                "Screen concentration lowers blink rate from ~18/min to 5–7/min and triggers incomplete lid closures.",
                listOf("Partial blinks fail to express protective meibomian oils.", "Guided squeeze-blinks restore full upper-to-lower lid contact."),
                "Portello, Rosenfield & Chu, Optometry & Vision Science", "2013", false),
            VisionArticleItem("des-review", "Ergonomics", "Digital Eye Strain: Viewing Distance & Glare",
                "Holding phones closer than 35–40 cm increases both accommodative and convergence workload.",
                listOf("Comfortable phone viewing distance is ~40–50 cm (16–20 in).", "Balanced ambient light reduces unnecessary pupil fatigue."),
                "Sheppard & Wolffsohn, BMJ Open Ophthalmology", "2018", false),
            VisionArticleItem("anatomy", "Anatomy", "Six Extraocular Muscles: Saccades vs. Pursuit",
                "Rapid point-to-point saccades and slow continuous pursuit recruit distinct ocular motor circuits.",
                listOf("Saccades shift gaze between targets in 30–80 ms.", "Alternating saccade drills with figure-8 eye yoga supports mobility."),
                "NEI / NIH Ocular Motor Physiology Reference", "2022", false),
            VisionArticleItem("color-axes", "Color Vision", "Trichromatic Cones & Protan, Deutan & Tritan Axes",
                "Human color discrimination relies on L, M, and S cone comparisons across red-green and blue-yellow channels.",
                listOf("Protan/Deutan affect red-green separation; Tritan affects blue-yellow.", "Wellness contrast awareness tool—not a medical diagnosis."),
                "Birch, Journal of the Optical Society of America A", "2012", false),
            VisionArticleItem("mot", "Research", "Multiple Object Tracking & Dynamic Visual Attention",
                "Structured multi-object tracking trains distributed spatial attention and rapid processing speed.",
                listOf("Tracking 3+ targets builds peripheral-to-central coordination.", "Short 3-minute daily sessions build measurable reaction consistency."),
                "Faubert & Sidebottom, Journal of Vision", "2012", true),
            VisionArticleItem("stroop", "Research", "Visual-Cognitive Stroop Filtering Under Speed",
                "Separating ink color from lexical word interference engages executive visual attention.",
                listOf("Strengthens selective focus on visually busy screens.", "Pairs naturally with calm breathing and periodic blink resets."),
                "MacLeod, Psychological Bulletin", "2015", true),
            VisionArticleItem("binocular", "Research", "Binocular Teaming, Vergence Agility & Near Endurance",
                "Coordinating both eyes smoothly across near-to-far transitions supports comfortable screen workflows.",
                listOf("Vergence and accommodation work together as a linked near-triad.", "Gentle depth-pulsing drills reinforce relaxed binocular timing."),
                "Scheiman et al., Optometry & Vision Science", "2020", true)
        )
    }
}

data class WeeklyPlanPresetTemplate(
    val id: String,
    val name: String,
    val tagline: String,
    val accent: Color,
    val days: Map<WeekdaySlot, List<String>>
) {
    companion object {
        fun templates(isPro: Boolean): List<WeeklyPlanPresetTemplate> = listOf(
            WeeklyPlanPresetTemplate("screen_comfort", "Heavy Screen Comfort",
                "Fatigue relief, figure-8 flow, blink cadence & 20-20-20 resets", TSColors.Teal,
                mapOf(
                    WeekdaySlot.MON to listOf("infinity_track", "squeeze_blink", "focus_20_20_20"),
                    WeekdaySlot.TUE to listOf("peripheral", "depth_3d", "squeeze_blink"),
                    WeekdaySlot.WED to listOf("focus_pulse", "zigzag", "focus_20_20_20"),
                    WeekdaySlot.THU to listOf("clock_sweep", "squeeze_blink", "focus_20_20_20"),
                    WeekdaySlot.FRI to listOf("infinity_track", "tile", "squeeze_blink"),
                    WeekdaySlot.SAT to listOf("squeeze_blink", "focus_20_20_20"),
                    WeekdaySlot.SUN to emptyList()
                )),
            WeeklyPlanPresetTemplate("dynamic_agility", "Dynamic Agility & Reflex",
                "High-tempo saccades, clock sweeps, falling stars & mirror speed", TSColors.Amber,
                mapOf(
                    WeekdaySlot.MON to listOf("teleportation", "clock_sweep", "reflex_catcher"),
                    WeekdaySlot.TUE to listOf("zigzag", "mirror_match", "mot_skills"),
                    WeekdaySlot.WED to listOf(if (isPro) "stroop_reflex" else "flash_memory", "peripheral", "squeeze_blink"),
                    WeekdaySlot.THU to listOf("clock_sweep", "reflex_catcher", "depth_3d"),
                    WeekdaySlot.FRI to listOf(if (isPro) "quantum_sequence" else "tile", "infinity_track", "teleportation"),
                    WeekdaySlot.SAT to listOf("mot_skills", "squeeze_blink"),
                    WeekdaySlot.SUN to emptyList()
                )),
            WeeklyPlanPresetTemplate("balanced_wellness", "Balanced 7-Day Plan",
                "Well-rounded mix of dynamic tracking, memory & blink comfort", TSColors.Emerald,
                mapOf(
                    WeekdaySlot.MON to listOf("teleportation", "infinity_track", "squeeze_blink"),
                    WeekdaySlot.TUE to listOf("peripheral", "tile", "focus_20_20_20"),
                    WeekdaySlot.WED to listOf("clock_sweep", "focus_pulse", "squeeze_blink"),
                    WeekdaySlot.THU to listOf("zigzag", "flash_memory", "focus_20_20_20"),
                    WeekdaySlot.FRI to listOf("reflex_catcher", "mirror_match", "squeeze_blink"),
                    WeekdaySlot.SAT to listOf("depth_3d", "mot_skills"),
                    WeekdaySlot.SUN to emptyList()
                )),
            WeeklyPlanPresetTemplate("color_focus", "Color Contrast & Hue",
                "Chromatic dot plates, hue contrast & smooth tracking", TSColors.Rose,
                mapOf(
                    WeekdaySlot.MON to listOf("ishihara_plate", "hue_odd_one", "squeeze_blink"),
                    WeekdaySlot.TUE to listOf(if (isPro) "spectrum_sort" else "focus_pulse", "infinity_track"),
                    WeekdaySlot.WED to listOf("hue_odd_one", "clock_sweep", "focus_20_20_20"),
                    WeekdaySlot.THU to listOf(if (isPro) "tritan_pulse" else "ishihara_plate", "peripheral"),
                    WeekdaySlot.FRI to listOf(if (isPro) "camo_shapes" else "mirror_match", "squeeze_blink"),
                    WeekdaySlot.SAT to listOf("ishihara_plate", "focus_20_20_20"),
                    WeekdaySlot.SUN to emptyList()
                ))
        )
    }
}
