import Foundation
import SwiftUI

enum AppConfig {
    static let appName = "TherapiStrain"
    static let tagline = "Improve Vision with Eye Yoga"
    static let bundleIdentifier = "com.therapistrain.app"

    /// Shared production Supabase backend (publishable key only — NEVER embed service_role)
    static let supabaseURL = URL(string: "https://wrvrkhiryfqdfhcsduwo.supabase.co")!
    static let supabasePublishableKey = "sb_publishable_5fkQprb1HZTal81JPhzXPA_EIqsSNEU"

    /// Public App Store Connect compliance URLs
    static let privacyPolicyURL = URL(string: "https://admin-web-rho-tan.vercel.app/privacy")!
    static let termsURL = URL(string: "https://admin-web-rho-tan.vercel.app/terms")!
    static let supportURL = URL(string: "https://admin-web-rho-tan.vercel.app/support")!

    /// StoreKit 2 / RevenueCat Product IDs
    static let productQuarterly = "pro_quarterly"
    static let productYearly = "pro_yearly"
    static let productLifetime = "pro_lifetime"
    static let allProProductIDs: Set<String> = [
        productQuarterly,
        productYearly,
        productLifetime,
    ]
}

// MARK: - Brand Theme Palette

enum TSTheme {
    static let bgTop = Color(red: 0.02, green: 0.045, blue: 0.095)
    static let bgBottom = Color(red: 0.015, green: 0.028, blue: 0.06)
    static let cardFill = Color.white.opacity(0.055)
    static let cardElevated = Color(red: 0.055, green: 0.095, blue: 0.16)
    static let borderTop = Color.white.opacity(0.15)
    static let borderBottom = Color.white.opacity(0.04)

    static let emerald = Color(red: 0.20, green: 0.87, blue: 0.68)
    static let teal = Color(red: 0.14, green: 0.78, blue: 0.78)
    static let cyan = Color(red: 0.22, green: 0.78, blue: 0.96)
    static let amber = Color(red: 0.98, green: 0.75, blue: 0.24)
    static let rose = Color(red: 0.96, green: 0.36, blue: 0.54)
    static let violet = Color(red: 0.64, green: 0.48, blue: 0.98)
    static let indigo = Color(red: 0.44, green: 0.52, blue: 0.98)

    static let primaryGradient = LinearGradient(
        colors: [emerald, teal, cyan],
        startPoint: .topLeading,
        endPoint: .bottomTrailing
    )

    static let proGradient = LinearGradient(
        colors: [Color(red: 1.0, green: 0.82, blue: 0.30), Color(red: 0.96, green: 0.56, blue: 0.24)],
        startPoint: .topLeading,
        endPoint: .bottomTrailing
    )
}

enum WorkoutTab: String, CaseIterable, Identifiable {
    case regular = "Regular"
    case pro = "Pro"
    case color = "Color Vision"
    case recovery = "Calm Recovery"
    case favorites = "Favorites"

    var id: String { rawValue }

    var symbol: String {
        switch self {
        case .regular: return "sparkles"
        case .pro: return "crown.fill"
        case .color: return "paintpalette.fill"
        case .recovery: return "leaf.fill"
        case .favorites: return "heart.fill"
        }
    }
}

enum GameCategory: String, Codable {
    case visualGame = "visual_game"
    case colorVision = "color_vision"
    case ergonomics = "ergonomics"
}

enum SpeedPreset: String, CaseIterable, Identifiable, Codable {
    case gentle = "gentle"
    case standard = "standard"
    case agile = "agile"
    case proReflex = "pro_reflex"

    var id: String { rawValue }

    var label: String {
        switch self {
        case .gentle: return "Gentle (0.75×)"
        case .standard: return "Standard (1.0×)"
        case .agile: return "Brisk (1.35×)"
        case .proReflex: return "Pro Reflex (1.7×)"
        }
    }

    var shortLabel: String {
        switch self {
        case .gentle: return "0.75×"
        case .standard: return "1.0×"
        case .agile: return "1.35×"
        case .proReflex: return "1.7×"
        }
    }

    var multiplier: Double {
        switch self {
        case .gentle: return 0.75
        case .standard: return 1.0
        case .agile: return 1.35
        case .proReflex: return 1.7
        }
    }

    var isProOnly: Bool { self == .proReflex }
}

enum GameAccent: String, Codable, Hashable {
    case emerald, teal, cyan, sky, violet, indigo, amber, rose

    var color: Color {
        switch self {
        case .emerald: return TSTheme.emerald
        case .teal: return TSTheme.teal
        case .cyan: return TSTheme.cyan
        case .sky: return Color(red: 0.32, green: 0.74, blue: 0.98)
        case .violet: return TSTheme.violet
        case .indigo: return TSTheme.indigo
        case .amber: return TSTheme.amber
        case .rose: return TSTheme.rose
        }
    }
}

struct GameSpec: Identifiable, Hashable {
    let id: String
    let dbMode: String
    let name: String
    let shortName: String
    let badge: String
    let tagline: String
    let instructions: String
    let category: GameCategory
    let isProOnly: Bool
    let isGuestFree: Bool
    let defaultDurationSeconds: Int
    let maxDurationSeconds: Int
    let symbolName: String
    let accent: GameAccent
    let supportsDichoptic: Bool

    var accentColor: Color { accent.color }

    static let dailyWorkoutIDs: [String] = ["teleportation", "zigzag", "squeeze_blink"]

    static func byID(_ id: String) -> GameSpec? {
        catalog.first { $0.id == id }
    }

    /// Complete 23-drill TherapiStrain catalog matching the web platform:
    /// 12 Regular Visual Games + 4 Pro Exclusive Core + 5 Color Vision (2 Free, 3 Pro) + 2 Calm Screen Recovery
    static let catalog: [GameSpec] = [
        // ====================================================================
        // REGULAR DYNAMIC VISUAL GAMES (12)
        // ====================================================================
        GameSpec(
            id: "teleportation",
            dbMode: "teleportation",
            name: "Teleportation Saccades",
            shortName: "Teleportation",
            badge: "Saccades",
            tagline: "Rapid eye-jump agility & reaction speed",
            instructions: "Keep your head still and move only your eyes. Tap each crisp glowing reticle the instant it appears.",
            category: .visualGame,
            isProOnly: false,
            isGuestFree: true,
            defaultDurationSeconds: 45,
            maxDurationSeconds: 180,
            symbolName: "scope",
            accent: .emerald,
            supportsDichoptic: false
        ),
        GameSpec(
            id: "peripheral",
            dbMode: "peripheral",
            name: "Peripheral Awareness",
            shortName: "Peripheral",
            badge: "Wide Field",
            tagline: "Expand outer-field attention while anchored",
            instructions: "Rest your gaze softly on the center crosshair and tap the lit outer node around the orbital ring.",
            category: .visualGame,
            isProOnly: false,
            isGuestFree: false,
            defaultDurationSeconds: 45,
            maxDurationSeconds: 180,
            symbolName: "dot.radiowaves.left.and.right",
            accent: .cyan,
            supportsDichoptic: false
        ),
        GameSpec(
            id: "zigzag",
            dbMode: "zigzag",
            name: "Zig-Zag Smooth Pursuit",
            shortName: "Zig-Zag",
            badge: "Pursuit",
            tagline: "Fluid horizontal & diagonal tracking",
            instructions: "Follow the gliding luminous orb smoothly with your eyes and tap anywhere when it flashes bright amber.",
            category: .visualGame,
            isProOnly: false,
            isGuestFree: false,
            defaultDurationSeconds: 45,
            maxDurationSeconds: 180,
            symbolName: "waveform.path",
            accent: .violet,
            supportsDichoptic: false
        ),
        GameSpec(
            id: "tile",
            dbMode: "tile",
            name: "Dynamic Tile Scan",
            shortName: "Tile Scan",
            badge: "Scanning",
            tagline: "Fast pattern recognition & visual search",
            instructions: "Scan the crisp 4×4 geometric grid and tap the single tile rotated differently from the rest.",
            category: .visualGame,
            isProOnly: false,
            isGuestFree: false,
            defaultDurationSeconds: 45,
            maxDurationSeconds: 180,
            symbolName: "square.grid.3x3.fill",
            accent: .amber,
            supportsDichoptic: false
        ),
        GameSpec(
            id: "depth_3d",
            dbMode: "depth_3d",
            name: "3D Depth & Focus Shift",
            shortName: "3D Depth",
            badge: "Depth",
            tagline: "Smooth near-to-far visual transition drill",
            instructions: "Track the smoothly breathing depth ring and tap the instant it aligns with the emerald target halo.",
            category: .visualGame,
            isProOnly: false,
            isGuestFree: false,
            defaultDurationSeconds: 45,
            maxDurationSeconds: 180,
            symbolName: "circle.circle",
            accent: .sky,
            supportsDichoptic: true
        ),
        GameSpec(
            id: "flash_memory",
            dbMode: "flash_memory",
            name: "Flash Visual Memory",
            shortName: "Flash Memory",
            badge: "Recall",
            tagline: "Brief visual snapshot & spatial recall",
            instructions: "Observe the brief illuminated tile flash carefully, then tap the matching positions from memory.",
            category: .visualGame,
            isProOnly: false,
            isGuestFree: false,
            defaultDurationSeconds: 60,
            maxDurationSeconds: 180,
            symbolName: "bolt.square.fill",
            accent: .rose,
            supportsDichoptic: false
        ),
        GameSpec(
            id: "mot_skills",
            dbMode: "mot_skills",
            name: "Multiple Object Tracking",
            shortName: "MOT Skills",
            badge: "Tracking",
            tagline: "Simultaneous dynamic target tracking",
            instructions: "Memorize the emerald glowing orbs before they blend in and glide across the arena, then tap them when motion stops.",
            category: .visualGame,
            isProOnly: false,
            isGuestFree: false,
            defaultDurationSeconds: 60,
            maxDurationSeconds: 180,
            symbolName: "circle.grid.2x2.fill",
            accent: .indigo,
            supportsDichoptic: false
        ),
        GameSpec(
            id: "infinity_track",
            dbMode: "zigzag",
            name: "Figure-8 Infinity Flow",
            shortName: "Infinity 8",
            badge: "Eye Yoga",
            tagline: "Fluid lemniscate smooth ocular pursuit",
            instructions: "Keep your head steady and trace the luminous orb smoothly along the figure-8 loop. Tap as it glides through center.",
            category: .visualGame,
            isProOnly: false,
            isGuestFree: false,
            defaultDurationSeconds: 45,
            maxDurationSeconds: 180,
            symbolName: "infinity",
            accent: .teal,
            supportsDichoptic: false
        ),
        GameSpec(
            id: "clock_sweep",
            dbMode: "teleportation",
            name: "12-Point Clock Sweep",
            shortName: "Clock Sweep",
            badge: "Directional",
            tagline: "Full-compass 360° directional eye jumps",
            instructions: "Keep your head centered and move only your eyes. Tap each glowing clock point around the 12-hour dial.",
            category: .visualGame,
            isProOnly: false,
            isGuestFree: false,
            defaultDurationSeconds: 45,
            maxDurationSeconds: 180,
            symbolName: "clock.fill",
            accent: .sky,
            supportsDichoptic: false
        ),
        GameSpec(
            id: "focus_pulse",
            dbMode: "depth_3d",
            name: "Contrast Rhythm Pulse",
            shortName: "Contrast Pulse",
            badge: "Contrast",
            tagline: "Subtle luminance & clarity detection",
            instructions: "Watch the softly pulsing constellation and tap the single orb that sharpens to bright emerald-white clarity.",
            category: .visualGame,
            isProOnly: false,
            isGuestFree: false,
            defaultDurationSeconds: 45,
            maxDurationSeconds: 180,
            symbolName: "sun.max.circle.fill",
            accent: .violet,
            supportsDichoptic: false
        ),
        GameSpec(
            id: "reflex_catcher",
            dbMode: "mot_skills",
            name: "Falling Star Reflex",
            shortName: "Falling Stars",
            badge: "Reflex",
            tagline: "Vertical smooth pursuit & rapid reflexes",
            instructions: "Follow the luminous falling stars gliding across four lanes and tap each emerald star before it exits. Avoid muted decoys.",
            category: .visualGame,
            isProOnly: false,
            isGuestFree: false,
            defaultDurationSeconds: 45,
            maxDurationSeconds: 180,
            symbolName: "sparkles",
            accent: .amber,
            supportsDichoptic: false
        ),
        GameSpec(
            id: "mirror_match",
            dbMode: "tile",
            name: "Rapid Mirror Match",
            shortName: "Mirror Match",
            badge: "Symmetry",
            tagline: "Spatial symmetry & fast visual processing",
            instructions: "Compare the left 3×3 star pattern and quickly tap which candidate grid is its exact left-to-right mirror reflection.",
            category: .visualGame,
            isProOnly: false,
            isGuestFree: false,
            defaultDurationSeconds: 45,
            maxDurationSeconds: 180,
            symbolName: "arrow.left.and.right.righttriangle.left.righttriangle.right.fill",
            accent: .rose,
            supportsDichoptic: false
        ),

        // ====================================================================
        // PRO EXCLUSIVE CORE DYNAMIC GAMES (4)
        // ====================================================================
        GameSpec(
            id: "stroop_reflex",
            dbMode: "flash_memory",
            name: "Color-Word Reflex",
            shortName: "Color-Word",
            badge: "Pro Cognitive",
            tagline: "Visual-cognitive filtering & rapid speed",
            instructions: "Ignore what the word spells — rapidly tap the button matching the INK COLOR of the displayed word.",
            category: .visualGame,
            isProOnly: true,
            isGuestFree: false,
            defaultDurationSeconds: 45,
            maxDurationSeconds: 180,
            symbolName: "brain.head.profile",
            accent: .amber,
            supportsDichoptic: false
        ),
        GameSpec(
            id: "dichoptic_chase",
            dbMode: "depth_3d",
            name: "Dichoptic Orbit Chase",
            shortName: "Dichoptic Orbit",
            badge: "Pro Binocular",
            tagline: "Dual-channel crimson/cyan eye-teaming",
            instructions: "Track both counter-rotating crimson and cyan orbs and tap smoothly when they merge inside the center fusion ring.",
            category: .visualGame,
            isProOnly: true,
            isGuestFree: false,
            defaultDurationSeconds: 45,
            maxDurationSeconds: 180,
            symbolName: "atom",
            accent: .cyan,
            supportsDichoptic: true
        ),
        GameSpec(
            id: "peripheral_dual",
            dbMode: "peripheral",
            name: "Split-Field Dual Focus",
            shortName: "Split-Field",
            badge: "Pro Split-Field",
            tagline: "Central numeric cue + outer-ring agility",
            instructions: "Watch the center number. Tap the lit outer orb ONLY when the center number is EVEN. Skip odd numbers.",
            category: .visualGame,
            isProOnly: true,
            isGuestFree: false,
            defaultDurationSeconds: 45,
            maxDurationSeconds: 180,
            symbolName: "viewfinder.circle.fill",
            accent: .violet,
            supportsDichoptic: false
        ),
        GameSpec(
            id: "quantum_sequence",
            dbMode: "tile",
            name: "Rapid Sequence Matrix",
            shortName: "Sequence 1–9",
            badge: "Pro Saccades",
            tagline: "High-speed Schulte 1→9 saccadic sweep",
            instructions: "Keep your head relaxed and sweep the scattered 3×3 matrix by tapping numbers 1 through 9 in strict ascending order.",
            category: .visualGame,
            isProOnly: true,
            isGuestFree: false,
            defaultDurationSeconds: 60,
            maxDurationSeconds: 180,
            symbolName: "number.square.fill",
            accent: .emerald,
            supportsDichoptic: false
        ),

        // ====================================================================
        // COLOR VISION & COLOR BLINDNESS SUITE (2 Free + 3 Pro)
        // ====================================================================
        GameSpec(
            id: "ishihara_plate",
            dbMode: "tile",
            name: "Chromatic Dot Plate",
            shortName: "Dot Plates",
            badge: "Red-Green & Tritan",
            tagline: "Ishihara-inspired chromatic dot mosaics",
            instructions: "Relax your gaze on the circular dot mosaic and tap the numeral formed by the contrasting colored dots.",
            category: .colorVision,
            isProOnly: false,
            isGuestFree: false,
            defaultDurationSeconds: 60,
            maxDurationSeconds: 180,
            symbolName: "circle.hexagongrid.fill",
            accent: .rose,
            supportsDichoptic: false
        ),
        GameSpec(
            id: "hue_odd_one",
            dbMode: "tile",
            name: "Subtle Hue Finder",
            shortName: "Hue Finder",
            badge: "Hue Contrast",
            tagline: "Progressive color-contrast discrimination",
            instructions: "Scan the smooth chromatic tile grid and tap the single tile whose hue subtly shifts along the confusion axis.",
            category: .colorVision,
            isProOnly: false,
            isGuestFree: false,
            defaultDurationSeconds: 45,
            maxDurationSeconds: 180,
            symbolName: "swatchpalette.fill",
            accent: .teal,
            supportsDichoptic: false
        ),
        GameSpec(
            id: "spectrum_sort",
            dbMode: "flash_memory",
            name: "Chromatic Gradient Sort",
            shortName: "Gradient Sort",
            badge: "Pro Hue Order",
            tagline: "Farnsworth-inspired fine hue ordering",
            instructions: "Tap any two unlocked color swatches to swap them until the gradient transitions smoothly from left anchor to right anchor.",
            category: .colorVision,
            isProOnly: true,
            isGuestFree: false,
            defaultDurationSeconds: 60,
            maxDurationSeconds: 180,
            symbolName: "slider.horizontal.below.square.filled.and.square",
            accent: .amber,
            supportsDichoptic: false
        ),
        GameSpec(
            id: "tritan_pulse",
            dbMode: "peripheral",
            name: "Blue-Yellow Tritan Radar",
            shortName: "Tritan Radar",
            badge: "Pro Tritan",
            tagline: "Blue-yellow & violet-teal chromatic radar",
            instructions: "Keep your gaze softly on the center prism and tap the outer orb shifting along the blue-yellow chromatic axis.",
            category: .colorVision,
            isProOnly: true,
            isGuestFree: false,
            defaultDurationSeconds: 45,
            maxDurationSeconds: 180,
            symbolName: "paintpalette.fill",
            accent: .sky,
            supportsDichoptic: false
        ),
        GameSpec(
            id: "camo_shapes",
            dbMode: "mot_skills",
            name: "Chromatic Camouflage Hunt",
            shortName: "Camo Hunt",
            badge: "Pro Contrast",
            tagline: "Figure-ground chromatic shape separation",
            instructions: "Read the prompt above the mosaic and rapidly tap the matching colored shape hidden among similar-brightness decoys.",
            category: .colorVision,
            isProOnly: true,
            isGuestFree: false,
            defaultDurationSeconds: 45,
            maxDurationSeconds: 180,
            symbolName: "diamond.fill",
            accent: .indigo,
            supportsDichoptic: false
        ),

        // ====================================================================
        // CALM SCREEN RECOVERY (2 Ergonomics Drills — Max 5 min per AGENTS.md)
        // ====================================================================
        GameSpec(
            id: "squeeze_blink",
            dbMode: "squeeze_blink",
            name: "Squeeze-Blink Coach",
            shortName: "Squeeze-Blink",
            badge: "Blink Habit",
            tagline: "Voice-guided complete blink cadence",
            instructions: "Follow the calm voice and singing-bowl cues: Close gently → Hold soft squeeze → Relax → Open softly.",
            category: .ergonomics,
            isProOnly: false,
            isGuestFree: false,
            defaultDurationSeconds: 60,
            maxDurationSeconds: 300,
            symbolName: "eye.fill",
            accent: .teal,
            supportsDichoptic: false
        ),
        GameSpec(
            id: "focus_20_20_20",
            dbMode: "focus_20_20_20",
            name: "20-20-20 Focus Reset",
            shortName: "20-20-20",
            badge: "Far Gaze",
            tagline: "20 seconds looking 20+ feet away",
            instructions: "Shift your gaze to an object at least 20 feet away, soften your shoulders, and blink naturally until the chime.",
            category: .ergonomics,
            isProOnly: false,
            isGuestFree: false,
            defaultDurationSeconds: 20,
            maxDurationSeconds: 300,
            symbolName: "sun.horizon.fill",
            accent: .emerald,
            supportsDichoptic: false
        ),
    ]
}

// MARK: - Telemetry, Comfort Logs & Weekly Plan Models

struct TrainingSessionRecord: Identifiable, Codable {
    let id: UUID
    let modeID: String
    let title: String
    let durationSeconds: Int
    let score: Int
    let accuracyPct: Double?
    let avgReactionMs: Int?
    let blinkCount: Int?
    let avgViewingDistanceCm: Double?
    let completedAt: Date
}

struct ComfortLogEntry: Identifiable, Codable {
    let id: UUID
    let dateKey: String // YYYY-MM-DD
    var eyeStrainScore: Int // 1...10
    var drynessScore: Int   // 1...10
    var screenHours: Double // 0...16
    var notes: String
    var updatedAt: Date
}

enum WeekdaySlot: String, CaseIterable, Identifiable, Codable {
    case mon = "Mon"
    case tue = "Tue"
    case wed = "Wed"
    case thu = "Thu"
    case fri = "Fri"
    case sat = "Sat"
    case sun = "Sun"

    var id: String { rawValue }

    var fullName: String {
        switch self {
        case .mon: return "Monday"
        case .tue: return "Tuesday"
        case .wed: return "Wednesday"
        case .thu: return "Thursday"
        case .fri: return "Friday"
        case .sat: return "Saturday"
        case .sun: return "Sunday"
        }
    }

    static var today: WeekdaySlot {
        let wd = Calendar.current.component(.weekday, from: Date())
        switch wd {
        case 2: return .mon
        case 3: return .tue
        case 4: return .wed
        case 5: return .thu
        case 6: return .fri
        case 7: return .sat
        default: return .sun
        }
    }
}

// MARK: - Details of Vision: Interactive Eye Anatomy & Research Papers

struct EyeAnatomyPart: Identifiable {
    let id: String
    let name: String
    let roleTag: String
    let summary: String
    let wellnessTip: String
    let symbol: String
    let accent: Color

    static let allParts: [EyeAnatomyPart] = [
        EyeAnatomyPart(
            id: "tear_film",
            name: "Tear Film & Meibomian Glands",
            roleTag: "Surface Hydration",
            summary: "A 3-layer protective film (lipid, aqueous, mucin) keeps the front surface optically smooth and comfortable.",
            wellnessTip: "Screen focus cuts blink rate by ~60%. Practice Squeeze-Blink Coach to restore full lid closure.",
            symbol: "drop.fill",
            accent: TSTheme.cyan
        ),
        EyeAnatomyPart(
            id: "cornea",
            name: "Cornea",
            roleTag: "Primary Refraction",
            summary: "The crystal-clear curved dome providing roughly two-thirds of the eye's total focusing power.",
            wellnessTip: "Clean tear coverage across the cornea keeps text sharp without squinting.",
            symbol: "circle.dashed",
            accent: TSTheme.emerald
        ),
        EyeAnatomyPart(
            id: "iris",
            name: "Iris & Pupil",
            roleTag: "Light Aperture",
            summary: "Smooth muscles automatically adjust pupil diameter for screen brightness, glare, and near focus.",
            wellnessTip: "Match screen brightness to ambient room light to prevent unnecessary pupil fatigue.",
            symbol: "camera.aperture",
            accent: TSTheme.teal
        ),
        EyeAnatomyPart(
            id: "lens",
            name: "Crystalline Lens & Ciliary Muscle",
            roleTag: "Near–Far Accommodation",
            summary: "The ciliary muscle flexes to curve the lens for close screens and relaxes when gazing 20+ feet away.",
            wellnessTip: "Use the 20-20-20 Focus Reset every 20 minutes so the ciliary muscle releases near-focus tension.",
            symbol: "oval.portrait.fill",
            accent: TSTheme.amber
        ),
        EyeAnatomyPart(
            id: "retina",
            name: "Retina, Fovea & Cone Photoreceptors",
            roleTag: "Sharp Detail & Color",
            summary: "L, M, and S cones in the central fovea encode red-green and blue-yellow chromatic detail at high acuity.",
            wellnessTip: "Chromatic Dot Plates and Subtle Hue Finder exercise relaxed color-contrast awareness.",
            symbol: "circle.hexagongrid.fill",
            accent: TSTheme.rose
        ),
        EyeAnatomyPart(
            id: "muscles",
            name: "Six Extraocular Muscles",
            roleTag: "Saccades & Smooth Pursuit",
            summary: "Six paired muscles steer both eyes in exact synchrony during reading jumps and smooth pursuit.",
            wellnessTip: "Figure-8 Infinity Flow and 12-Point Clock Sweep guide balanced, tension-free ocular mobility.",
            symbol: "infinity",
            accent: TSTheme.violet
        ),
        EyeAnatomyPart(
            id: "optic_nerve",
            name: "Optic Nerve & Visual Cortex",
            roleTag: "Processing Speed",
            summary: "Over one million nerve fibers carry visual signals to the brain for spatial attention and reaction speed.",
            wellnessTip: "Multiple Object Tracking and Flash Memory train brisk visual processing and spatial recall.",
            symbol: "brain.head.profile",
            accent: TSTheme.indigo
        ),
    ]
}

struct VisionArticleItem: Identifiable {
    let id: String
    let category: String
    let title: String
    let summary: String
    let keyTakeaways: [String]
    let citation: String
    let year: String
    let isProOnly: Bool

    static let categories = ["All", "Ergonomics", "Blink Science", "Anatomy", "Color Vision", "Research"]

    static let starterLibrary: [VisionArticleItem] = [
        VisionArticleItem(
            id: "20-20-20",
            category: "Ergonomics",
            title: "How the 20-20-20 Rule Relaxes Your Focusing Muscle",
            summary: "Scheduled 20-second far-gaze breaks at 20+ feet reduce sustained accommodative effort and subjective digital eye strain during continuous computer work.",
            keyTakeaways: [
                "Relaxes ciliary muscle contraction built up during near screen focus.",
                "Pairing far gaze with 3–5 relaxed blinks refreshes the tear film simultaneously.",
                "Consistent short micro-breaks outperform rare long breaks for end-of-day comfort."
            ],
            citation: "Talens-Estarelles et al., Contact Lens & Anterior Eye",
            year: "2023",
            isProOnly: false
        ),
        VisionArticleItem(
            id: "complete-blinking",
            category: "Blink Science",
            title: "Complete vs. Partial Blinking & Tear Film Stability",
            summary: "Intense screen concentration lowers blink frequency from ~15–20/min to 5–7/min and dramatically increases incomplete lid closures.",
            keyTakeaways: [
                "Partial blinks fail to express meibomian oils needed to slow tear evaporation.",
                "Guided squeeze-blink intervals restore full upper-to-lower lid contact.",
                "Positioning screens slightly below eye level reduces exposed corneal surface area."
            ],
            citation: "Portello, Rosenfield & Chu, Optometry & Vision Science",
            year: "2013",
            isProOnly: false
        ),
        VisionArticleItem(
            id: "digital-eye-strain-review",
            category: "Ergonomics",
            title: "Digital Eye Strain: Viewing Distance, Glare & Posture",
            summary: "Holding smartphones closer than 35–40 cm increases both accommodative demand and convergence workload across multi-hour sessions.",
            keyTakeaways: [
                "Comfortable phone distance is roughly 40–50 cm (16–20 inches).",
                "On-device ARKit distance coaching provides real-time ergonomic feedback without storing video.",
                "Higher ambient lighting with glare-free positioning improves subjective reading comfort."
            ],
            citation: "Sheppard & Wolffsohn, BMJ Open Ophthalmology",
            year: "2018",
            isProOnly: false
        ),
        VisionArticleItem(
            id: "extraocular-anatomy",
            category: "Anatomy",
            title: "Six Extraocular Muscles: Saccades vs. Smooth Pursuit",
            summary: "Rapid point-to-point saccades and slow continuous pursuit recruit distinct neural circuits and balanced agonistic muscle pairs.",
            keyTakeaways: [
                "Saccades shift gaze rapidly between targets in 30–80 milliseconds.",
                "Smooth pursuit tracks gliding objects without jerky catch-up jumps.",
                "Alternating saccade drills with figure-8 eye yoga supports comfortable ocular mobility."
            ],
            citation: "NEI / NIH Ocular Motor Physiology Reference",
            year: "2022",
            isProOnly: false
        ),
        VisionArticleItem(
            id: "color-vision-axes",
            category: "Color Vision",
            title: "Trichromatic Cones & Protan, Deutan & Tritan Axes",
            summary: "Human color discrimination relies on L (long), M (medium), and S (short) cone comparisons across red-green and blue-yellow opponent channels.",
            keyTakeaways: [
                "Protan and Deutan variations affect red-green luminance and hue separation.",
                "Tritan variations involve subtle blue-yellow and violet-teal contrast.",
                "Chromatic contrast drills are wellness awareness tools—not clinical color-blindness diagnoses."
            ],
            citation: "Birch, Journal of the Optical Society of America A",
            year: "2012",
            isProOnly: false
        ),
        VisionArticleItem(
            id: "mot-perceptual-learning",
            category: "Research",
            title: "Multiple Object Tracking & Dynamic Visual Attention",
            summary: "Structured 3D and 2D multiple-object tracking trains distributed spatial attention, gaze stability, and rapid visual processing speed.",
            keyTakeaways: [
                "Tracking 3+ simultaneous targets strengthens peripheral-to-central gaze coordination.",
                "Progressive speed scaling sustains engagement without visual overload.",
                "Short 3-minute daily sessions build measurable reaction-speed consistency."
            ],
            citation: "Faubert & Sidebottom, Journal of Vision",
            year: "2012",
            isProOnly: true
        ),
        VisionArticleItem(
            id: "stroop-visual-agility",
            category: "Research",
            title: "Visual-Cognitive Stroop Filtering Under Speed",
            summary: "Separating ink color from lexical word interference engages executive visual attention alongside rapid saccadic selection.",
            keyTakeaways: [
                "Strengthens selective visual focus when screens are visually cluttered.",
                "Pairs naturally with calm breathing and periodic blink resets."
            ],
            citation: "MacLeod, Psychological Bulletin — Stroop Effect Synthesis",
            year: "2015",
            isProOnly: true
        ),
        VisionArticleItem(
            id: "binocular-fusion-comfort",
            category: "Research",
            title: "Binocular Teaming, Vergence Agility & Near Endurance",
            summary: "Coordinating both eyes smoothly across near-to-far transitions supports visual comfort during prolonged reading and digital workflows.",
            keyTakeaways: [
                "Vergence and accommodation work together as a linked near-triad reflex.",
                "Gentle depth-pulsing and dual-orbit tracking drills reinforce relaxed binocular timing."
            ],
            citation: "Scheiman et al., Optometry & Vision Science",
            year: "2020",
            isProOnly: true
        ),
    ]
}

struct ProComparisonItem: Identifiable {
    let id = UUID()
    let feature: String
    let freeValue: String
    let proValue: String

    static let rows: [ProComparisonItem] = [
        ProComparisonItem(feature: "Dynamic Vision Games", freeValue: "12 Core", proValue: "12 Core + 4 Pro"),
        ProComparisonItem(feature: "Color Blindness & Hue Suite", freeValue: "2 Starter", proValue: "All 5 (+ Tritan & Sort)"),
        ProComparisonItem(feature: "Guided Coaching Recordings", freeValue: "Locked", proValue: "All 3 Workshops"),
        ProComparisonItem(feature: "In-App Vision Science Videos", freeValue: "4 Lessons", proValue: "All 6 (+ Pro Binocular)"),
        ProComparisonItem(feature: "Speed & Reflex Presets", freeValue: "Up to 1.35×", proValue: "Pro Reflex 1.7×"),
        ProComparisonItem(feature: "Weekly Vision Plan Builder", freeValue: "Free Drills", proValue: "Full + Pro Drills"),
        ProComparisonItem(feature: "Details of Vision Research", freeValue: "5 Guides", proValue: "Full Pro Library"),
        ProComparisonItem(feature: "On-Device ARKit Coach", freeValue: "Included", proValue: "Included (Zero Video)"),
    ]
}

struct ProPlanOption: Identifiable {
    let id: String // matches StoreKit productID
    let name: String
    let badge: String?
    let fallbackPrice: String
    let cadence: String
    let sublabel: String
    let isPopular: Bool
    let highlights: [String]

    static let tiers: [ProPlanOption] = [
        ProPlanOption(
            id: AppConfig.productQuarterly,
            name: "Pro Quarterly",
            badge: nil,
            fallbackPrice: "$14.99",
            cadence: "/ 3 months",
            sublabel: "~$5.00/mo · Flexible seasonal access",
            isPopular: false,
            highlights: [
                "All 7 Pro-exclusive dynamic & color-contrast drills",
                "Full Details of Vision research library & Pro videos",
                "All 3 guided coaching audio recordings",
                "Pro Reflex (1.7×) elite training speed",
            ]
        ),
        ProPlanOption(
            id: AppConfig.productYearly,
            name: "Pro Yearly",
            badge: "MOST POPULAR · SAVE 33%",
            fallbackPrice: "$39.99",
            cadence: "/ year",
            sublabel: "~$3.33/mo · Billed annually via Apple",
            isPopular: true,
            highlights: [
                "Everything in Pro Quarterly for 12 full months",
                "Full 7-day Weekly Plan templates with Pro drills",
                "Complete Chromatic Gradient & Tritan color suite",
                "Cross-device cloud sync across iOS & Web",
            ]
        ),
        ProPlanOption(
            id: AppConfig.productLifetime,
            name: "Pro Lifetime",
            badge: "BEST LONG-TERM VALUE",
            fallbackPrice: "$49.99",
            cadence: "one-time",
            sublabel: "Pay once · Permanent Pro access forever",
            isPopular: false,
            highlights: [
                "Permanent unlock — zero recurring renewals",
                "All current & future Pro vision & color drills",
                "Lifetime access to coaching recordings & videos",
                "Unified sync across iPhone, iPad & Web",
            ]
        ),
    ]
}

struct CoachingRecordingItem: Identifiable {
    let id: String
    let title: String
    let durationLabel: String
    let category: String
    let summary: String
    let scriptSteps: [String]

    static let library: [CoachingRecordingItem] = [
        CoachingRecordingItem(
            id: "rec-fatigue-reset",
            title: "5-Minute Deep Eye-Fatigue Reset",
            durationLabel: "5:00",
            category: "Ergonomics Audio",
            summary: "Calm voice-paced far-gaze, shoulder release, and gentle eyelid rest designed for post-meeting screen recovery.",
            scriptSteps: [
                "Sit back comfortably from your screen, drop your shoulders, and take a slow deep breath in through your nose.",
                "Let your gaze drift past your device to an object at least twenty feet away. Notice the soft edges without squinting.",
                "Now close your eyes gently and let your eyelids feel warm and completely relaxed for five calm breaths.",
                "Slowly open your eyes, blink three full relaxed blinks, and notice how much lighter your focus feels."
            ]
        ),
        CoachingRecordingItem(
            id: "rec-blink-mechanics",
            title: "Complete Blink Mechanics & Tear-Film Workshop",
            durationLabel: "8:20",
            category: "Blink Science Audio",
            summary: "Step-by-step coaching walkthrough on replacing partial screen blinks with relaxed, complete lid closure habits.",
            scriptSteps: [
                "During intense screen focus, most blinks stop halfway down, leaving the lower cornea exposed to dry air.",
                "Close your eyes smoothly until upper and lower lashes meet gently. Pause for two calm seconds.",
                "Add a feather-light squeeze to support natural tear-oil spread, then relax your lids completely.",
                "Open your eyes softly and repeat this relaxed cadence whenever you switch tasks or finish a meeting."
            ]
        ),
        CoachingRecordingItem(
            id: "rec-color-ergonomics",
            title: "Screen Contrast, Lighting & Workspace Setup",
            durationLabel: "11:45",
            category: "Workspace Audio",
            summary: "Practical guide to ambient desk lighting, monitor distance ergonomics, and high-clarity color setups for all-day comfort.",
            scriptSteps: [
                "Position your primary screen roughly an arm's length away, with the top edge slightly below eye level.",
                "Balance your screen brightness to match the wall behind it—never let your display feel like a bright lamp in a dark room.",
                "Tilt monitors slightly to eliminate overhead ceiling glare and keep text contrast crisp and effortless to scan.",
                "Pair comfortable posture with a 3-minute TherapiStrain eye yoga reset every afternoon."
            ]
        ),
    ]
}

struct VisionVideoChapter: Identifiable {
    let id = UUID()
    let heading: String
    let caption: String
}

struct VisionVideoLesson: Identifiable {
    let id: String
    let title: String
    let category: String
    let durationLabel: String
    let isProOnly: Bool
    let accent: Color
    let summary: String
    let chapters: [VisionVideoChapter]

    static let library: [VisionVideoLesson] = [
        VisionVideoLesson(
            id: "light_journey",
            title: "How Light Enters the Eye & Forms Vision",
            category: "Eye Anatomy",
            durationLabel: "0:36",
            isProOnly: false,
            accent: TSTheme.cyan,
            summary: "Watch incoming light rays bend through the cornea and crystalline lens onto the fovea and travel along the optic nerve.",
            chapters: [
                VisionVideoChapter(heading: "1. Cornea & Pupil Entry", caption: "Incoming light passes through the crystal-clear cornea, which provides about 70% of the eye's focusing bend."),
                VisionVideoChapter(heading: "2. Crystalline Lens Fine-Focus", caption: "Behind the iris, the flexible crystalline lens fine-tunes light rays so they converge accurately."),
                VisionVideoChapter(heading: "3. Retina & Fovea Projection", caption: "Focused light lands on the macula and fovea, activating millions of light-sensing rod and cone cells."),
                VisionVideoChapter(heading: "4. Optic Nerve to Visual Cortex", caption: "Photoreceptors convert light into rapid neural signals traveling along 1.2 million optic nerve fibers to the brain."),
            ]
        ),
        VisionVideoLesson(
            id: "ciliary_20_20_20",
            title: "How the 20-20-20 Rule Relaxes Focus",
            category: "Ergonomics",
            durationLabel: "0:32",
            isProOnly: false,
            accent: TSTheme.emerald,
            summary: "See how near screens keep your ciliary muscle contracted and how gazing 20+ feet away releases accommodative fatigue.",
            chapters: [
                VisionVideoChapter(heading: "1. Prolonged Near Screen Focus", caption: "Looking closely at phones or laptops keeps the internal ciliary muscle continuously contracted."),
                VisionVideoChapter(heading: "2. Accommodative Fatigue Builds", caption: "Hours of uninterrupted near focus create tired, heavy eyes and sluggish distance refocusing."),
                VisionVideoChapter(heading: "3. Shift Gaze 20+ Feet Away", caption: "Looking at a distant object relaxes the ciliary ring, allowing the crystalline lens to gently flatten."),
                VisionVideoChapter(heading: "4. Reset Complete in 20 Seconds", caption: "A 20-second far-gaze break every 20 minutes restores visual comfort across heavy screen days."),
            ]
        ),
        VisionVideoLesson(
            id: "tear_film_blink",
            title: "The 3-Layer Tear Film & Complete Blinking",
            category: "Blink Science",
            durationLabel: "0:32",
            isProOnly: false,
            accent: TSTheme.teal,
            summary: "Visual walkthrough comparing incomplete screen blinks versus full squeeze-blinks spreading protective oils across the cornea.",
            chapters: [
                VisionVideoChapter(heading: "1. Three Microscopic Tear Layers", caption: "Your cornea stays smooth thanks to inner mucin, middle aqueous moisture, and an outer lipid oil seal."),
                VisionVideoChapter(heading: "2. Partial Screen Blinking", caption: "Screen focus drops blink frequency by half and causes partial blinks that leave the lower cornea dry."),
                VisionVideoChapter(heading: "3. Gentle Complete Squeeze-Blink", caption: "Full upper-to-lower lid closure expresses protective meibomian oils evenly across the ocular surface."),
                VisionVideoChapter(heading: "4. Restored Optical Clarity", caption: "A fresh, even tear film lowers glare scatter and improves end-of-day screen comfort."),
            ]
        ),
        VisionVideoLesson(
            id: "extraocular_motion",
            title: "6 Extraocular Muscles: Saccades & Pursuit",
            category: "Eye Movement",
            durationLabel: "0:36",
            isProOnly: false,
            accent: TSTheme.violet,
            summary: "Observe how your four rectus and two oblique muscles coordinate smooth pursuit tracking and crisp saccadic jumps.",
            chapters: [
                VisionVideoChapter(heading: "1. Six Precision Steering Muscles", caption: "Four rectus and two oblique muscles work in balanced agonist-antagonist pairs to steer each eye."),
                VisionVideoChapter(heading: "2. Smooth Pursuit Tracking", caption: "During Zig-Zag and Infinity Flow, both eyes glide continuously to keep moving targets locked on the fovea."),
                VisionVideoChapter(heading: "3. High-Speed Saccadic Jumps", caption: "Teleportation and Clock Sweep exercise rapid ballistic gaze shifts across your full visual field."),
                VisionVideoChapter(heading: "4. Balanced Ocular Mobility", caption: "Short daily eye yoga movements relieve the stiff tunnel-gaze posture of multi-hour monitor work."),
            ]
        ),
        VisionVideoLesson(
            id: "color_cones",
            title: "L, M & S Cones: Protan, Deutan & Tritan Axes",
            category: "Pro Color Science",
            durationLabel: "0:36",
            isProOnly: true,
            accent: TSTheme.amber,
            summary: "Explore how red, green, and blue cone receptors compare wavelengths across classic color-contrast axes.",
            chapters: [
                VisionVideoChapter(heading: "1. Trichromatic Cone Mosaic", caption: "Long (L), Medium (M), and Short (S) cones in the central fovea encode millions of color shades."),
                VisionVideoChapter(heading: "2. Red–Green Opponent Channel", caption: "Protan and Deutan variations narrow separation between overlapping L and M wavelength responses."),
                VisionVideoChapter(heading: "3. Blue–Yellow Tritan Channel", caption: "S-cone sensitivity shapes subtle blue-yellow and violet-teal contrast across low-light displays."),
                VisionVideoChapter(heading: "4. Chromatic Contrast Practice", caption: "Dot plates, hue grids, and gradient sorting offer engaging wellness awareness—not clinical diagnosis."),
            ]
        ),
        VisionVideoLesson(
            id: "binocular_fusion",
            title: "Binocular Eye Teaming & Depth Fusion",
            category: "Pro Binocular",
            durationLabel: "0:36",
            isProOnly: true,
            accent: TSTheme.rose,
            summary: "See how left and right retinal images merge in the visual cortex during convergence, divergence, and dichoptic orbits.",
            chapters: [
                VisionVideoChapter(heading: "1. Dual-Eye Alignment", caption: "Comfortable single vision requires both eyes to aim at the exact same point in three-dimensional space."),
                VisionVideoChapter(heading: "2. Vergence Near-Far Transitions", caption: "Eyes smoothly turn slightly inward for near screens and relax outward for distant scenery."),
                VisionVideoChapter(heading: "3. Dichoptic Channel Separation", caption: "Tracking separate crimson and cyan orbits trains calm simultaneous dual-eye attention."),
                VisionVideoChapter(heading: "4. Sustainable Visual Endurance", caption: "Pairing binocular timing drills with 20-20-20 breaks promotes effortless all-day screen comfort."),
            ]
        ),
    ]
}

struct WeeklyPlanPresetTemplate: Identifiable {
    let id: String
    let name: String
    let tagline: String
    let accent: Color
    let days: [WeekdaySlot: [String]]

    static func templates(isPro: Bool) -> [WeeklyPlanPresetTemplate] {
        [
            WeeklyPlanPresetTemplate(
                id: "screen_comfort",
                name: "Heavy Screen Comfort",
                tagline: "Fatigue relief, figure-8 flow, blink cadence & 20-20-20 resets",
                accent: TSTheme.teal,
                days: [
                    .mon: ["infinity_track", "squeeze_blink", "focus_20_20_20"],
                    .tue: ["peripheral", "depth_3d", "squeeze_blink"],
                    .wed: ["focus_pulse", "zigzag", "focus_20_20_20"],
                    .thu: ["clock_sweep", "squeeze_blink", "focus_20_20_20"],
                    .fri: ["infinity_track", "tile", "squeeze_blink"],
                    .sat: ["squeeze_blink", "focus_20_20_20"],
                    .sun: [],
                ]
            ),
            WeeklyPlanPresetTemplate(
                id: "dynamic_agility",
                name: "Dynamic Agility & Reflex",
                tagline: "High-tempo saccades, clock sweeps, falling stars & mirror speed",
                accent: TSTheme.amber,
                days: [
                    .mon: ["teleportation", "clock_sweep", "reflex_catcher"],
                    .tue: ["zigzag", "mirror_match", "mot_skills"],
                    .wed: [isPro ? "stroop_reflex" : "flash_memory", "peripheral", "squeeze_blink"],
                    .thu: ["clock_sweep", "reflex_catcher", "depth_3d"],
                    .fri: [isPro ? "quantum_sequence" : "tile", "infinity_track", "teleportation"],
                    .sat: ["mot_skills", "squeeze_blink"],
                    .sun: [],
                ]
            ),
            WeeklyPlanPresetTemplate(
                id: "balanced_wellness",
                name: "Balanced 7-Day Plan",
                tagline: "Well-rounded mix of dynamic tracking, memory & blink comfort",
                accent: TSTheme.emerald,
                days: [
                    .mon: ["teleportation", "infinity_track", "squeeze_blink"],
                    .tue: ["peripheral", "tile", "focus_20_20_20"],
                    .wed: ["clock_sweep", "focus_pulse", "squeeze_blink"],
                    .thu: ["zigzag", "flash_memory", "focus_20_20_20"],
                    .fri: ["reflex_catcher", "mirror_match", "squeeze_blink"],
                    .sat: ["depth_3d", "mot_skills"],
                    .sun: [],
                ]
            ),
            WeeklyPlanPresetTemplate(
                id: "color_focus",
                name: "Color Contrast & Hue",
                tagline: "Chromatic dot plates, hue contrast & smooth tracking",
                accent: TSTheme.rose,
                days: [
                    .mon: ["ishihara_plate", "hue_odd_one", "squeeze_blink"],
                    .tue: [isPro ? "spectrum_sort" : "focus_pulse", "infinity_track"],
                    .wed: ["hue_odd_one", "clock_sweep", "focus_20_20_20"],
                    .thu: [isPro ? "tritan_pulse" : "ishihara_plate", "peripheral"],
                    .fri: [isPro ? "camo_shapes" : "mirror_match", "squeeze_blink"],
                    .sat: ["ishihara_plate", "focus_20_20_20"],
                    .sun: [],
                ]
            ),
        ]
    }
}
