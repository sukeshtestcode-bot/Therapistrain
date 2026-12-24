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
        ProComparisonItem(feature: "Regular Dynamic Vision Drills", freeValue: "12 Drills", proValue: "All 12 + 4 Pro Core"),
        ProComparisonItem(feature: "Color Vision / CVD Drills", freeValue: "2 Starter", proValue: "All 5 (incl. Tritan & Sort)"),
        ProComparisonItem(feature: "Speed Presets", freeValue: "Up to 1.35×", proValue: "Pro Reflex 1.7×"),
        ProComparisonItem(feature: "Weekly Therapy Plan Builder", freeValue: "Included", proValue: "Full + Pro Drills"),
        ProComparisonItem(feature: "Voice Coach & Spa Audio", freeValue: "Included", proValue: "Included"),
        ProComparisonItem(feature: "Details of Vision Research", freeValue: "5 Guides", proValue: "Full Pro Research Library"),
        ProComparisonItem(feature: "On-Device ARKit Coach", freeValue: "Included", proValue: "Included (Zero Video)"),
    ]
}
