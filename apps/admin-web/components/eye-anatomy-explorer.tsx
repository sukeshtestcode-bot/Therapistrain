'use client';

import Link from 'next/link';
import { useState } from 'react';

interface EyePart {
  id: string;
  name: string;
  zone: string;
  summary: string;
  howItWorks: string;
  comfortTip: string;
  relatedDrill?: { label: string; href: string };
}

const EYE_PARTS: readonly EyePart[] = [
  {
    id: 'cornea',
    name: 'Cornea',
    zone: 'Front Optical Window',
    summary: 'Crystal-clear curved dome providing ~65–75% of the eye’s focusing power.',
    howItWorks:
      'Light enters through the avascular cornea first, bending sharply toward the pupil. Because it has no blood vessels, it gets oxygen directly from the air and tear film.',
    comfortTip:
      'A smooth, hydrated tear film over the cornea is essential for crisp, glare-free clarity during screen work.',
    relatedDrill: { label: 'Try Squeeze-Blink Coach', href: '/workout/squeeze_blink' },
  },
  {
    id: 'tear_film',
    name: 'Tear Film & Meibomian Glands',
    zone: 'Protective Moisture Barrier',
    summary: 'Microscopic 3-layer coating (lipid, aqueous, mucin) refreshed by complete blinks.',
    howItWorks:
      'Meibomian glands along your upper and lower lids release protective oils that seal moisture over the cornea so tears don’t evaporate between blinks.',
    comfortTip:
      'Screen concentration slows blink rates by half—gentle complete blinks restore full surface comfort.',
    relatedDrill: { label: 'Try Squeeze-Blink Coach', href: '/workout/squeeze_blink' },
  },
  {
    id: 'iris_pupil',
    name: 'Iris & Pupil',
    zone: 'Dynamic Light Aperture',
    summary: 'Colored muscular ring that automatically opens and narrows the central pupil.',
    howItWorks:
      'In bright rooms, the iris constricts the pupil to prevent glare and sharpen depth of field; in dim rooms, it dilates to admit more photons.',
    comfortTip:
      'Match screen brightness to surrounding room lighting so your iris doesn’t constantly battle harsh contrast.',
    relatedDrill: { label: 'Try Contrast Rhythm Pulse', href: '/workout/focus_pulse' },
  },
  {
    id: 'lens',
    name: 'Crystalline Lens',
    zone: 'Fine-Focus Optic',
    summary: 'Flexible transparent lens behind the pupil that fine-tunes near vs. far focus.',
    howItWorks:
      'Suspended by tiny zonular fibers, the lens thickens for reading up close and flattens smoothly when looking across the room or outdoors.',
    comfortTip:
      'Alternating near-to-far viewing distances keeps focusing transitions smooth and prevents midday lens fatigue.',
    relatedDrill: { label: 'Try 3D Depth & Focus Shift', href: '/workout/depth_3d' },
  },
  {
    id: 'ciliary',
    name: 'Ciliary Muscle',
    zone: 'Focusing Ring Muscle',
    summary: 'Internal smooth muscle ring that controls tension on the crystalline lens.',
    howItWorks:
      'Near screens keep the ciliary muscle continuously contracted. Gazing 20+ feet away lets this muscle fully release its near-focus hold.',
    comfortTip:
      'Take a 20-second far-gaze break every 20 minutes to give your ciliary fibers a clean reset.',
    relatedDrill: { label: 'Try 20-20-20 Focus Reset', href: '/workout/focus_20_20_20' },
  },
  {
    id: 'vitreous',
    name: 'Vitreous Humor',
    zone: 'Optical Chamber Gel',
    summary: 'Clear gel-like substance filling the center of the eye (~80% of eye volume).',
    howItWorks:
      'Maintains the eye’s gentle spherical shape and gives incoming focused light an unobstructed path from the lens to the retina.',
    comfortTip:
      'Stay well hydrated and schedule routine dilated eye checkups with a licensed optometrist.',
  },
  {
    id: 'retina',
    name: 'Retina (Rods & Cones)',
    zone: 'Light-Sensing Neural Layer',
    summary: 'Tissue lining the back wall packed with ~120M rods and ~6M color-sensing cones.',
    howItWorks:
      'Rods capture dim light and peripheral motion; L-, M-, and S-cones detect fine detail and red, green, and blue-violet color wavelengths.',
    comfortTip:
      'Wide-field peripheral drills and chromatic contrast tasks engage both central and peripheral retinal attention.',
    relatedDrill: { label: 'Try Peripheral Awareness', href: '/workout/peripheral' },
  },
  {
    id: 'macula',
    name: 'Macula & Fovea',
    zone: 'High-Resolution Center',
    summary: 'Central cone-rich focal pit responsible for sharp reading, faces, and fine detail.',
    howItWorks:
      'When your eyes jump (saccade) to a word or target, they aim its image directly onto the tiny 1.5 mm foveal pit for peak acuity.',
    comfortTip:
      'Crisp saccadic drills train fast, accurate foveal lock-on without excessive head movement.',
    relatedDrill: { label: 'Try Teleportation Saccades', href: '/workout/teleportation' },
  },
  {
    id: 'optic_nerve',
    name: 'Optic Nerve',
    zone: 'Visual Signal Highway',
    summary: 'Bundle of ~1.2 million neural fibers carrying visual signals to the brain.',
    howItWorks:
      'Transmits encoded light, color, edge, and motion signals from the retina through the optic chiasm to the visual cortex (V1) at the back of the brain.',
    comfortTip:
      'Short 3-minute daily visual drills train neural processing speed and reaction coordination.',
    relatedDrill: { label: 'Try Rapid Mirror Match', href: '/workout/mirror_match' },
  },
  {
    id: 'extraocular',
    name: '6 Extraocular Muscles & Sclera',
    zone: 'Eye Movement System',
    summary: 'Four rectus and two oblique muscles anchored to the tough white sclera.',
    howItWorks:
      'Work in rapid agonist-antagonist pairs to steer both eyes together during horizontal reading sweeps, smooth pursuit, and 360° directional jumps.',
    comfortTip:
      'Smooth figure-8 and clock-sweep drills gently mobilize all six directional gaze axes.',
    relatedDrill: { label: 'Try Figure-8 Infinity Flow', href: '/workout/infinity_track' },
  },
];

export default function EyeAnatomyExplorer() {
  const [selectedId, setSelectedId] = useState<string>('cornea');
  const activePart =
    EYE_PARTS.find((p) => p.id === selectedId) ?? EYE_PARTS[0];

  const isSelected = (id: string) => selectedId === id;

  return (
    <section
      id="eye-anatomy"
      className="scroll-mt-24 rounded-3xl glass-panel p-6 sm:p-8 space-y-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wider text-teal-400 font-semibold">
            Interactive Eye Components Map
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-white mt-0.5">
            Anatomy of the Human Eye — Tap Any Component
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Explore how each optical and neural part works together to create clear, comfortable vision.
          </p>
        </div>
        <span className="rounded-full border border-teal-400/30 bg-teal-500/10 px-3 py-1 text-[11px] font-mono text-teal-200">
          10 Key Components
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Interactive Cross-Section SVG Diagram */}
        <div className="lg:col-span-7 rounded-2xl border border-white/[0.08] bg-slate-950/80 p-4 sm:p-6">
          <svg
            viewBox="0 0 520 320"
            className="w-full h-auto select-none"
            role="img"
            aria-label="Interactive cross-section diagram of the human eye"
          >
            <defs>
              <radialGradient id="vitreousFill" cx="50%" cy="50%" r="55%">
                <stop offset="0%" stopColor="#0f293a" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#051320" stopOpacity="0.95" />
              </radialGradient>
              <linearGradient id="lensGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#a5f3fc" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.45" />
              </linearGradient>
              <linearGradient id="retinaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fbbf24" />
                <stop offset="50%" stopColor="#f97316" />
                <stop offset="100%" stopColor="#fbbf24" />
              </linearGradient>
            </defs>

            {/* Incoming light rays guide */}
            <g stroke="#34d399" strokeOpacity="0.25" strokeDasharray="4 4" strokeWidth="1.5">
              <line x1="20" y1="120" x2="105" y2="120" />
              <line x1="20" y1="160" x2="100" y2="160" />
              <line x1="20" y1="200" x2="105" y2="200" />
              <line x1="168" y1="132" x2="386" y2="160" />
              <line x1="168" y1="188" x2="386" y2="160" />
            </g>
            <text x="18" y="106" fill="#6ee7b7" fontSize="10" opacity="0.75">
              Light Rays →
            </text>

            {/* Extraocular Muscles (top & bottom) */}
            <g
              onClick={() => setSelectedId('extraocular')}
              className="cursor-pointer transition-opacity"
            >
              <path
                d="M210 35 C270 28, 345 36, 405 62 L392 78 C335 55, 268 48, 212 52 Z"
                fill={isSelected('extraocular') ? '#f43f5e' : '#881337'}
                fillOpacity={isSelected('extraocular') ? '0.9' : '0.65'}
                stroke="#fda4af"
                strokeWidth={isSelected('extraocular') ? '2.2' : '1'}
              />
              <path
                d="M210 285 C270 292, 345 284, 405 258 L392 242 C335 265, 268 272, 212 268 Z"
                fill={isSelected('extraocular') ? '#f43f5e' : '#881337'}
                fillOpacity={isSelected('extraocular') ? '0.9' : '0.65'}
                stroke="#fda4af"
                strokeWidth={isSelected('extraocular') ? '2.2' : '1'}
              />
            </g>

            {/* Optic Nerve exiting rear */}
            <g
              onClick={() => setSelectedId('optic_nerve')}
              className="cursor-pointer"
            >
              <path
                d="M380 175 L495 198 L490 232 L370 205 Z"
                fill={isSelected('optic_nerve') ? '#f59e0b' : '#78350f'}
                fillOpacity={isSelected('optic_nerve') ? '0.85' : '0.55'}
                stroke="#fcd34d"
                strokeWidth={isSelected('optic_nerve') ? '2.4' : '1.2'}
              />
            </g>

            {/* Outer Sclera Globe */}
            <circle
              cx="265"
              cy="160"
              r="128"
              fill="url(#vitreousFill)"
              stroke={isSelected('extraocular') ? '#6ee7b7' : '#cbd5e1'}
              strokeWidth={isSelected('extraocular') ? '5' : '4'}
              onClick={() => setSelectedId('vitreous')}
              className="cursor-pointer"
            />

            {/* Retina Inner Arc */}
            <path
              d="M205 49 A 118 118 0 1 1 205 271"
              fill="none"
              stroke="url(#retinaGrad)"
              strokeWidth={isSelected('retina') ? '8' : '5'}
              strokeLinecap="round"
              onClick={() => setSelectedId('retina')}
              className="cursor-pointer"
            />

            {/* Macula & Fovea highlight spot on back axis */}
            <g
              onClick={() => setSelectedId('macula')}
              className="cursor-pointer"
            >
              <circle
                cx="383"
                cy="160"
                r={isSelected('macula') ? '13' : '9'}
                fill="#fde047"
                fillOpacity={isSelected('macula') ? '0.95' : '0.65'}
                stroke="#ffffff"
                strokeWidth="2"
              />
            </g>

            {/* Cornea Dome on left */}
            <path
              d="M148 92 C92 115, 92 205, 148 228"
              fill={isSelected('cornea') ? 'rgba(56,189,248,0.28)' : 'rgba(56,189,248,0.12)'}
              stroke={isSelected('cornea') ? '#38bdf8' : '#7dd3fc'}
              strokeWidth={isSelected('cornea') ? '4.5' : '3'}
              onClick={() => setSelectedId('cornea')}
              className="cursor-pointer"
            />

            {/* Tear Film outer glistening sheen */}
            <path
              d="M138 92 C82 116, 82 204, 138 228"
              fill="none"
              stroke={isSelected('tear_film') ? '#2dd4bf' : '#5eead4'}
              strokeWidth={isSelected('tear_film') ? '4' : '2'}
              strokeDasharray="6 4"
              onClick={() => setSelectedId('tear_film')}
              className="cursor-pointer"
            />

            {/* Ciliary Body (upper & lower anchors) */}
            <g
              onClick={() => setSelectedId('ciliary')}
              className="cursor-pointer"
            >
              <ellipse
                cx="166"
                cy="96"
                rx="13"
                ry="10"
                fill={isSelected('ciliary') ? '#a78bfa' : '#5b21b6'}
                stroke="#ddd6fe"
                strokeWidth={isSelected('ciliary') ? '2.5' : '1.2'}
              />
              <ellipse
                cx="166"
                cy="224"
                rx="13"
                ry="10"
                fill={isSelected('ciliary') ? '#a78bfa' : '#5b21b6'}
                stroke="#ddd6fe"
                strokeWidth={isSelected('ciliary') ? '2.5' : '1.2'}
              />
              {/* Zonule fibers */}
              <line x1="166" y1="106" x2="168" y2="122" stroke="#c4b5fd" strokeWidth="1.4" />
              <line x1="166" y1="214" x2="168" y2="198" stroke="#c4b5fd" strokeWidth="1.4" />
            </g>

            {/* Iris (upper & lower bands creating Pupil opening) */}
            <g
              onClick={() => setSelectedId('iris_pupil')}
              className="cursor-pointer"
            >
              <rect
                x="139"
                y="98"
                width="10"
                height="44"
                rx="5"
                fill={isSelected('iris_pupil') ? '#34d399' : '#0f766e'}
                stroke="#a7f3d0"
                strokeWidth={isSelected('iris_pupil') ? '2.2' : '1'}
              />
              <rect
                x="139"
                y="178"
                width="10"
                height="44"
                rx="5"
                fill={isSelected('iris_pupil') ? '#34d399' : '#0f766e'}
                stroke="#a7f3d0"
                strokeWidth={isSelected('iris_pupil') ? '2.2' : '1'}
              />
            </g>

            {/* Crystalline Lens */}
            <ellipse
              cx="168"
              cy="160"
              rx="15"
              ry="38"
              fill="url(#lensGrad)"
              stroke={isSelected('lens') ? '#ffffff' : '#7dd3fc'}
              strokeWidth={isSelected('lens') ? '3' : '1.8'}
              onClick={() => setSelectedId('lens')}
              className="cursor-pointer"
            />

            {/* Crisp Interactive Labels */}
            <g fontSize="10.5" fontWeight="600" fill="#cbd5e1">
              <text x="54" y="78" className="cursor-pointer" onClick={() => setSelectedId('tear_film')}>
                Tear Film
              </text>
              <text x="58" y="250" className="cursor-pointer" onClick={() => setSelectedId('cornea')}>
                Cornea
              </text>
              <text x="112" y="64" className="cursor-pointer" onClick={() => setSelectedId('iris_pupil')}>
                Iris &amp; Pupil
              </text>
              <text x="148" y="268" className="cursor-pointer" onClick={() => setSelectedId('ciliary')}>
                Ciliary Muscle
              </text>
              <text x="188" y="164" fill="#bae6fd" className="cursor-pointer" onClick={() => setSelectedId('lens')}>
                Lens
              </text>
              <text x="255" y="164" fill="#94a3b8" className="cursor-pointer" onClick={() => setSelectedId('vitreous')}>
                Vitreous Gel
              </text>
              <text x="268" y="22" className="cursor-pointer" onClick={() => setSelectedId('extraocular')}>
                Extraocular Muscles
              </text>
              <text x="382" y="112" fill="#fdba74" className="cursor-pointer" onClick={() => setSelectedId('retina')}>
                Retina
              </text>
              <text x="404" y="163" fill="#fef08a" className="cursor-pointer" onClick={() => setSelectedId('macula')}>
                Macula / Fovea
              </text>
              <text x="415" y="248" fill="#fcd34d" className="cursor-pointer" onClick={() => setSelectedId('optic_nerve')}>
                Optic Nerve
              </text>
            </g>
          </svg>
        </div>

        {/* Selected Component Detail Card + Quick Selector Pills */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-teal-400/30 bg-slate-950/75 p-5 space-y-3.5">
            <div className="space-y-1">
              <span className="inline-block rounded-full border border-teal-400/30 bg-teal-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-200">
                {activePart.zone}
              </span>
              <h3 className="text-xl font-bold text-white">{activePart.name}</h3>
              <p className="text-xs text-teal-200/90 font-medium">
                {activePart.summary}
              </p>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {activePart.howItWorks}
            </p>

            <div className="rounded-xl border border-white/[0.07] bg-slate-900/70 p-3 text-xs text-slate-300">
              <strong className="text-emerald-300">Comfort Insight: </strong>
              {activePart.comfortTip}
            </div>

            {activePart.relatedDrill && (
              <Link
                href={activePart.relatedDrill.href}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-4 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 transition"
              >
                {activePart.relatedDrill.label} &rarr;
              </Link>
            )}
          </div>

          {/* Clickable Component Selector Pills */}
          <div className="flex flex-wrap gap-1.5">
            {EYE_PARTS.map((part) => (
              <button
                key={part.id}
                type="button"
                onClick={() => setSelectedId(part.id)}
                className={`rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                  selectedId === part.id
                    ? 'border-teal-400/70 bg-teal-500/20 text-white font-semibold'
                    : 'border-white/[0.08] bg-slate-900/60 text-slate-400 hover:text-white hover:border-white/25'
                }`}
              >
                {part.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
