import { useId } from 'react';

interface TherapiStrainMarkProps {
  className?: string;
}

/**
 * Static standalone app icon emblem featuring the eye-topped "i" monogram.
 */
export function TherapiStrainMark({
  className = 'h-9 w-9',
}: TherapiStrainMarkProps) {
  const uid = useId().replace(/:/g, '');

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`${className} shrink-0 drop-shadow-[0_0_12px_rgba(20,184,166,0.35)]`}
    >
      <defs>
        <linearGradient
          id={`${uid}-bg`}
          x1="0"
          y1="0"
          x2="64"
          y2="64"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#0a2530" />
          <stop offset="55%" stopColor="#05131f" />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>
        <linearGradient
          id={`${uid}-rim`}
          x1="4"
          y1="4"
          x2="60"
          y2="60"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#34d399" stopOpacity="0.9" />
          <stop offset="50%" stopColor="#2dd4bf" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient
          id={`${uid}-eyeStroke`}
          x1="10"
          y1="22"
          x2="54"
          y2="22"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#6ee7b7" />
          <stop offset="50%" stopColor="#2dd4bf" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
        <radialGradient id={`${uid}-iris`} cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#a7f3d0" />
          <stop offset="48%" stopColor="#14b8a6" />
          <stop offset="100%" stopColor="#0369a1" />
        </radialGradient>
        <linearGradient
          id={`${uid}-stem`}
          x1="32"
          y1="35"
          x2="32"
          y2="54"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#6ee7b7" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
      </defs>

      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="16"
        fill={`url(#${uid}-bg)`}
        stroke={`url(#${uid}-rim)`}
        strokeWidth="2.4"
      />
      <path
        d="M11 22.5 C18 12, 46 12, 53 22.5 C46 33, 18 33, 11 22.5 Z"
        fill="#03111c"
        stroke={`url(#${uid}-eyeStroke)`}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="22.5" r="7.2" fill={`url(#${uid}-iris)`} />
      <circle cx="32" cy="22.5" r="3.4" fill="#020617" />
      <circle cx="34.5" cy="20.1" r="1.65" fill="#ffffff" />
      <circle cx="29.9" cy="24.6" r="0.8" fill="#ffffff" fillOpacity="0.72" />
      <rect
        x="27.5"
        y="36.5"
        width="9"
        height="17.5"
        rx="4.5"
        fill={`url(#${uid}-stem)`}
      />
    </svg>
  );
}

interface TherapiStrainLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showMark?: boolean;
  animateEye?: boolean;
  subtitle?: string;
}

const SIZE_CLASSES = {
  sm: {
    text: 'text-lg',
    mark: 'h-8 w-8',
    subtitle: 'text-[10px]',
    gap: 'gap-2.5',
  },
  md: {
    text: 'text-xl',
    mark: 'h-9 w-9',
    subtitle: 'text-[10px]',
    gap: 'gap-2.5',
  },
  lg: {
    text: 'text-2xl',
    mark: 'h-11 w-11',
    subtitle: 'text-[11px]',
    gap: 'gap-3',
  },
  xl: {
    text: 'text-3xl sm:text-4xl',
    mark: 'h-12 w-12 sm:h-14 sm:w-14',
    subtitle: 'text-xs',
    gap: 'gap-3.5',
  },
} as const;

/**
 * Primary "TherapiStrain" wordmark featuring a glowing eye symbol
 * for the dot (tittle) of the central lowercase "i".
 * Pass animateEye={true} on the single main page logo to enable
 * smooth up/down motion, rolling gaze, and natural blinking.
 */
export function TherapiStrainLogo({
  size = 'md',
  showMark = false,
  animateEye = false,
  subtitle,
}: TherapiStrainLogoProps) {
  const uid = useId().replace(/:/g, '');
  const cfg = SIZE_CLASSES[size];

  return (
    <span className={`inline-flex items-center ${cfg.gap} select-none`}>
      {showMark && <TherapiStrainMark className={cfg.mark} />}

      <span className="inline-flex flex-col leading-none">
        <span
          aria-label="TherapiStrain"
          className={`inline-flex items-baseline font-extrabold tracking-[-0.035em] leading-none pt-[0.36em] ${cfg.text}`}
        >
          <span className="text-white">Therap</span>

          {/* Pivotal lowercase "i" using dotless ı + prominent glowing Eye as its dot */}
          <span className="relative inline-flex justify-center px-[0.30em]">
            <svg
              viewBox="0 0 38 22"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[0.74em] w-[0.94em] h-[0.54em] overflow-visible drop-shadow-[0_0_10px_rgba(45,212,191,0.9)]"
            >
              <defs>
                <linearGradient
                  id={`${uid}-wordEye`}
                  x1="2"
                  y1="11"
                  x2="36"
                  y2="11"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#6ee7b7" />
                  <stop offset="50%" stopColor="#2dd4bf" />
                  <stop offset="100%" stopColor="#38bdf8" />
                </linearGradient>
                <radialGradient id={`${uid}-wordSclera`} cx="50%" cy="45%" r="60%">
                  <stop offset="0%" stopColor="#f0fdfa" />
                  <stop offset="65%" stopColor="#ccfbf1" />
                  <stop offset="100%" stopColor="#99f6e4" />
                </radialGradient>
                <radialGradient id={`${uid}-wordIris`} cx="45%" cy="40%" r="58%">
                  <stop offset="0%" stopColor="#2dd4bf" />
                  <stop offset="55%" stopColor="#0f766e" />
                  <stop offset="100%" stopColor="#0c4a6e" />
                </radialGradient>
                <clipPath id={`${uid}-wordClip`}>
                  <path d="M3.2 11 C8.4 3, 29.6 3, 34.8 11 C29.6 19, 8.4 19, 3.2 11 Z" />
                </clipPath>
              </defs>

              <g className={animateEye ? 'logo-eye-float' : undefined}>
                <ellipse
                  cx="19"
                  cy="11"
                  rx="15"
                  ry="8"
                  fill="#14b8a6"
                  fillOpacity="0.22"
                />
                <g className={animateEye ? 'logo-eye-blink' : undefined}>
                  <path
                    d="M2.2 11 C8 1.8, 30 1.8, 35.8 11 C30 20.2, 8 20.2, 2.2 11 Z"
                    fill={`url(#${uid}-wordSclera)`}
                    stroke={`url(#${uid}-wordEye)`}
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  <g clipPath={`url(#${uid}-wordClip)`}>
                    <g className={animateEye ? 'logo-word-eye-roll' : undefined}>
                      <circle cx="19" cy="11" r="6.4" fill={`url(#${uid}-wordIris)`} />
                      <circle cx="19" cy="11" r="3.4" fill="#020617" />
                      <circle cx="21.3" cy="8.7" r="1.5" fill="#ffffff" />
                      <circle
                        cx="16.9"
                        cy="13.1"
                        r="0.75"
                        fill="#ffffff"
                        fillOpacity="0.8"
                      />
                    </g>
                  </g>
                </g>
              </g>
            </svg>
            <span
              aria-hidden="true"
              className="bg-gradient-to-b from-emerald-300 via-teal-300 to-cyan-400 bg-clip-text text-transparent"
            >
              &#305;
            </span>
          </span>

          <span className="bg-gradient-to-r from-emerald-300 via-teal-200 to-sky-300 bg-clip-text text-transparent">
            Strain
          </span>
        </span>

        {subtitle && (
          <span
            className={`${cfg.subtitle} whitespace-nowrap text-teal-400/90 font-medium tracking-wide mt-1`}
          >
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}
