// Educational color-vision awareness & hue discrimination generators

export interface IshiharaDot {
  cx: number;
  cy: number;
  r: number;
  fill: string;
}

export interface IshiharaPlateData {
  digit: string;
  axisLabel: string;
  choices: string[];
  dots: IshiharaDot[];
  spawnedAt: number;
}

const DIGIT_MASKS: Record<string, string[]> = {
  '2': [
    '.###.',
    '#...#',
    '....#',
    '..##.',
    '.#...',
    '#....',
    '#####',
  ],
  '3': [
    '.###.',
    '#...#',
    '....#',
    '..##.',
    '....#',
    '#...#',
    '.###.',
  ],
  '5': [
    '#####',
    '#....',
    '####.',
    '....#',
    '....#',
    '#...#',
    '.###.',
  ],
  '6': [
    '.###.',
    '#....',
    '####.',
    '#...#',
    '#...#',
    '#...#',
    '.###.',
  ],
  '7': [
    '#####',
    '....#',
    '...#.',
    '..#..',
    '.#...',
    '.#...',
    '.#...',
  ],
  '8': [
    '.###.',
    '#...#',
    '#...#',
    '.###.',
    '#...#',
    '#...#',
    '.###.',
  ],
  '9': [
    '.###.',
    '#...#',
    '#...#',
    '.####',
    '....#',
    '...#.',
    '.##..',
  ],
};

const ISHIHARA_PALETTES = [
  {
    axisLabel: 'Red-Green (Protan Axis)',
    bg: ['#6f8b4b', '#819b57', '#5f7841', '#94ab64', '#7b924f'],
    fg: ['#e26b52', '#d75742', '#ec8264', '#cf4e41', '#e8765c'],
  },
  {
    axisLabel: 'Green-Red (Deutan Axis)',
    bg: ['#c78a40', '#d49b4e', '#b57836', '#dfa959', '#be813b'],
    fg: ['#47a66f', '#58b87e', '#3a925e', '#68c48d', '#4eb076'],
  },
  {
    axisLabel: 'Blue-Yellow (Tritan Axis)',
    bg: ['#6065c8', '#7378d8', '#5257b6', '#8387e0', '#696ed0'],
    fg: ['#6ac8a2', '#86d88f', '#54b794', '#a1de7f', '#74cfa0'],
  },
] as const;

const DIGITS = Object.keys(DIGIT_MASKS);

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateIshiharaPlate(round = 1): IshiharaPlateData {
  const digit = pick(DIGITS);
  const mask = DIGIT_MASKS[digit];
  const palette = ISHIHARA_PALETTES[(round - 1) % ISHIHARA_PALETTES.length];

  const dots: IshiharaDot[] = [];
  const center = 110;
  const maxRadius = 96;

  // Pack dots smoothly across concentric jittered grid
  const step = 12;
  for (let gx = -90; gx <= 90; gx += step) {
    for (let gy = -90; gy <= 90; gy += step) {
      const jx = gx + (Math.random() - 0.5) * 7.5;
      const jy = gy + (Math.random() - 0.5) * 7.5;
      const dist = Math.hypot(jx, jy);
      if (dist > maxRadius - 6) continue;

      const r = 3.6 + Math.random() * 2.5;
      const cx = center + jx;
      const cy = center + jy;

      // Map (jx, jy) into 5x7 digit mask box
      const col = Math.floor(((jx + 44) / 88) * 5);
      const row = Math.floor(((jy + 60) / 120) * 7);
      const isFg =
        row >= 0 &&
        row < 7 &&
        col >= 0 &&
        col < 5 &&
        mask[row][col] === '#';

      dots.push({
        cx: Number(cx.toFixed(1)),
        cy: Number(cy.toFixed(1)),
        r: Number(r.toFixed(1)),
        fill: isFg ? pick(palette.fg) : pick(palette.bg),
      });
    }
  }

  // Build 4 distinct choices including the answer
  const choiceSet = new Set<string>([digit]);
  while (choiceSet.size < 4) {
    choiceSet.add(pick(DIGITS));
  }
  const choices = Array.from(choiceSet).sort(() => Math.random() - 0.5);

  return {
    digit,
    axisLabel: palette.axisLabel,
    choices,
    dots,
    spawnedAt: performance.now(),
  };
}

export interface HueGridData {
  size: number;
  baseColor: string;
  oddColor: string;
  oddIndex: number;
  axisName: string;
  spawnedAt: number;
}

const HUE_AXES = [
  { name: 'Red-Green Contrast', baseHue: 18, sat: 64, light: 48 },
  { name: 'Olive-Amber Contrast', baseHue: 78, sat: 48, light: 46 },
  { name: 'Teal-Cyan Contrast', baseHue: 174, sat: 58, light: 44 },
  { name: 'Blue-Violet Contrast', baseHue: 235, sat: 62, light: 54 },
] as const;

export function generateHueGrid(round = 1): HueGridData {
  const size = 4;
  const axis = HUE_AXES[(round - 1) % HUE_AXES.length];
  const delta = Math.max(10, 30 - round * 2);
  const direction = Math.random() > 0.5 ? 1 : -1;
  const oddHue = (axis.baseHue + delta * direction + 360) % 360;
  const oddLight = Math.min(64, Math.max(36, axis.light + (direction > 0 ? 5 : -5)));

  return {
    size,
    baseColor: `hsl(${axis.baseHue}, ${axis.sat}%, ${axis.light}%)`,
    oddColor: `hsl(${oddHue}, ${axis.sat}%, ${oddLight}%)`,
    oddIndex: Math.floor(Math.random() * (size * size)),
    axisName: axis.name,
    spawnedAt: performance.now(),
  };
}

export interface SpectrumSwatch {
  orderIndex: number; // 0..6 (0 and 6 are locked anchors)
  color: string;
}

export interface SpectrumSortData {
  axisName: string;
  leftAnchor: SpectrumSwatch;
  rightAnchor: SpectrumSwatch;
  tiles: SpectrumSwatch[]; // 5 swappable middle swatches (orderIndex 1..5)
  selectedPos: number | null;
  round: number;
  spawnedAt: number;
}

const SPECTRUM_SPANS = [
  { name: 'Protan Span (Coral → Olive)', h1: 8, s1: 72, l1: 54, h2: 96, s2: 50, l2: 46 },
  { name: 'Deutan Span (Amber → Emerald)', h1: 38, s1: 76, l1: 52, h2: 152, s2: 56, l2: 45 },
  { name: 'Tritan Span (Violet → Cyan)', h1: 262, s1: 66, l1: 56, h2: 186, s2: 68, l2: 48 },
] as const;

export function generateSpectrumSort(round = 1): SpectrumSortData {
  const span = SPECTRUM_SPANS[(round - 1) % SPECTRUM_SPANS.length];
  const all: SpectrumSwatch[] = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const h = Math.round(span.h1 + (span.h2 - span.h1) * t);
    const s = Math.round(span.s1 + (span.s2 - span.s1) * t);
    const l = Math.round(span.l1 + (span.l2 - span.l1) * t);
    all.push({ orderIndex: i, color: `hsl(${h}, ${s}%, ${l}%)` });
  }

  const middle = all.slice(1, 6);
  // Ensure at least 2 tiles are out of order
  for (let attempt = 0; attempt < 6; attempt++) {
    for (let i = middle.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [middle[i], middle[j]] = [middle[j], middle[i]];
    }
    if (middle.some((tile, idx) => tile.orderIndex !== idx + 1)) break;
  }

  return {
    axisName: span.name,
    leftAnchor: all[0],
    rightAnchor: all[6],
    tiles: middle,
    selectedPos: null,
    round,
    spawnedAt: performance.now(),
  };
}

export interface CamoToken {
  id: number;
  shape: 'circle' | 'diamond' | 'triangle';
  colorId: 'coral' | 'olive' | 'teal' | 'indigo';
  colorLabel: string;
  fill: string;
}

export interface CamoBoardData {
  tokens: CamoToken[];
  targetTokenId: number;
  prompt: string;
  spawnedAt: number;
}

const CAMO_COLORS: Array<{
  id: CamoToken['colorId'];
  label: string;
  fill: string;
}> = [
  { id: 'coral', label: 'Coral', fill: '#e06d58' },
  { id: 'olive', label: 'Olive', fill: '#7c9a4e' },
  { id: 'teal', label: 'Teal', fill: '#3caea3' },
  { id: 'indigo', label: 'Indigo', fill: '#6c72cb' },
];

const CAMO_SHAPES: Array<{ id: CamoToken['shape']; label: string }> = [
  { id: 'circle', label: 'Circle' },
  { id: 'diamond', label: 'Diamond' },
  { id: 'triangle', label: 'Triangle' },
];

export function generateCamoBoard(): CamoBoardData {
  // Build all 12 unique (color x shape) combinations and shuffle them
  const tokens: CamoToken[] = [];
  let id = 0;
  for (const c of CAMO_COLORS) {
    for (const s of CAMO_SHAPES) {
      tokens.push({
        id: id++,
        shape: s.id,
        colorId: c.id,
        colorLabel: c.label,
        fill: c.fill,
      });
    }
  }

  for (let i = tokens.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tokens[i], tokens[j]] = [tokens[j], tokens[i]];
  }

  const target = pick(tokens);
  const shapeLabel =
    CAMO_SHAPES.find((s) => s.id === target.shape)?.label ?? target.shape;

  return {
    tokens,
    targetTokenId: target.id,
    prompt: `Find the ${target.colorLabel} ${shapeLabel}`,
    spawnedAt: performance.now(),
  };
}
