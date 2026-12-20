import React, { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BarChart3,
  BookOpen,
  CalendarRange,
  Clock,
  FlaskConical,
  History,
  LayoutGrid,
  Leaf,
  MapPin,
  Menu,
  MessageSquareCode,
  Moon,
  Network,
  Settings,
  Sun,
  Trash2,
  User,
  X,
} from 'lucide-react'
import { EcoCollectLogo } from '../components/Logo'

export type PageKey =
  | 'overview'
  | 'bins'
  | 'agents'
  | 'schedule'
  | 'route'
  | 'communication'
  | 'lab'
  | 'analytics'
  | 'history'
  | 'settings'
  | 'about'

const NAV_GROUPS: Array<{
  label: string
  items: Array<{ key: PageKey; label: string; subtitle: string; icon: React.ComponentType<{ className?: string }> }>
}> = [
  {
    label: 'Operations',
    items: [
      { key: 'overview', label: 'Overview', subtitle: 'Operational summary & fleet telemetry', icon: LayoutGrid },
      { key: 'bins', label: 'Smart Bins', subtitle: 'Simulated sensor inventory & status', icon: Trash2 },
      { key: 'schedule', label: 'Collection Schedule', subtitle: 'Utility-ranked collection queue', icon: CalendarRange },
      { key: 'route', label: 'Route Optimization', subtitle: 'Capacity-aware Nearest Neighbor dispatch', icon: MapPin },
    ],
  },
  {
    label: 'Multi-Agent System',
    items: [
      { key: 'agents', label: 'Intelligent Agents', subtitle: 'Autonomous architecture & PEAS profiles', icon: Network },
      { key: 'communication', label: 'Agent Communication', subtitle: 'Persisted FIPA-ACL message bus log', icon: MessageSquareCode },
      { key: 'lab', label: 'Simulation Lab', subtitle: 'Scenario runner & step-by-step control', icon: FlaskConical },
    ],
  },
  {
    label: 'Insights & System',
    items: [
      { key: 'analytics', label: 'Performance Analytics', subtitle: 'Baseline A & B comparative evaluation', icon: BarChart3 },
      { key: 'history', label: 'Collection History', subtitle: 'Audit ledger & report exports', icon: History },
      { key: 'settings', label: 'Settings', subtitle: 'Thresholds, capacity & seed configuration', icon: Settings },
      { key: 'about', label: 'About', subtitle: 'Methodology, scope & limitations', icon: BookOpen },
    ],
  },
]

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items)

interface DashboardLayoutProps {
  page: PageKey
  onNavigate: (page: PageKey) => void
  dark: boolean
  onToggleTheme: () => void
  simulatedTime?: string
  children: React.ReactNode
}

export function DashboardLayout({
  page,
  onNavigate,
  dark,
  onToggleTheme,
  simulatedTime,
  children,
}: DashboardLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const currentNav = ALL_NAV_ITEMS.find((n) => n.key === page) ?? ALL_NAV_ITEMS[0]

  const sidebarContent = (
    <div className="relative flex flex-col h-full bg-gradient-to-b from-[#062d2b] via-[#062726] to-[#041d1c] text-emerald-100/80 border-r border-emerald-500/15 overflow-hidden">
      {/* Brand header */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        onClick={() => {
          onNavigate('overview')
          setMobileOpen(false)
        }}
        className="relative z-10 flex items-center gap-3 px-4 h-[74px] text-left border-b border-emerald-400/10 hover:bg-white/[0.03] transition-colors"
      >
        <motion.div whileHover={{ rotate: [-3, 3, 0] }} transition={{ duration: 0.4 }}>
          <EcoCollectLogo className="w-11 h-11" />
        </motion.div>
        <div className="min-w-0">
          <div className="font-display font-extrabold text-[19px] tracking-tight leading-none">
            <span className="text-white">Eco</span>
            <span className="text-emerald-400">Collect</span>
          </div>
          <div className="text-[10.5px] font-medium text-emerald-200/70 leading-tight mt-1 truncate">
            Intelligent Waste Management
          </div>
        </div>
      </motion.button>

      {/* Grouped navigation */}
      <nav className="relative z-10 flex-1 overflow-y-auto px-3 py-3.5 space-y-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-200/40">
              {group.label}
            </div>
            <div className="space-y-1">
              {group.items.map(({ key, label, icon: Icon }) => {
                const active = page === key
                return (
                  <motion.button
                    key={key}
                    type="button"
                    whileHover={{ x: 2 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      onNavigate(key)
                      setMobileOpen(false)
                    }}
                    className={`relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all ${
                      active
                        ? 'text-white bg-gradient-to-r from-emerald-500 to-green-500 shadow-[0_4px_14px_rgba(16,185,129,0.35)]'
                        : 'text-emerald-100/75 hover:text-white hover:bg-white/[0.06]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-white' : 'text-emerald-300/70'
                      }`}
                    />
                    <span className="truncate">{label}</span>
                  </motion.button>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Decorative eco-city & recycling truck footer */}
      <div className="relative z-10 pt-1">
        <svg
          viewBox="0 0 260 104"
          className="w-full h-[94px] block select-none pointer-events-none"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="sb-hill-1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#16a34a" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#059669" stopOpacity="0.85" />
            </linearGradient>
            <linearGradient id="sb-hill-2" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#22c55e" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#15803d" stopOpacity="0.98" />
            </linearGradient>
          </defs>
          {/* Distant skyline */}
          <g fill="#10b981" fillOpacity="0.18">
            <rect x="18" y="34" width="16" height="44" rx="2" />
            <rect x="38" y="22" width="20" height="56" rx="2" />
            <rect x="62" y="38" width="15" height="40" rx="2" />
            <rect x="82" y="28" width="18" height="50" rx="2" />
            <rect x="106" y="40" width="16" height="38" rx="2" />
          </g>
          {/* Rolling hills */}
          <path d="M0 74 Q75 52 155 72 T260 62 L260 104 L0 104 Z" fill="url(#sb-hill-1)" />
          <path d="M0 84 Q95 66 190 82 T260 76 L260 104 L0 104 Z" fill="url(#sb-hill-2)" />
          {/* Trees */}
          <circle cx="222" cy="54" r="18" fill="#22c55e" fillOpacity="0.85" />
          <circle cx="204" cy="64" r="12" fill="#16a34a" />
          <circle cx="32" cy="64" r="11" fill="#16a34a" />
          {/* Recycling Truck */}
          <g transform="translate(86, 44)">
            <rect x="0" y="4" width="60" height="34" rx="5" fill="#22c55e" />
            <rect x="4" y="8" width="52" height="26" rx="3" fill="#16a34a" />
            <path d="M30 14 L35 24 H25 Z" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M62 14 H76 C80 14 83 17 84 21 L86 33 C86 36 83 38 79 38 H62 Z" fill="#15803d" />
            <path d="M65 18 H75 L78 26 H65 Z" fill="#bbf7d0" />
            <circle cx="16" cy="40" r="7" fill="#0f172a" />
            <circle cx="16" cy="40" r="3" fill="#e2e8f0" />
            <circle cx="72" cy="40" r="7" fill="#0f172a" />
            <circle cx="72" cy="40" r="3" fill="#e2e8f0" />
          </g>
        </svg>
        <div className="px-4 py-2.5 bg-[#041d1c] border-t border-emerald-500/15 flex items-center gap-2 text-[11px] text-emerald-100/90 font-medium">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
          </span>
          Engine Ready · 3 Agents
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex bg-[#f6faf7] dark:bg-navy-950 text-slate-900 dark:text-slate-100">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 max-w-[80vw] h-full shadow-2xl">{sidebarContent}</div>
          <button
            type="button"
            className="flex-1 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="relative sticky top-0 z-30 bg-white/90 dark:bg-navy-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-emerald-950/80 px-4 lg:px-8 h-16 flex items-center justify-between gap-4 overflow-hidden">
          {/* Subtle centered eco-city silhouette */}
          <svg
            viewBox="0 0 260 56"
            className="hidden xl:block pointer-events-none select-none absolute left-1/2 -translate-x-1/2 bottom-0 w-64 h-12 opacity-65 dark:opacity-25"
          >
            <g fill="#10b981" fillOpacity="0.24">
              <rect x="48" y="20" width="14" height="36" rx="2" />
              <rect x="66" y="10" width="18" height="46" rx="2" />
              <rect x="88" y="24" width="14" height="32" rx="2" />
              <rect x="106" y="14" width="18" height="42" rx="2" />
              <rect x="128" y="22" width="16" height="34" rx="2" />
            </g>
            <circle cx="176" cy="24" r="14" fill="#22c55e" fillOpacity="0.7" />
            <rect x="174.5" y="34" width="3" height="18" fill="#15803d" />
            <circle cx="158" cy="34" r="9" fill="#16a34a" fillOpacity="0.75" />
            <path d="M10 56 Q130 38 250 56 Z" fill="#22c55e" fillOpacity="0.5" />
          </svg>

          <div className="relative z-10 flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            <span className="hidden sm:flex w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 items-center justify-center shrink-0">
              <currentNav.icon className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h1 className="text-[18px] font-extrabold tracking-tight truncate flex items-center gap-1.5">
                {currentNav.label}
                {page === 'overview' && <Leaf className="w-4 h-4 text-emerald-500 shrink-0" />}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block truncate">
                {currentNav.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {simulatedTime && (
              <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-white dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/70 shadow-2xs tabular-nums">
                <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                {simulatedTime.replace('T', ' ').slice(0, 16)}
              </span>
            )}
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-500/25">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Simulated Environment
            </span>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center p-1 rounded-full bg-slate-100 dark:bg-emerald-950/80 border border-slate-200/80 dark:border-emerald-800/60 transition-colors"
              title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle theme"
            >
              <span
                className={`p-1.5 rounded-full transition-all ${
                  !dark ? 'bg-amber-400/20 text-amber-500 shadow-xs' : 'text-slate-400'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
              </span>
              <span
                className={`p-1.5 rounded-full transition-all ${
                  dark ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-400'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
              </span>
            </button>
            <div
              className="hidden sm:flex w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 items-center justify-center ring-2 ring-emerald-500/20"
              title="Municipal Operator"
            >
              <User className="w-4 h-4" />
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-[1440px] w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={page}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}
