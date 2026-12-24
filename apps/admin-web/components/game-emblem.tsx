import type { PlayableMode } from '@/lib/games';

interface GameEmblemProps {
  mode: PlayableMode;
  className?: string;
}

export function GameEmblem({ mode, className = 'h-5 w-5' }: GameEmblemProps) {
  switch (mode) {
    case 'teleportation':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="8" strokeOpacity="0.45" />
          <circle cx="12" cy="12" r="3" fill="currentColor" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
        </svg>
      );
    case 'peripheral':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9" strokeDasharray="3 3" strokeOpacity="0.55" />
          <circle cx="12" cy="12" r="4.5" strokeOpacity="0.7" />
          <circle cx="12" cy="12" r="1.5" fill="currentColor" />
          <circle cx="19" cy="7" r="2" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'zigzag':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M3 16l5-8 5 8 5-8 3 4" />
          <circle cx="21" cy="12" r="2" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'tile':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <rect x="3" y="3" width="7.5" height="7.5" rx="2" strokeOpacity="0.55" />
          <rect x="13.5" y="3" width="7.5" height="7.5" rx="2" fill="currentColor" fillOpacity="0.25" />
          <rect x="3" y="13.5" width="7.5" height="7.5" rx="2" strokeOpacity="0.55" />
          <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" strokeOpacity="0.55" />
        </svg>
      );
    case 'depth_3d':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" strokeOpacity="0.35" />
          <circle cx="12" cy="12" r="6" strokeOpacity="0.7" />
          <circle cx="12" cy="12" r="2.5" fill="currentColor" />
        </svg>
      );
    case 'flash_memory':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" fill="currentColor" fillOpacity="0.18" />
        </svg>
      );
    case 'mot_skills':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <circle cx="7" cy="8" r="2.5" fill="currentColor" />
          <circle cx="17" cy="7" r="2.5" strokeOpacity="0.6" />
          <circle cx="16.5" cy="16.5" r="2.5" fill="currentColor" />
          <circle cx="7.5" cy="17" r="2.5" strokeOpacity="0.6" />
          <path d="M9.5 9.5l5 5" strokeOpacity="0.35" strokeDasharray="2 2" />
        </svg>
      );
    case 'infinity_track':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M7.5 16c-2.5 0-4.5-1.8-4.5-4s2-4 4.5-4c2.8 0 4.5 4 4.5 4s1.7 4 4.5 4c2.5 0 4.5-1.8 4.5-4s-2-4-4.5-4c-2.8 0-4.5 4-4.5 4s-1.7 4-4.5 4z" />
          <circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'clock_sweep':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9" strokeOpacity="0.45" />
          <circle cx="12" cy="3" r="1.5" fill="currentColor" stroke="none" />
          <circle cx="21" cy="12" r="1.5" fill="currentColor" stroke="none" />
          <circle cx="12" cy="21" r="1.5" fill="currentColor" stroke="none" />
          <circle cx="3" cy="12" r="1.5" fill="currentColor" stroke="none" />
          <path d="M12 12l4-4" />
        </svg>
      );
    case 'focus_pulse':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9" strokeOpacity="0.25" />
          <circle cx="12" cy="12" r="5.5" strokeOpacity="0.65" />
          <circle cx="12" cy="12" r="2.5" fill="currentColor" />
        </svg>
      );
    case 'reflex_catcher':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M6 4v5M12 3v7M18 5v4" strokeOpacity="0.45" />
          <path d="M12 12l1.6 3.2 3.5.5-2.5 2.5.6 3.5L12 20l-3.2 1.7.6-3.5-2.5-2.5 3.5-.5L12 12z" fill="currentColor" fillOpacity="0.25" />
        </svg>
      );
    case 'mirror_match':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M12 3v18" strokeDasharray="2.5 2.5" strokeOpacity="0.55" />
          <polygon points="4,8 9,12 4,16" fill="currentColor" fillOpacity="0.25" />
          <polygon points="20,8 15,12 20,16" fill="currentColor" fillOpacity="0.25" />
        </svg>
      );
    case 'squeeze_blink':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M2 12c3-5 17-5 20 0-3 5-17 5-20 0z" />
          <circle cx="12" cy="12" r="3" fill="currentColor" fillOpacity="0.35" />
        </svg>
      );
    case 'focus_20_20_20':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9" strokeOpacity="0.45" />
          <path d="M12 7v5l3.5 2" />
        </svg>
      );
    // Pro-Exclusive Emblems
    case 'stroop_reflex':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <circle cx="9.5" cy="10" r="5" strokeOpacity="0.85" />
          <circle cx="14.5" cy="10" r="5" strokeOpacity="0.55" />
          <circle cx="12" cy="14.5" r="5" fill="currentColor" fillOpacity="0.18" />
        </svg>
      );
    case 'dichoptic_chase':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <ellipse cx="12" cy="12" rx="9.5" ry="4.5" transform="rotate(-28 12 12)" strokeOpacity="0.65" />
          <ellipse cx="12" cy="12" rx="9.5" ry="4.5" transform="rotate(28 12 12)" strokeOpacity="0.65" />
          <circle cx="12" cy="12" r="2.5" fill="currentColor" />
        </svg>
      );
    case 'peripheral_dual':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" strokeOpacity="0.4" />
          <rect x="8.5" y="8.5" width="7" height="7" rx="2" fill="currentColor" fillOpacity="0.2" />
          <circle cx="12" cy="2.5" r="1.5" fill="currentColor" stroke="none" />
          <circle cx="21.5" cy="12" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'quantum_sequence':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M4 6h4v4H4zM10 10h4v4h-4zM16 14h4v4h-4z" fill="currentColor" fillOpacity="0.2" />
          <path d="M8 8l2 2M14 12l2 2" />
          <path d="M16 5h4v4M4 15v4h4" strokeOpacity="0.45" />
        </svg>
      );
    // Color Vision / Color Blindness Emblems
    case 'ishihara_plate':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" strokeOpacity="0.45" />
          <circle cx="8.5" cy="9" r="2" fill="currentColor" stroke="none" />
          <circle cx="15" cy="8.5" r="1.6" fill="currentColor" fillOpacity="0.45" stroke="none" />
          <circle cx="12.5" cy="12.5" r="2.2" fill="currentColor" stroke="none" />
          <circle cx="8" cy="14.5" r="1.5" fill="currentColor" fillOpacity="0.45" stroke="none" />
          <circle cx="15.5" cy="15" r="1.9" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'hue_odd_one':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={className} aria-hidden="true">
          <circle cx="7.5" cy="7.5" r="3" strokeOpacity="0.55" />
          <circle cx="16.5" cy="7.5" r="3" strokeOpacity="0.55" />
          <circle cx="7.5" cy="16.5" r="3" strokeOpacity="0.55" />
          <circle cx="16.5" cy="16.5" r="3" fill="currentColor" />
        </svg>
      );
    case 'spectrum_sort':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className={className} aria-hidden="true">
          <rect x="3" y="6" width="3.5" height="12" rx="1.5" fill="currentColor" fillOpacity="0.95" stroke="none" />
          <rect x="8.2" y="6" width="3.5" height="12" rx="1.5" fill="currentColor" fillOpacity="0.65" stroke="none" />
          <rect x="13.4" y="6" width="3.5" height="12" rx="1.5" fill="currentColor" fillOpacity="0.4" stroke="none" />
          <rect x="18.5" y="6" width="3.5" height="12" rx="1.5" fill="currentColor" fillOpacity="0.2" stroke="none" />
        </svg>
      );
    case 'tritan_pulse':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <polygon points="12,3 20,17 4,17" fill="currentColor" fillOpacity="0.16" strokeLinejoin="round" />
          <circle cx="12" cy="13" r="2.2" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'camo_shapes':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" className={className} aria-hidden="true">
          <polygon points="12,3 17,9 12,15 7,9" fill="currentColor" fillOpacity="0.25" />
          <circle cx="6.5" cy="16.5" r="3" strokeOpacity="0.55" />
          <rect x="14.5" y="14" width="5.5" height="5.5" rx="1.2" strokeOpacity="0.55" />
        </svg>
      );
  }
}
