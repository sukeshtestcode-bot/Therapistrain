'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

export type NavTabId =
  | 'home'
  | 'plan'
  | 'activity'
  | 'articles'
  | 'comfort'
  | 'settings'
  | 'pro';

interface DropdownItem {
  label: string;
  description: string;
  href: string;
  badge?: string;
}

interface NavTabConfig {
  id: Exclude<NavTabId, 'pro'>;
  label: string;
  href: string;
  alignRight?: boolean;
  items: readonly DropdownItem[];
}

const NAV_TABS: readonly NavTabConfig[] = [
  {
    id: 'home',
    label: 'Workouts',
    href: '/',
    items: [
      {
        label: '3-Minute Daily Workout',
        description: 'Guided 3-drill daily routine',
        href: '/workout/daily',
      },
      {
        label: 'Regular Version',
        description: '12 dynamic visual training games',
        href: '/?tab=regular#workout-tabs',
        badge: '12',
      },
      {
        label: 'Pro Version',
        description: '7 Pro-exclusive reflex, binocular & color drills',
        href: '/?tab=pro#workout-tabs',
        badge: '7 Pro',
      },
      {
        label: 'Color Blindness',
        description: 'Ishihara dot plates, hue finder & Tritan radar',
        href: '/?tab=color#workout-tabs',
        badge: '5',
      },
      {
        label: 'Calm Screen Recovery',
        description: 'Squeeze-Blink Coach & 20-20-20 Focus Reset',
        href: '/?tab=recovery#workout-tabs',
        badge: '2',
      },
      {
        label: 'Favorite Games',
        description: 'Quick-launch your saved favorite vision drills',
        href: '/?tab=favorites#workout-tabs',
        badge: '♥',
      },
    ],
  },
  {
    id: 'plan',
    label: 'Weekly Plan',
    href: '/plan',
    items: [
      {
        label: 'Quick-Start Templates',
        description: 'Screen Comfort, Agility, Balanced & Color presets',
        href: '/plan#plan-templates',
      },
      {
        label: '7-Day Schedule Builder',
        description: 'Customize Monday through Sunday drills & notes',
        href: '/plan#schedule-grid',
      },
      {
        label: "Run Today's Planned Session",
        description: "Launch today's custom multi-drill sequence",
        href: '/workout/plan',
      },
    ],
  },
  {
    id: 'activity',
    label: 'Activity',
    href: '/activity',
    items: [
      {
        label: 'Telemetry Overview',
        description: 'Total sessions, time, accuracy & reaction speed',
        href: '/activity#activity-metrics',
      },
      {
        label: 'Recent Training Sessions',
        description: 'Complete session history & streak log',
        href: '/activity#recent-sessions',
      },
    ],
  },
  {
    id: 'articles',
    label: 'Details of Vision',
    href: '/articles',
    items: [
      {
        label: 'Anatomy of the Human Eye',
        description: 'Interactive 10-component cross-section map',
        href: '/articles#eye-anatomy',
        badge: 'Interactive',
      },
      {
        label: 'In-App Vision Videos',
        description: '6 animated explainers with captions & voice',
        href: '/articles#vision-videos',
        badge: '6 Videos',
      },
      {
        label: 'Eye Anatomy Guides',
        description: 'Retina, rods & cones, cornea, lens & tear film',
        href: '/articles?category=anatomy#research-papers',
      },
      {
        label: 'Research Papers & Studies',
        description: 'Peer-reviewed ophthalmology & vision dossiers',
        href: '/articles?category=research#research-papers',
      },
      {
        label: 'Ergonomics & 20-20-20',
        description: 'Viewing distance, gaze angle & screen fatigue',
        href: '/articles?category=ergonomics#research-papers',
      },
      {
        label: 'Blink Science',
        description: 'Complete vs. partial blinking & tear stability',
        href: '/articles?category=blink_science#research-papers',
      },
      {
        label: 'Training Guides',
        description: 'Saccades, smooth pursuit & MOT science',
        href: '/articles?category=training_guide#research-papers',
      },
    ],
  },
  {
    id: 'comfort',
    label: 'Comfort Log',
    href: '/comfort',
    alignRight: true,
    items: [
      {
        label: "Log Today's Comfort",
        description: 'Fluid sliders for eye strain, dryness & screen hours',
        href: '/comfort#comfort-checkin',
      },
      {
        label: 'Recent Comfort History',
        description: 'Daily visual comfort & dryness trend cards',
        href: '/comfort#comfort-history',
      },
    ],
  },
  {
    id: 'settings',
    label: 'Settings',
    href: '/settings',
    alignRight: true,
    items: [
      {
        label: 'Training Preferences',
        description: 'Display name, daily goal minutes & speed preset',
        href: '/settings#training-preferences',
      },
      {
        label: 'Pro Entitlement & Plans',
        description: 'Compare Regular vs. Pro tiers & recordings',
        href: '/pro',
        badge: 'Pro',
      },
      {
        label: 'Wellness & Privacy Notice',
        description: 'General wellness compliance & zero-video policy',
        href: '/settings#wellness-compliance',
      },
      {
        label: 'Delete Account',
        description: 'Permanently remove profile & history',
        href: '/settings#delete-account',
      },
    ],
  },
];

interface TopNavDropdownsProps {
  activeNav: NavTabId;
}

export default function TopNavDropdowns({ activeNav }: TopNavDropdownsProps) {
  const [openTab, setOpenTab] = useState<string | null>(null);
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenTab(null);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpenTab(null);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  return (
    <nav
      ref={navRef}
      aria-label="Primary navigation"
      className="hidden md:flex items-center gap-0.5 rounded-full border border-white/[0.07] bg-slate-900/60 p-1 text-xs"
    >
      {NAV_TABS.map((tab) => {
        const isActive = activeNav === tab.id;
        const isOpen = openTab === tab.id;

        return (
          <div
            key={tab.id}
            className="relative"
            onMouseEnter={() => setOpenTab(tab.id)}
            onMouseLeave={() => setOpenTab((curr) => (curr === tab.id ? null : curr))}
          >
            <div
              className={`inline-flex items-center rounded-full transition-all duration-200 border ${
                isActive
                  ? 'bg-gradient-to-r from-emerald-500/25 via-teal-500/20 to-sky-500/20 text-white font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] border-teal-400/30'
                  : isOpen
                    ? 'bg-white/[0.07] text-white border-white/[0.1]'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.05] border-transparent'
              }`}
            >
              <Link
                href={tab.href}
                onClick={() => setOpenTab(null)}
                className="whitespace-nowrap pl-3 pr-1 py-1.5"
              >
                {tab.label}
              </Link>
              <button
                type="button"
                aria-label={`${tab.label} menu`}
                aria-expanded={isOpen}
                onClick={() =>
                  setOpenTab((curr) => (curr === tab.id ? null : tab.id))
                }
                className="pr-2.5 pl-0.5 py-1.5 text-slate-400 hover:text-teal-200 transition"
              >
                <svg
                  viewBox="0 0 12 12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={`h-2.5 w-2.5 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-teal-300' : ''
                  }`}
                  aria-hidden="true"
                >
                  <path d="M2.5 4.5L6 8l3.5-3.5" />
                </svg>
              </button>
            </div>

            {/* Frosted Dropdown Menu */}
            {isOpen && (
              <div
                className={`absolute top-full pt-2 z-50 w-72 ${
                  tab.alignRight ? 'right-0' : 'left-0'
                }`}
              >
                <div className="rounded-2xl border border-white/[0.12] bg-slate-950/95 backdrop-blur-2xl p-2 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)] space-y-0.5">
                  <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-teal-400/90 border-b border-white/[0.06] mb-1">
                    {tab.label}
                  </div>
                  {tab.items.map((item) => (
                    <Link
                      key={item.href + item.label}
                      href={item.href}
                      onClick={() => setOpenTab(null)}
                      className="group flex items-start justify-between gap-2 rounded-xl px-3 py-2 hover:bg-white/[0.06] transition"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-100 group-hover:text-teal-200 transition truncate">
                          {item.label}
                        </p>
                        <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                          {item.description}
                        </p>
                      </div>
                      {item.badge && (
                        <span className="shrink-0 mt-0.5 rounded-full border border-teal-400/30 bg-teal-500/15 px-2 py-0.5 text-[10px] font-mono text-teal-200">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}
