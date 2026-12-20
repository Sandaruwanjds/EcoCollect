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

      {/* Decorative eco-city footer illustration */}
      <div className="relative z-10 pt-2">
        <svg
          viewBox="0 0 260 88"
          className="w-full h-[76px] block select-none pointer-events-none"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="sb-hill-1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#16a34a" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#059669" stopOpacity="0.85" />
            </linearGradient>
            <linearGradient id="sb-hill-2" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#22c55e" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#15803d" stopOpacity="0.95" />
            </linearGradient>
          </defs>
          {/* Distant skyline silhouettes */}
          <g fill="#10b981" fillOpacity="0.16">
            <rect x="14" y="28" width="16" height="44" rx="2" />
            <rect x="34" y="18" width="20" height="54" rx="2" />
            <rect x="58" y="34" width="14" height="38" rx="2" />
            <rect x="78" y="24" width="18" height="48" rx="2" />
            <rect x="102" y="38" width="16" height="34" rx="2" />
          </g>
          {/* Floating eco leaves */}
          <path d="M196 18 C206 10, 218 14, 212 26 C206 32, 194 28, 196 18 Z" fill="#4ade80" fillOpacity="0.6" />
          <path d="M168 30 C175 24, 184 26, 180 35 C176 40, 166 37, 168 30 Z" fill="#86efac" fillOpacity="0.45" />
          {/* Rolling hills */}
          <path d="M0 64 Q75 40 155 62 T260 52 L260 88 L0 88 Z" fill="url(#sb-hill-1)" />
          <path d="M0 74 Q95 54 190 72 T260 66 L260 88 L0 88 Z" fill="url(#sb-hill-2)" />
        </svg>
        <div className="absolute bottom-2.5 left-4 right-4 flex items-center justify-between text-[11px] text-white/95 font-medium">
          <span className="inline-flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
            </span>
            Engine Ready · 3 Agents
          </span>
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
        <header className="sticky top-0 z-30 bg-white/85 dark:bg-navy-900/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 px-4 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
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
