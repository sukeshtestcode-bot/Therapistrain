import Foundation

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

enum WorkoutTab: String, CaseIterable, Identifiable {
    case regular = "Regular"
    case pro = "Pro"
    case color = "Color"
    case recovery = "Recovery"
    case favorites = "Favorites"

    var id: String { rawValue }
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
        case .gentle: return "Gentle (0.75x)"
        case .standard: return "Standard (1.0x)"
        case .agile: return "Agile (1.35x)"
        case .proReflex: return "Pro Reflex (1.7x)"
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

    static let catalog: [GameSpec] = [
        // Regular Dynamic Visual Games
        GameSpec(
            id: "teleportation",
            dbMode: "teleportation",
            name: "Teleportation Saccades",
            shortName: "Teleportation",
            badge: "Saccades",
            tagline: "Rapid target jumps across your field",
            instructions: "Keep your head steady and tap each glowing target the instant it appears.",
            category: .visualGame,
            isProOnly: false,
            isGuestFree: true,
            defaultDurationSeconds: 45,
            maxDurationSeconds: 180,
            symbolName: "scope"
        ),
        GameSpec(
            id: "reflex_catcher",
            dbMode: "teleportation",
            name: "Falling Star Reflex",
            shortName: "Falling Stars",
            badge: "Vertical Reflex",
            tagline: "Catch glowing emerald stars; skip decoys",
            instructions: "Tap glowing emerald stars as they glide downward and avoid muted decoy orbs.",
            category: .visualGame,
            isProOnly: false,
            isGuestFree: false,
            defaultDurationSeconds: 45,
            maxDurationSeconds: 180,
            symbolName: "sparkles"
        ),
        GameSpec(
            id: "zigzag",
            dbMode: "zigzag",
            name: "Zig-Zag Smooth Pursuit",
            shortName: "Zig-Zag",
            badge: "Pursuit",
            tagline: "Fluid pursuit tracking with pulse taps",
            instructions: "Follow the gliding orb with your eyes and tap gently whenever it pulses bright.",
            category: .visualGame,
            isProOnly: false,
            isGuestFree: false,
            defaultDurationSeconds: 45,
            maxDurationSeconds: 180,
            symbolName: "waveform.path"
        ),
        GameSpec(
            id: "peripheral",
            dbMode: "peripheral",
            name: "Peripheral Radar",
            shortName: "Peripheral",
            badge: "Wide Field",
            tagline: "Center anchor + edge target awareness",
            instructions: "Keep your gaze softly on the center anchor and tap glowing targets in your outer field.",
            category: .visualGame,
            isProOnly: false,
            isGuestFree: false,
            defaultDurationSeconds: 45,
            maxDurationSeconds: 180,
            symbolName: "dot.radiowaves.left.and.right"
        ),
        GameSpec(
            id: "depth_3d",
            dbMode: "depth_3d",
            name: "3D Depth Breathing",
            shortName: "Depth 3D",
            badge: "Vergence",
            tagline: "Near-far depth pulsing focus drill",
            instructions: "Track the expanding and contracting sphere and tap when it aligns with the halo ring.",
            category: .visualGame,
            isProOnly: false,
            isGuestFree: false,
            defaultDurationSeconds: 45,
            maxDurationSeconds: 180,
            symbolName: "circle.circle"
        ),
        GameSpec(
            id: "infinity_track",
            dbMode: "zigzag",
            name: "Infinity Figure-8 Flow",
            shortName: "Infinity 8",
            badge: "Eye Yoga",
            tagline: "Lemniscate smooth ocular mobility",
            instructions: "Follow the serene figure-eight flow smoothly and tap as the orb crosses center.",
            category: .visualGame,
            isProOnly: false,
            isGuestFree: false,
            defaultDurationSeconds: 45,
            maxDurationSeconds: 180,
            symbolName: "infinity"
        ),
        // Pro Dynamic Vision Drills
        GameSpec(
            id: "dichoptic_chase",
            dbMode: "depth_3d",
            name: "Dichoptic Orbit Chase",
            shortName: "Orbit Chase",
            badge: "Pro Binocular",
            tagline: "Dual-orb intersection fusion timing",
            instructions: "Track both crimson and cyan orbs and tap smoothly when they merge at center.",
            category: .visualGame,
            isProOnly: true,
            isGuestFree: false,
            defaultDurationSeconds: 60,
            maxDurationSeconds: 180,
            symbolName: "atom"
        ),
        GameSpec(
            id: "stroop_reflex",
            dbMode: "flash_memory",
            name: "Color-Word Reflex",
            shortName: "Stroop Reflex",
            badge: "Pro Cognitive",
            tagline: "Visual ink-color agility under speed",
            instructions: "Tap the ink color rather than the written word while keeping your gaze relaxed.",
            category: .visualGame,
            isProOnly: true,
            isGuestFree: false,
            defaultDurationSeconds: 60,
            maxDurationSeconds: 180,
            symbolName: "brain.head.profile"
        ),
        // Color Blindness / Chromatic Contrast Drills
        GameSpec(
            id: "ishihara_plate",
            dbMode: "tile",
            name: "Chromatic Dot Plate",
            shortName: "Dot Plates",
            badge: "Red-Green",
            tagline: "Ishihara-inspired dot contrast awareness",
            instructions: "Observe the dotted plate calmly and tap the matching contrast symbol.",
            category: .colorVision,
            isProOnly: false,
            isGuestFree: false,
            defaultDurationSeconds: 60,
            maxDurationSeconds: 180,
            symbolName: "circle.hexagongrid.fill"
        ),
        GameSpec(
            id: "tritan_pulse",
            dbMode: "peripheral",
            name: "Blue-Yellow Tritan Radar",
            shortName: "Tritan Radar",
            badge: "Pro Blue-Yellow",
            tagline: "Subtle blue-yellow chromatic shift radar",
            instructions: "Spot and tap the subtle blue-yellow chromatic pulse on the calm radar grid.",
            category: .colorVision,
            isProOnly: true,
            isGuestFree: false,
            defaultDurationSeconds: 60,
            maxDurationSeconds: 180,
            symbolName: "paintpalette.fill"
        ),
        // Calm Screen Recovery (Capped at 5 minutes max per AGENTS.md)
        GameSpec(
            id: "squeeze_blink",
            dbMode: "squeeze_blink",
            name: "Squeeze-Blink Coach",
            shortName: "Squeeze-Blink",
            badge: "Tear Comfort",
            tagline: "Voice-guided complete blink cadence",
            instructions: "Follow the calm voice and singing-bowl cues to close, gently squeeze, relax, and open your eyes.",
            category: .ergonomics,
            isProOnly: false,
            isGuestFree: false,
            defaultDurationSeconds: 60,
            maxDurationSeconds: 300,
            symbolName: "eye.fill"
        ),
        GameSpec(
            id: "focus_20_20_20",
            dbMode: "focus_20_20_20",
            name: "20-20-20 Focus Reset",
            shortName: "20-20-20",
            badge: "Far Gaze",
            tagline: "20 seconds looking 20+ feet away",
            instructions: "Shift your gaze to an object at least 20 feet away, soften your focus, and blink naturally.",
            category: .ergonomics,
            isProOnly: false,
            isGuestFree: false,
            defaultDurationSeconds: 20,
            maxDurationSeconds: 300,
            symbolName: "sun.horizon.fill"
        ),
    ]
}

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

struct VisionArticleItem: Identifiable {
    let id: String
    let category: String
    let title: String
    let summary: String
    let citation: String
    let isProOnly: Bool

    static let starterLibrary: [VisionArticleItem] = [
        VisionArticleItem(
            id: "20-20-20",
            category: "Ergonomics",
            title: "How the 20-20-20 Rule Relaxes Your Focusing Muscle",
            summary: "Shifting gaze 20+ feet away for 20 seconds relieves sustained near-work ciliary tension during heavy screen days.",
            citation: "Talens-Estarelles et al., Contact Lens & Anterior Eye (2023)",
            isProOnly: false
        ),
        VisionArticleItem(
            id: "complete-blinking",
            category: "Blink Science",
            title: "Complete vs. Partial Blinking & Tear Film Comfort",
            summary: "Screen focus drops blink frequency by up to 60% and increases incomplete blinks. Guided squeeze-blinks support meibomian lipid spread.",
            citation: "Portello, Rosenfield & Chu, Optometry & Vision Science (2013)",
            isProOnly: false
        ),
        VisionArticleItem(
            id: "eye-anatomy",
            category: "Eye Anatomy",
            title: "Cornea, Crystalline Lens, Retina & Extraocular Muscles",
            summary: "Six extraocular muscles coordinate smooth pursuit and rapid saccades while the fovea delivers high-acuity color detail.",
            citation: "NEI / NIH Ocular Anatomy Reference",
            isProOnly: false
        ),
        VisionArticleItem(
            id: "binocular-teaming",
            category: "Pro Research",
            title: "Binocular Eye Teaming & Multiple Object Tracking",
            summary: "Coordinated saccadic, pursuit, and vergence drills build dynamic visual attention and comfortable binocular endurance.",
            citation: "Faubert & Sidebottom, Journal of Vision (2012)",
            isProOnly: true
        ),
    ]
}
