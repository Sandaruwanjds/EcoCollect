import React, { useState } from 'react'
import { motion } from 'framer-motion'
import {
  BarChart3,
  BookOpen,
  CalendarRange,
  Clock,
  Container,
  History,
  LayoutGrid,
  Menu,
  Moon,
  Network,
  Route,
  Settings,
  SlidersHorizontal,
  Sun,
  Terminal,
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
      { key: 'bins', label: 'Smart Bins', subtitle: 'Simulated sensor inventory & status', icon: Container },
      { key: 'schedule', label: 'Collection Schedule', subtitle: 'Utility-ranked collection queue', icon: CalendarRange },
      { key: 'route', label: 'Route Optimization', subtitle: 'Capacity-aware Nearest Neighbor dispatch', icon: Route },
    ],
  },
  {
    label: 'Multi-Agent System',
    items: [
      { key: 'agents', label: 'Intelligent Agents', subtitle: 'Autonomous architecture & PEAS profiles', icon: Network },
      { key: 'communication', label: 'Agent Communication', subtitle: 'Persisted FIPA-ACL message bus log', icon: Terminal },
      { key: 'lab', label: 'Simulation Lab', subtitle: 'Scenario runner & step-by-step control', icon: SlidersHorizontal },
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
    <div className="flex flex-col h-full bg-navy-900 text-slate-300 border-r border-white/[0.06]">
      {/* Brand header */}
      <div className="flex items-center gap-3 px-5 h-16 border-b border-white/[0.06]">
        <EcoCollectLogo className="w-8 h-8 shrink-0" />
        <div className="min-w-0">
          <div className="font-display font-bold text-[15px] text-white tracking-tight leading-tight">
            EcoCollect
          </div>
          <div className="text-[11px] text-slate-400 leading-tight truncate">
            Waste Intelligence Platform
          </div>
        </div>
      </div>

      {/* Grouped navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map(({ key, label, icon: Icon }) => {
                const active = page === key
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      onNavigate(key)
                      setMobileOpen(false)
                    }}
                    className={`relative w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                      active
                        ? 'text-white bg-white/[0.08]'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="sidebar-active-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-emerald-500"
                      />
                    )}
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-emerald-400' : 'text-slate-500'}`} />
                    <span className="truncate">{label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer status */}
      <div className="px-4 py-3.5 border-t border-white/[0.06] text-[11px] text-slate-400">
        <div className="flex items-center gap-2 text-slate-200 font-medium">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          Engine Ready · 3 Agents
        </div>
        <div className="mt-1 text-[10px] text-slate-500">Synthetic Academic Dataset</div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex bg-[#f8fafc] dark:bg-navy-950 text-slate-900 dark:text-slate-100">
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
              <h1 className="text-[17px] font-bold tracking-tight truncate">{currentNav.label}</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block truncate">
                {currentNav.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {simulatedTime && (
              <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700/70 tabular-nums">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                {simulatedTime.replace('T', ' ').slice(0, 16)}
              </span>
            )}
            <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-medium bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 ring-1 ring-inset ring-emerald-600/20">
              Simulated Environment
            </span>
            <button
              type="button"
              onClick={onToggleTheme}
              className="p-2 rounded-lg border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle theme"
            >
              {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  )
}
