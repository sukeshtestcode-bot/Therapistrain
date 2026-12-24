import type { GameMode } from './database.types';

export type PlayableMode =
  | GameMode
  | 'infinity_track'
  | 'clock_sweep'
  | 'focus_pulse'
  | 'reflex_catcher'
  | 'mirror_match'
  | 'stroop_reflex'
  | 'dichoptic_chase'
  | 'peripheral_dual'
  | 'quantum_sequence'
  | 'ishihara_plate'
  | 'hue_odd_one'
  | 'spectrum_sort'
  | 'tritan_pulse'
  | 'camo_shapes';

export interface GameSpec {
  mode: PlayableMode;
  /** Underlying PostgreSQL public.game_mode enum value for schema-safe persistence */
  dbMode: GameMode;
  name: string;
  shortName: string;
  category: 'visual_game' | 'ergonomics' | 'color_vision';
  isProOnly: boolean;
  tagline: string;
  description: string;
  instructions: string;
  defaultDurationSeconds: number;
  maxDurationSeconds: number;
  accentColor: string;
  badge: string;
  supportsDichoptic?: boolean;
}

export const GAME_SPECS: readonly GameSpec[] = [
  // ========================================================================
  // REGULAR VERSION (7 Visual Training Games + 2 Ergonomics Drills)
  // ========================================================================
  {
    mode: 'teleportation',
    dbMode: 'teleportation',
    name: 'Teleportation Saccades',
    shortName: 'Teleportation',
    category: 'visual_game',
    isProOnly: false,
    tagline: 'Rapid eye-jump agility & reaction speed',
    description:
      'Practice crisp saccadic eye jumps by spotting and tapping targets that teleport across the visual field.',
    instructions:
      'Keep your head still and move only your eyes. Tap or click each glowing target as quickly as you spot it.',
    defaultDurationSeconds: 45,
    maxDurationSeconds: 180,
    accentColor: 'emerald',
    badge: 'Saccades',
  },
  {
    mode: 'peripheral',
    dbMode: 'peripheral',
    name: 'Peripheral Awareness',
    shortName: 'Peripheral',
    category: 'visual_game',
    isProOnly: false,
    tagline: 'Expand outer-field attention while anchored',
    description:
      'Maintain relaxed central fixation while noticing and responding to subtle peripheral flashes around the ring.',
    instructions:
      'Keep your gaze softly on the center crosshair. Tap the quadrant where the outer ring pulse appears without shifting off center.',
    defaultDurationSeconds: 45,
    maxDurationSeconds: 180,
    accentColor: 'cyan',
    badge: 'Field Width',
  },
  {
    mode: 'zigzag',
    dbMode: 'zigzag',
    name: 'Zig-Zag Smooth Pursuit',
    shortName: 'Zig-Zag',
    category: 'visual_game',
    isProOnly: false,
    tagline: 'Fluid horizontal & diagonal tracking',
    description:
      'Follow a continuously gliding orb across smooth zig-zag paths to train fluid ocular tracking and visual endurance.',
    instructions:
      'Follow the glowing orb smoothly with your eyes. Tap the orb (or press Space) whenever it flashes bright amber.',
    defaultDurationSeconds: 45,
    maxDurationSeconds: 180,
    accentColor: 'violet',
    badge: 'Pursuit',
  },
  {
    mode: 'tile',
    dbMode: 'tile',
    name: 'Dynamic Tile Scan',
    shortName: 'Tile Scan',
    category: 'visual_game',
    isProOnly: false,
    tagline: 'Fast pattern recognition & visual search',
    description:
      'Scan a grid of geometric markers to isolate the one unique orientation before the round resets.',
    instructions:
      'Quickly scan the grid and select the single tile whose direction differs from the rest.',
    defaultDurationSeconds: 45,
    maxDurationSeconds: 180,
    accentColor: 'amber',
    badge: 'Scanning',
  },
  {
    mode: 'depth_3d',
    dbMode: 'depth_3d',
    name: '3D Depth & Focus Shift',
    shortName: '3D Depth',
    category: 'visual_game',
    isProOnly: false,
    tagline: 'Smooth near-to-far visual transition drill',
    description:
      'Track pulsing stereographic depth rings with optional red/cyan tinting to exercise smooth visual focusing transitions.',
    instructions:
      'Follow the expanding and receding depth ring. Tap when the ring aligns cleanly with the crisp emerald target ring.',
    defaultDurationSeconds: 45,
    maxDurationSeconds: 180,
    accentColor: 'sky',
    badge: 'Depth',
    supportsDichoptic: true,
  },
  {
    mode: 'flash_memory',
    dbMode: 'flash_memory',
    name: 'Flash Visual Memory',
    shortName: 'Flash Memory',
    category: 'visual_game',
    isProOnly: false,
    tagline: 'Brief visual snapshot & spatial recall',
    description:
      'Capture a brief tachistoscopic grid flash and recall the lit positions to sharpen visual processing speed.',
    instructions:
      'Watch the brief flash carefully, then tap the tiles that were illuminated to complete the pattern.',
    defaultDurationSeconds: 60,
    maxDurationSeconds: 180,
    accentColor: 'rose',
    badge: 'Recall',
  },
  {
    mode: 'mot_skills',
    dbMode: 'mot_skills',
    name: 'Multiple Object Tracking',
    shortName: 'MOT Skills',
    category: 'visual_game',
    isProOnly: false,
    tagline: 'Simultaneous dynamic target tracking',
    description:
      'Track several highlighted spheres as they blend into moving decoys across the arena, then pick them out when motion stops.',
    instructions:
      'Memorize the emerald targets before they turn slate and start moving. Keep tracking all of them until motion stops, then tap them.',
    defaultDurationSeconds: 60,
    maxDurationSeconds: 180,
    accentColor: 'indigo',
    badge: 'Tracking',
  },
  {
    mode: 'infinity_track',
    dbMode: 'zigzag',
    name: 'Figure-8 Infinity Flow',
    shortName: 'Infinity Flow',
    category: 'visual_game',
    isProOnly: false,
    tagline: 'Fluid lemniscate smooth ocular pursuit',
    description:
      'Glide your eyes along a continuous infinity loop to promote balanced bilateral tracking and relaxed visual rhythm.',
    instructions:
      'Keep your head still and smoothly trace the glowing orb along the figure-8 path. Tap or press Space when it passes through the center ring.',
    defaultDurationSeconds: 45,
    maxDurationSeconds: 180,
    accentColor: 'teal',
    badge: 'Smooth Flow',
  },
  {
    mode: 'clock_sweep',
    dbMode: 'teleportation',
    name: '12-Point Clock Sweep',
    shortName: 'Clock Sweep',
    category: 'visual_game',
    isProOnly: false,
    tagline: 'Full-compass directional eye jumps',
    description:
      'Exercise full 360-degree saccadic agility by jumping swiftly between opposite and sequential points around a luminous 12-hour dial.',
    instructions:
      'Keep your head centered and move only your eyes. Tap each illuminated clock point as soon as it lights up around the dial.',
    defaultDurationSeconds: 45,
    maxDurationSeconds: 180,
    accentColor: 'sky',
    badge: 'Directional',
  },
  {
    mode: 'focus_pulse',
    dbMode: 'depth_3d',
    name: 'Contrast Rhythm Pulse',
    shortName: 'Contrast Pulse',
    category: 'visual_game',
    isProOnly: false,
    tagline: 'Subtle luminance & clarity detection',
    description:
      'Spot the single glowing orb rising to crisp peak contrast among softly fading decoys to train visual clarity sensitivity.',
    instructions:
      'Watch the softly pulsing constellation and tap the one orb that sharpens to bright emerald-white clarity.',
    defaultDurationSeconds: 45,
    maxDurationSeconds: 180,
    accentColor: 'violet',
    badge: 'Contrast',
  },
  {
    mode: 'reflex_catcher',
    dbMode: 'mot_skills',
    name: 'Falling Star Reflex',
    shortName: 'Star Reflex',
    category: 'visual_game',
    isProOnly: false,
    tagline: 'Vertical smooth pursuit & rapid reflexes',
    description:
      'Track luminous falling stars gliding across four vertical lanes and tap them before they cross the lower horizon.',
    instructions:
      'Follow the falling stars smoothly downward and tap each glowing emerald star before it disappears. Avoid muted decoy orbs.',
    defaultDurationSeconds: 45,
    maxDurationSeconds: 180,
    accentColor: 'amber',
    badge: 'Reflex',
  },
  {
    mode: 'mirror_match',
    dbMode: 'tile',
    name: 'Rapid Mirror Match',
    shortName: 'Mirror Match',
    category: 'visual_game',
    isProOnly: false,
    tagline: 'Spatial symmetry & fast visual processing',
    description:
      'Compare a crisp 3x3 star constellation on the left and swiftly pick its true horizontal mirror reflection on the right.',
    instructions:
      'Inspect the left pattern and select which of the two right-hand grids is its exact left-to-right mirror reflection.',
    defaultDurationSeconds: 45,
    maxDurationSeconds: 180,
    accentColor: 'rose',
    badge: 'Symmetry',
  },
  {
    mode: 'squeeze_blink',
    dbMode: 'squeeze_blink',
    name: 'Squeeze-Blink Coach',
    shortName: 'Squeeze-Blink',
    category: 'ergonomics',
    isProOnly: false,
    tagline: 'Healthy blink habits & tear-film comfort',
    description:
      'A gentle guided blink cadence to encourage full lid closure and relieve dry-eye discomfort during screen days.',
    instructions:
      'Follow each calm visual phase: Close gently → Hold soft squeeze (2s) → Relax → Open wide. Capped at 5 minutes.',
    defaultDurationSeconds: 60,
    maxDurationSeconds: 300,
    accentColor: 'teal',
    badge: 'Blink Habit',
  },
  {
    mode: 'focus_20_20_20',
    dbMode: 'focus_20_20_20',
    name: '20-20-20 Focus Reset',
    shortName: '20-20-20',
    category: 'ergonomics',
    isProOnly: false,
    tagline: 'Instant far-gaze eye fatigue relief',
    description:
      'Step back from near screen work by relaxing your gaze toward a distant point (20+ feet away) for 20-second intervals.',
    instructions:
      'Look up from your screen at an object at least 20 feet away. Relax your shoulders and blink naturally until the gentle timer completes.',
    defaultDurationSeconds: 20,
    maxDurationSeconds: 300,
    accentColor: 'emerald',
    badge: 'Ergonomics',
  },

  // ========================================================================
  // PRO VERSION EXCLUSIVE CORE GAMES (4 Advanced Dynamic Vision Drills)
  // ========================================================================
  {
    mode: 'stroop_reflex',
    dbMode: 'flash_memory',
    name: 'Color-Word Reflex',
    shortName: 'Color-Word',
    category: 'visual_game',
    isProOnly: true,
    tagline: 'Visual-cognitive filtering & rapid reaction speed',
    description:
      'Override automatic word reading by tapping the ink color instead of the written word under rapid timing pressure.',
    instructions:
      'Ignore what the word spells — quickly tap the button matching the INK COLOR of the displayed word.',
    defaultDurationSeconds: 45,
    maxDurationSeconds: 180,
    accentColor: 'amber',
    badge: 'Pro Cognitive',
  },
  {
    mode: 'dichoptic_chase',
    dbMode: 'depth_3d',
    name: 'Dichoptic Orbit Chase',
    shortName: 'Dichoptic Orbit',
    category: 'visual_game',
    isProOnly: true,
    tagline: 'Dual-channel red/cyan eye-teaming timing',
    description:
      'Follow counter-rotating crimson and cyan orbital rings and capture the exact instant they fuse in the central alignment zone.',
    instructions:
      'Track both crimson and cyan orbs smoothly. Tap anywhere (or press Space) when they overlap inside the glowing center fusion ring.',
    defaultDurationSeconds: 45,
    maxDurationSeconds: 180,
    accentColor: 'cyan',
    badge: 'Pro Binocular',
    supportsDichoptic: true,
  },
  {
    mode: 'peripheral_dual',
    dbMode: 'peripheral',
    name: 'Split-Field Dual Focus',
    shortName: 'Split-Field',
    category: 'visual_game',
    isProOnly: true,
    tagline: 'Simultaneous central cue & outer-ring agility',
    description:
      'Elite divided-attention drill: monitor a live central number while selectively tapping outer peripheral pulses only on EVEN cues.',
    instructions:
      'Keep your gaze anchored on the center number. Tap the lit outer orb ONLY when the center number is EVEN. Skip odd cues to protect accuracy.',
    defaultDurationSeconds: 45,
    maxDurationSeconds: 180,
    accentColor: 'violet',
    badge: 'Pro Split-Field',
  },
  {
    mode: 'quantum_sequence',
    dbMode: 'tile',
    name: 'Rapid Sequence Matrix',
    shortName: 'Sequence Matrix',
    category: 'visual_game',
    isProOnly: true,
    tagline: 'High-speed Schulte saccadic sweep & scanning',
    description:
      'Sweep a luminous scattered number matrix in ascending order (1 → 9) to train rapid visual search and saccadic precision.',
    instructions:
      'Keep your head relaxed and move only your eyes. Tap numbers 1 through 9 in strict ascending order as rapidly as possible.',
    defaultDurationSeconds: 60,
    maxDurationSeconds: 180,
    accentColor: 'emerald',
    badge: 'Pro Saccades',
  },

  // ========================================================================
  // COLOR VISION & COLOR BLINDNESS GAMES (2 Free + 3 Pro Exclusive)
  // ========================================================================
  {
    mode: 'ishihara_plate',
    dbMode: 'tile',
    name: 'Chromatic Dot Plate',
    shortName: 'Dot Plate',
    category: 'color_vision',
    isProOnly: false,
    tagline: 'Ishihara-inspired red-green & blue-yellow dot patterns',
    description:
      'Explore pseudoisochromatic dot plates across red-green and blue-yellow color axes by spotting the hidden numeral.',
    instructions:
      'Relax your gaze on the circular dot mosaic and select the numeral formed by the contrasting colored dots.',
    defaultDurationSeconds: 60,
    maxDurationSeconds: 180,
    accentColor: 'rose',
    badge: 'Red-Green & Tritan',
  },
  {
    mode: 'hue_odd_one',
    dbMode: 'tile',
    name: 'Subtle Hue Finder',
    shortName: 'Hue Finder',
    category: 'color_vision',
    isProOnly: false,
    tagline: 'Progressive color-contrast & hue discrimination',
    description:
      'Scan a smooth chromatic tile grid to pick out the single subtly shifted hue along classic color-confusion axes.',
    instructions:
      'Spot and tap the one tile whose color hue differs subtly from the rest of the grid. Each round sharpens hue sensitivity.',
    defaultDurationSeconds: 45,
    maxDurationSeconds: 180,
    accentColor: 'teal',
    badge: 'Hue Contrast',
  },
  {
    mode: 'spectrum_sort',
    dbMode: 'flash_memory',
    name: 'Chromatic Gradient Sort',
    shortName: 'Gradient Sort',
    category: 'color_vision',
    isProOnly: true,
    tagline: 'Farnsworth-inspired fine hue ordering across CVD axes',
    description:
      'Arrange shuffled chromatic swatches between two anchor hues to build a seamless color transition across Protan, Deutan, and Tritan palettes.',
    instructions:
      'Tap any two unlocked swatches to swap them until the gradient flows smoothly from the left anchor to the right anchor.',
    defaultDurationSeconds: 60,
    maxDurationSeconds: 180,
    accentColor: 'amber',
    badge: 'Pro Hue Order',
  },
  {
    mode: 'tritan_pulse',
    dbMode: 'peripheral',
    name: 'Blue-Yellow Tritan Radar',
    shortName: 'Tritan Radar',
    category: 'color_vision',
    isProOnly: true,
    tagline: 'Blue-yellow & violet-teal peripheral chromatic agility',
    description:
      'Maintain soft central fixation while spotting subtle blue-yellow and violet-amber chromatic shifts around an 8-point orbital ring.',
    instructions:
      'Keep your gaze softly on the center prism and tap the outer orb that shifts along the blue-yellow chromatic axis.',
    defaultDurationSeconds: 45,
    maxDurationSeconds: 180,
    accentColor: 'sky',
    badge: 'Pro Tritan',
  },
  {
    mode: 'camo_shapes',
    dbMode: 'mot_skills',
    name: 'Chromatic Camouflage Hunt',
    shortName: 'Camo Hunt',
    category: 'color_vision',
    isProOnly: true,
    tagline: 'Figure-ground color & shape separation under time pressure',
    description:
      'Isolate target shapes hidden inside luminance-matched olive, coral, and indigo camouflage mosaics to train chromatic contrast focus.',
    instructions:
      'Read the target prompt above the mosaic and rapidly tap the matching colored shape hidden among similar-brightness decoys.',
    defaultDurationSeconds: 45,
    maxDurationSeconds: 180,
    accentColor: 'indigo',
    badge: 'Pro Contrast',
  },
] as const;

export const GAME_SPEC_MAP: Record<PlayableMode, GameSpec> = Object.fromEntries(
  GAME_SPECS.map((spec) => [spec.mode, spec])
) as Record<PlayableMode, GameSpec>;

export const DAILY_WORKOUT_SEQUENCE: readonly GameMode[] = [
  'teleportation',
  'zigzag',
  'squeeze_blink',
] as const;

/** Only this single flagship game can be played free without signing in. */
export const GUEST_FREE_MODE: PlayableMode = 'teleportation';

export function isGuestPlayable(mode: PlayableMode): boolean {
  return mode === GUEST_FREE_MODE;
}

export const SPEED_PRESETS = [
  { id: 'gentle', label: 'Gentle (0.75x)', multiplier: 0.75, proOnly: false },
  { id: 'standard', label: 'Standard (1.0x)', multiplier: 1.0, proOnly: false },
  { id: 'brisk', label: 'Brisk (1.35x)', multiplier: 1.35, proOnly: false },
  { id: 'pro_turbo', label: 'Pro Reflex (1.7x)', multiplier: 1.7, proOnly: true },
] as const;
