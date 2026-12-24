'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';

type VideoId =
  | 'light_journey'
  | 'ciliary_20_20_20'
  | 'tear_film_blink'
  | 'extraocular_motion'
  | 'color_cones'
  | 'binocular_fusion';

interface VideoChapter {
  atSeconds: number;
  heading: string;
  caption: string;
}

interface VisionVideoItem {
  id: VideoId;
  title: string;
  category: string;
  durationSeconds: number;
  isProOnly: boolean;
  accent: string;
  summary: string;
  chapters: VideoChapter[];
}

const VISION_VIDEOS: readonly VisionVideoItem[] = [
  {
    id: 'light_journey',
    title: 'How Light Enters the Eye & Forms Vision',
    category: 'Eye Anatomy',
    durationSeconds: 36,
    isProOnly: false,
    accent: 'sky',
    summary:
      'Watch incoming light rays bend through the cornea and crystalline lens onto the fovea, then pulse along the optic nerve.',
    chapters: [
      {
        atSeconds: 0,
        heading: '1. Cornea & Pupil Entry',
        caption:
          'Light rays first pass through the clear cornea, which provides ~70% of the eye’s focusing bend, then enter the pupil.',
      },
      {
        atSeconds: 9,
        heading: '2. Crystalline Lens Fine-Focus',
        caption:
          'Behind the iris, the flexible crystalline lens fine-tunes incoming light rays so they converge accurately.',
      },
      {
        atSeconds: 18,
        heading: '3. Retina & Fovea Projection',
        caption:
          'Focused light lands on the macula and fovea, activating millions of light-sensing rod and cone photoreceptors.',
      },
      {
        atSeconds: 27,
        heading: '4. Optic Nerve to Visual Cortex',
        caption:
          'Photoreceptors convert light into rapid neural pulses traveling along 1.2 million optic nerve fibers to the brain.',
      },
    ],
  },
  {
    id: 'ciliary_20_20_20',
    title: 'How the 20-20-20 Rule Relaxes Your Focusing Muscle',
    category: 'Ergonomics',
    durationSeconds: 32,
    isProOnly: false,
    accent: 'emerald',
    summary:
      'See how near screens keep your ciliary muscle contracted and how gazing 20+ feet away releases accommodative fatigue.',
    chapters: [
      {
        atSeconds: 0,
        heading: '1. Prolonged Near Screen Focus',
        caption:
          'Looking closely at phones or monitors keeps the internal ciliary muscle continuously contracted to thicken the lens.',
      },
      {
        atSeconds: 8,
        heading: '2. Accommodative Fatigue Builds',
        caption:
          'Hours of uninterrupted near focus create ciliary lock—leading to tired, heavy eyes and sluggish distance refocusing.',
      },
      {
        atSeconds: 16,
        heading: '3. Shift Gaze 20+ Feet Away',
        caption:
          'Looking at a distant object relaxes the ciliary ring, allowing zonular fibers to gently flatten the crystalline lens.',
      },
      {
        atSeconds: 24,
        heading: '4. Reset Complete in 20 Seconds',
        caption:
          'Repeating a 20-second far-gaze break every 20 minutes restores visual comfort throughout heavy screen days.',
      },
    ],
  },
  {
    id: 'tear_film_blink',
    title: 'The 3-Layer Tear Film & Complete Blinking',
    category: 'Blink Science',
    durationSeconds: 32,
    isProOnly: false,
    accent: 'teal',
    summary:
      'Visual comparison of incomplete screen blinks versus full squeeze-blinks spreading lipid oils across the cornea.',
    chapters: [
      {
        atSeconds: 0,
        heading: '1. Three Microscopic Tear Layers',
        caption:
          'Your cornea stays optically smooth thanks to inner mucin, middle aqueous moisture, and an outer protective lipid oil seal.',
      },
      {
        atSeconds: 8,
        heading: '2. Partial Screen Blinking',
        caption:
          'Deep screen concentration cuts blink rate in half and triggers partial blinks—leaving the lower cornea exposed to dry air.',
      },
      {
        atSeconds: 16,
        heading: '3. Gentle Complete Squeeze-Blink',
        caption:
          'Full upper-to-lower lid contact gently expresses protective meibomian oils evenly across the ocular surface.',
      },
      {
        atSeconds: 24,
        heading: '4. Restored Optical Clarity',
        caption:
          'A fresh, sealed tear film reduces glare scatter and keeps your eyes comfortable for longer screen sessions.',
      },
    ],
  },
  {
    id: 'extraocular_motion',
    title: '6 Extraocular Muscles: Saccades & Smooth Pursuit',
    category: 'Eye Movement',
    durationSeconds: 36,
    isProOnly: false,
    accent: 'violet',
    summary:
      'Observe how your rectus and oblique muscles coordinate smooth pursuit tracking and rapid saccadic jumps.',
    chapters: [
      {
        atSeconds: 0,
        heading: '1. Six Precision Steering Muscles',
        caption:
          'Four rectus muscles (top, bottom, inner, outer) and two oblique muscles work in balanced pairs to rotate each eyeball.',
      },
      {
        atSeconds: 9,
        heading: '2. Smooth Pursuit Tracking',
        caption:
          'When following a gliding object—like in Zig-Zag or Infinity Flow—your muscles contract smoothly to lock the fovea on target.',
      },
      {
        atSeconds: 18,
        heading: '3. High-Speed Saccadic Jumps',
        caption:
          'During Teleportation or Clock Sweep, rapid burst signals snap gaze to a new target in under 50 milliseconds.',
      },
      {
        atSeconds: 27,
        heading: '4. Balanced Daily Mobility',
        caption:
          'Short 3-minute multi-directional drills support dynamic tracking agility, reaction speed, and ocular endurance.',
      },
    ],
  },
  {
    id: 'color_cones',
    title: 'How L, M & S Cone Cells Create Color Vision',
    category: 'Color Vision · Pro',
    durationSeconds: 36,
    isProOnly: true,
    accent: 'rose',
    summary:
      'Animated walkthrough of red, green, and blue light wavelengths activating retinal cones across Protan, Deutan, and Tritan axes.',
    chapters: [
      {
        atSeconds: 0,
        heading: '1. Three Cone Photoreceptor Types',
        caption:
          'Human color vision blends signals from Long (red-tuned), Medium (green-tuned), and Short (blue-tuned) retinal cones.',
      },
      {
        atSeconds: 9,
        heading: '2. Trichromatic Signal Mixing',
        caption:
          'Different wavelengths stimulate L, M, and S cones in unique ratios, enabling the brain to distinguish millions of hues.',
      },
      {
        atSeconds: 18,
        heading: '3. Protan, Deutan & Tritan Axes',
        caption:
          'Shifts in L- or M-cone sensitivity create red-green confusion lines, while S-cone variations affect blue-yellow discrimination.',
      },
      {
        atSeconds: 27,
        heading: '4. Chromatic Contrast Practice',
        caption:
          'Ishihara-inspired dot plates and gradient sorting explore hue contrast safely as educational color-vision awareness drills.',
      },
    ],
  },
  {
    id: 'binocular_fusion',
    title: 'Binocular Eye Teaming & 3D Depth Fusion',
    category: 'Binocular · Pro',
    durationSeconds: 36,
    isProOnly: true,
    accent: 'amber',
    summary:
      'Top-down animation showing how both eyes converge smoothly on near targets and fuse slightly offset images into 3D depth.',
    chapters: [
      {
        atSeconds: 0,
        heading: '1. Dual-Eye Alignment',
        caption:
          'Clear, comfortable single vision requires both left and right eyes to aim precisely at the exact same point in space.',
      },
      {
        atSeconds: 9,
        heading: '2. Near Convergence Inward',
        caption:
          'As an object approaches, both eyes turn smoothly inward (convergence) so its image stays centered on both foveas.',
      },
      {
        atSeconds: 18,
        heading: '3. Far Divergence Outward',
        caption:
          'Shifting gaze to the horizon relaxes both eyes back toward parallel alignment, relieving close-range teaming strain.',
      },
      {
        atSeconds: 27,
        heading: '4. Stereographic Depth Perception',
        caption:
          'Your visual cortex merges the tiny offset between left and right views into rich, effortless 3D depth perception.',
      },
    ],
  },
];

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function drawVisionFrame(
  ctx: CanvasRenderingContext2D,
  videoId: VideoId,
  t: number,
  duration: number
) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const progress = Math.min(1, t / duration);

  // Clean obsidian dark gradient canvas
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 30, w * 0.5, h * 0.5, w * 0.65);
  bg.addColorStop(0, '#0a1f30');
  bg.addColorStop(1, '#020617');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle technical grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
  ctx.lineWidth = 1;
  for (let x = 40; x < w; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 40; y < h; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  if (videoId === 'light_journey') {
    const cx = w * 0.54;
    const cy = h * 0.5;
    const r = 115;

    // Optic nerve
    ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + r - 6, cy + 12);
    ctx.lineTo(w - 40, cy + 36);
    ctx.lineTo(w - 40, cy + 62);
    ctx.lineTo(cx + r - 14, cy + 36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Eyeball globe
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Retina arc
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 8, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();

    // Cornea dome
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx - r + 10, cy, 52, Math.PI * 0.65, Math.PI * 1.35);
    ctx.stroke();

    // Lens
    ctx.fillStyle = 'rgba(125, 211, 252, 0.45)';
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx - r + 42, cy, 14, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Animated light rays & traveling photon pulses
    const rayOffsets = [-32, 0, 32];
    const lensX = cx - r + 42;
    const foveaX = cx + r - 10;

    rayOffsets.forEach((dy) => {
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(45, cy + dy);
      ctx.lineTo(lensX, cy + dy * 0.72);
      ctx.lineTo(foveaX, cy);
      ctx.stroke();

      // Animated photon bead
      const phase = (t * 0.85 + Math.abs(dy) * 0.01) % 1;
      let px = 45;
      let py = cy + dy;
      if (phase < 0.45) {
        const u = phase / 0.45;
        px = 45 + (lensX - 45) * u;
        py = cy + dy + (dy * 0.72 - dy) * u;
      } else {
        const u = (phase - 0.45) / 0.55;
        px = lensX + (foveaX - lensX) * u;
        py = cy + dy * 0.72 * (1 - u);
      }
      ctx.fillStyle = '#6ee7b7';
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Fovea glow + optic nerve neural pulse
    const pulse = (t * 1.3) % 1;
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(foveaX, cy, 7 + Math.sin(t * 5) * 2, 0, Math.PI * 2);
    ctx.fill();

    const nx = cx + r + (w - 50 - (cx + r)) * pulse;
    const ny = cy + 25 + 24 * pulse;
    ctx.fillStyle = '#fcd34d';
    ctx.beginPath();
    ctx.arc(nx, ny, 5, 0, Math.PI * 2);
    ctx.fill();

    // Labels
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText('Incoming Light', 52, cy - 52);
    ctx.fillText('Cornea & Lens', lensX - 40, cy - 55);
    ctx.fillText('Fovea (Retina)', foveaX - 36, cy - 18);
    ctx.fillText('Optic Nerve → Brain', w - 165, cy + 84);
  } else if (videoId === 'ciliary_20_20_20') {
    // Near contracted (0..0.5) vs Far relaxed (0.5..1)
    const relaxAmount =
      progress < 0.5
        ? Math.max(0, Math.sin(t * 1.4) * 0.15)
        : Math.min(1, (progress - 0.5) * 4);
    const cx = w * 0.5;
    const cy = h * 0.48;

    // Ciliary ring
    const ringRadius = 74 + relaxAmount * 14;
    ctx.strokeStyle = relaxAmount > 0.5 ? '#34d399' : '#f59e0b';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Zonule spokes
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (ringRadius - 6), cy + Math.sin(a) * (ringRadius - 6));
      ctx.lineTo(cx + Math.cos(a) * (44 - relaxAmount * 4), cy + Math.sin(a) * (44 + relaxAmount * 6));
      ctx.stroke();
    }

    // Flexible crystalline lens
    const lensRx = 42 - relaxAmount * 10;
    const lensRy = 42 + relaxAmount * 12;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx, cy, lensRx, lensRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Status pill text
    ctx.fillStyle = relaxAmount > 0.5 ? '#6ee7b7' : '#fcd34d';
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      relaxAmount > 0.5
        ? 'FAR GAZE (20+ FEET) — CILIARY MUSCLE RELAXED'
        : 'NEAR SCREEN FOCUS — CILIARY MUSCLE CONTRACTED',
      cx,
      44
    );
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 13px system-ui, sans-serif';
    ctx.fillText(
      relaxAmount > 0.5
        ? 'Lens gently flattens · Accommodative tension releases'
        : 'Lens steepens & thickens · Sustained tension builds fatigue',
      cx,
      h - 32
    );
    ctx.textAlign = 'start';
  } else if (videoId === 'tear_film_blink') {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const isCompletePhase = progress >= 0.5;
    const blinkCycle = (t * 0.7) % 1;
    const lidClose =
      blinkCycle < 0.35
        ? blinkCycle / 0.35
        : blinkCycle < 0.55
          ? 1
          : Math.max(0, 1 - (blinkCycle - 0.55) / 0.35);
    const effectiveClose = isCompletePhase ? lidClose : lidClose * 0.52;

    // Eye outline
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - 160, cy);
    ctx.quadraticCurveTo(cx, cy - 95, cx + 160, cy);
    ctx.quadraticCurveTo(cx, cy + 95, cx - 160, cy);
    ctx.closePath();
    ctx.fillStyle = '#e2faf7';
    ctx.fill();
    ctx.clip();

    // Iris & pupil
    ctx.fillStyle = '#0f766e';
    ctx.beginPath();
    ctx.arc(cx, cy, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.fill();

    // Tear film moisture sheen (golden lipid layer when complete blinking)
    ctx.fillStyle = isCompletePhase
      ? 'rgba(45, 212, 191, 0.32)'
      : 'rgba(244, 63, 94, 0.22)';
    ctx.fillRect(cx - 170, cy + (isCompletePhase ? -95 : 18), 340, 190);

    // Upper eyelid sweeping down
    const lidY = cy - 98 + effectiveClose * 196;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(cx - 170, cy - 110, 340, lidY - (cy - 110));
    ctx.strokeStyle = isCompletePhase ? '#34d399' : '#f59e0b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 170, lidY);
    ctx.lineTo(cx + 170, lidY);
    ctx.stroke();
    ctx.restore();

    // Outer almond contour
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 160, cy);
    ctx.quadraticCurveTo(cx, cy - 95, cx + 160, cy);
    ctx.quadraticCurveTo(cx, cy + 95, cx - 160, cy);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = isCompletePhase ? '#6ee7b7' : '#fbbf24';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(
      isCompletePhase
        ? 'COMPLETE SQUEEZE-BLINK — FULL LIPID & TEAR SEAL'
        : 'PARTIAL SCREEN BLINK — LOWER CORNEA DRIES OUT',
      cx,
      42
    );
    ctx.textAlign = 'start';
  } else if (videoId === 'extraocular_motion') {
    const cx = w * 0.5;
    const cy = h * 0.52;
    const isSaccade = progress >= 0.5;
    let tx = 0;
    let ty = 0;
    if (isSaccade) {
      const step = Math.floor(t * 1.4) % 4;
      const pts = [
        { x: 34, y: -18 },
        { x: -34, y: -18 },
        { x: 34, y: 18 },
        { x: -34, y: 18 },
      ];
      tx = pts[step].x;
      ty = pts[step].y;
    } else {
      tx = Math.sin(t * 2.1) * 36;
      ty = Math.sin(t * 4.2) * 18;
    }

    // 4 Rectus muscles around globe
    const muscles = [
      { label: 'Superior Rectus', x: cx, y: cy - 110, active: ty < -8 },
      { label: 'Inferior Rectus', x: cx, y: cy + 110, active: ty > 8 },
      { label: 'Lateral Rectus', x: cx + 130, y: cy, active: tx > 12 },
      { label: 'Medial Rectus', x: cx - 130, y: cy, active: tx < -12 },
    ];
    muscles.forEach((m) => {
      ctx.fillStyle = m.active ? 'rgba(52, 211, 153, 0.35)' : 'rgba(139, 92, 246, 0.18)';
      ctx.strokeStyle = m.active ? '#34d399' : '#8b5cf6';
      ctx.lineWidth = m.active ? 3 : 1.5;
      ctx.beginPath();
      ctx.roundRect(m.x - 56, m.y - 16, 112, 32, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = m.active ? '#ecfdf5' : '#cbd5e1';
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(m.label, m.x, m.y + 4);
    });

    // Globe + moving iris
    ctx.fillStyle = '#e2faf7';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0d9488';
    ctx.beginPath();
    ctx.arc(cx + tx * 0.75, cy + ty * 0.75, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.arc(cx + tx * 0.75, cy + ty * 0.75, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isSaccade ? '#c4b5fd' : '#5eead4';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(
      isSaccade
        ? 'SACCADIC EYE JUMPS — RAPID TARGET LOCK'
        : 'SMOOTH PURSUIT — FLUID CONTINUOUS TRACKING',
      cx,
      36
    );
    ctx.textAlign = 'start';
  } else if (videoId === 'color_cones') {
    const cones = [
      { label: 'L-Cone (Red 560nm)', color: '#f43f5e', x: w * 0.28, amp: 0.55 + 0.4 * Math.sin(t * 2.2) },
      { label: 'M-Cone (Green 530nm)', color: '#10b981', x: w * 0.5, amp: 0.55 + 0.4 * Math.sin(t * 2.2 + 2.1) },
      { label: 'S-Cone (Blue 420nm)', color: '#38bdf8', x: w * 0.72, amp: 0.55 + 0.4 * Math.sin(t * 2.2 + 4.2) },
    ];

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText('TRICHROMATIC PHOTORECEPTOR RESPONSE (L / M / S CONES)', w * 0.5, 40);

    cones.forEach((c) => {
      // Incoming wave
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let y = 70; y <= 185; y += 4) {
        const x = c.x + Math.sin(y * 0.14 - t * 6) * (10 * c.amp);
        if (y === 70) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Cone cell shape
      ctx.fillStyle = c.color;
      ctx.globalAlpha = 0.25 + c.amp * 0.7;
      ctx.beginPath();
      ctx.moveTo(c.x, 190);
      ctx.lineTo(c.x - 28, 275);
      ctx.lineTo(c.x + 28, 275);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.fillText(c.label, c.x, 302);
      ctx.fillStyle = c.color;
      ctx.font = '700 12px monospace';
      ctx.fillText(`${Math.round(c.amp * 100)}%`, c.x, 322);
    });
    ctx.textAlign = 'start';
  } else {
    // binocular_fusion
    const targetY = 76 + (0.5 + 0.5 * Math.sin(t * 1.4)) * 115;
    const leftEye = { x: w * 0.34, y: h * 0.76 };
    const rightEye = { x: w * 0.66, y: h * 0.76 };
    const target = { x: w * 0.5, y: targetY };

    // Gaze sight lines converging on target
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.75)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(leftEye.x, leftEye.y);
    ctx.lineTo(target.x, target.y);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(34, 211, 238, 0.75)';
    ctx.beginPath();
    ctx.moveTo(rightEye.x, rightEye.y);
    ctx.lineTo(target.x, target.y);
    ctx.stroke();

    // Target sphere
    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.arc(target.x, target.y, 14, 0, Math.PI * 2);
    ctx.fill();

    // Left & Right Eyes rotating smoothly toward target
    [
      { eye: leftEye, label: 'Left Eye', color: '#fb7185' },
      { eye: rightEye, label: 'Right Eye', color: '#38bdf8' },
    ].forEach(({ eye, label, color }) => {
      const ang = Math.atan2(target.y - eye.y, target.x - eye.x);
      ctx.fillStyle = '#e2faf7';
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(eye.x, eye.y, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f766e';
      ctx.beginPath();
      ctx.arc(eye.x + Math.cos(ang) * 18, eye.y + Math.sin(ang) * 18, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#020617';
      ctx.beginPath();
      ctx.arc(eye.x + Math.cos(ang) * 20, eye.y + Math.sin(ang) * 20, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, eye.x, eye.y + 54);
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fcd34d';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(
      targetY > 135
        ? 'NEAR CONVERGENCE — EYES TURN SMOOTHLY INWARD'
        : 'FAR DIVERGENCE — EYES RELAX TOWARD PARALLEL',
      w * 0.5,
      36
    );
    ctx.textAlign = 'start';
  }
}

interface InAppVisionVideosProps {
  isPro: boolean;
}

export default function InAppVisionVideos({ isPro }: InAppVisionVideosProps) {
  const [activeVideoId, setActiveVideoId] = useState<VideoId>('light_journey');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastSpokenChapterRef = useRef<string>('');

  const activeVideo = useMemo(
    () => VISION_VIDEOS.find((v) => v.id === activeVideoId) ?? VISION_VIDEOS[0],
    [activeVideoId]
  );

  const isLocked = activeVideo.isProOnly && !isPro;

  const currentChapter = useMemo(() => {
    let found = activeVideo.chapters[0];
    for (const ch of activeVideo.chapters) {
      if (currentTime >= ch.atSeconds) found = ch;
    }
    return found;
  }, [activeVideo, currentTime]);

  // Reset playback when switching videos
  function selectVideo(id: VideoId, autoPlay = false) {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    lastSpokenChapterRef.current = '';
    setActiveVideoId(id);
    setCurrentTime(0);
    const chosen = VISION_VIDEOS.find((v) => v.id === id);
    const locked = Boolean(chosen?.isProOnly && !isPro);
    setIsPlaying(autoPlay && !locked);
  }

  // Optional browser speech synthesis narration synced to chapter changes
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (!isPlaying || !voiceEnabled || isLocked) {
      window.speechSynthesis.cancel();
      return;
    }
    const key = `${activeVideo.id}:${currentChapter.atSeconds}`;
    if (lastSpokenChapterRef.current !== key) {
      lastSpokenChapterRef.current = key;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(currentChapter.caption);
      utter.rate = 0.98;
      window.speechSynthesis.speak(utter);
    }
  }, [activeVideo.id, currentChapter, isPlaying, voiceEnabled, isLocked]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // 60fps Canvas rendering loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    drawVisionFrame(ctx, activeVideo.id, currentTime, activeVideo.durationSeconds);

    if (!isPlaying || isLocked) return;

    let rafId = 0;
    let lastTs = performance.now();

    const loop = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;

      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= activeVideo.durationSeconds) {
          setIsPlaying(false);
          return activeVideo.durationSeconds;
        }
        return next;
      });
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [activeVideo, currentTime, isPlaying, isLocked]);

  return (
    <section id="vision-videos" className="scroll-mt-24 rounded-3xl glass-panel p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wider text-teal-400 font-semibold">
            Watch Right Inside TherapiStrain
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-white mt-0.5">
            In-App Vision Science Video Library
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Interactive animated explainers with live chapter captions and optional voice narration—play directly in the app without leaving.
          </p>
        </div>
        <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-mono text-emerald-200">
          6 Playable Videos (4 Free · 2 Pro)
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main In-App Theater Player */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative overflow-hidden rounded-2xl border border-white/[0.1] bg-slate-950 shadow-2xl">
            <canvas
              ref={canvasRef}
              width={640}
              height={360}
              className="w-full aspect-video block"
            />

            {/* Pro Lock Overlay if user clicks a Pro video without Pro */}
            {isLocked && (
              <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center gap-3">
                <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-200">
                  TherapiStrain Pro Video
                </span>
                <h3 className="text-lg font-bold text-white">
                  {activeVideo.title}
                </h3>
                <p className="text-xs text-slate-300 max-w-md">
                  Unlock Pro color-vision &amp; binocular video explainers, all Pro drills, and guided coaching recordings.
                </p>
                <Link
                  href="/pro"
                  className="rounded-full bg-gradient-to-r from-amber-400 via-amber-500 to-emerald-500 px-5 py-2 text-xs font-bold text-slate-950 hover:brightness-110 transition"
                >
                  Compare Pro Plans &rarr;
                </Link>
              </div>
            )}

            {/* Center Play Button Overlay when paused & unlocked */}
            {!isLocked && !isPlaying && (
              <button
                type="button"
                aria-label={`Play ${activeVideo.title}`}
                onClick={() => {
                  if (currentTime >= activeVideo.durationSeconds) {
                    setCurrentTime(0);
                  }
                  setIsPlaying(true);
                }}
                className="absolute inset-0 flex items-center justify-center bg-slate-950/25 hover:bg-slate-950/15 transition group"
              >
                <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/90 text-slate-950 text-2xl pl-1 shadow-[0_0_32px_rgba(16,185,129,0.75)] group-hover:scale-110 transition-transform">
                  ▶
                </span>
              </button>
            )}
          </div>

          {/* Player Controls & Scrubber */}
          <div className="rounded-2xl border border-white/[0.08] bg-slate-950/75 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={() => {
                    if (currentTime >= activeVideo.durationSeconds) {
                      setCurrentTime(0);
                    }
                    setIsPlaying((p) => !p);
                  }}
                  className="btn-fluid-primary rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
                >
                  {isPlaying ? '⏸ Pause' : '▶ Play Video'}
                </button>
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={() => {
                    lastSpokenChapterRef.current = '';
                    setCurrentTime(0);
                    setIsPlaying(true);
                  }}
                  className="rounded-full border border-white/[0.1] bg-slate-900 px-3 py-1.5 text-xs text-slate-300 hover:text-white transition disabled:opacity-40"
                >
                  ↺ Replay
                </button>
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={() => setVoiceEnabled((v) => !v)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition disabled:opacity-40 ${
                    voiceEnabled
                      ? 'border-teal-400/50 bg-teal-500/20 text-teal-200'
                      : 'border-white/[0.1] bg-slate-900 text-slate-400 hover:text-white'
                  }`}
                >
                  {voiceEnabled ? '🔊 Voice On' : '🔇 Voice Off'}
                </button>
              </div>

              <span className="text-xs font-mono text-slate-300 tabular-nums">
                {formatTime(currentTime)} / {formatTime(activeVideo.durationSeconds)}
              </span>
            </div>

            <input
              type="range"
              aria-label="Video playback timeline"
              min={0}
              max={activeVideo.durationSeconds}
              step={0.1}
              disabled={isLocked}
              value={currentTime}
              onChange={(e) => {
                lastSpokenChapterRef.current = '';
                setCurrentTime(Number(e.target.value));
              }}
              className="fluid-range w-full"
            />

            {/* Live Synchronized Caption Box */}
            <div className="rounded-xl border border-teal-400/20 bg-slate-900/80 p-3.5 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-teal-300">
                {currentChapter.heading}
              </p>
              <p className="text-xs text-slate-200 leading-relaxed">
                {currentChapter.caption}
              </p>
            </div>
          </div>
        </div>

        {/* Playlist of All 6 In-App Videos */}
        <div className="lg:col-span-5 space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Select a Video to Play In-App
          </p>
          {VISION_VIDEOS.map((video) => {
            const selected = video.id === activeVideoId;
            const locked = video.isProOnly && !isPro;
            return (
              <button
                key={video.id}
                type="button"
                onClick={() => selectVideo(video.id, true)}
                className={`w-full text-left rounded-2xl border p-3.5 transition-all flex items-start justify-between gap-3 ${
                  selected
                    ? 'border-teal-400/60 bg-teal-500/15 shadow-[0_0_20px_-8px_rgba(20,184,166,0.6)]'
                    : 'border-white/[0.08] bg-slate-950/60 hover:border-white/25 hover:bg-slate-900/70'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-teal-300">
                      {video.category}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">
                      {formatTime(video.durationSeconds)}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-white leading-snug">
                    {video.title}
                  </p>
                  <p className="text-[11px] text-slate-400 line-clamp-2">
                    {video.summary}
                  </p>
                </div>

                <span
                  className={`shrink-0 mt-1 inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                    locked
                      ? 'border border-amber-400/40 bg-amber-500/15 text-amber-300'
                      : selected && isPlaying
                        ? 'bg-emerald-500 text-slate-950'
                        : 'border border-teal-400/35 bg-teal-500/15 text-teal-200'
                  }`}
                >
                  {locked ? '★' : selected && isPlaying ? '❚❚' : '▶'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
