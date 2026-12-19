import React, { useState } from 'react'
import {
  Activity,
  BarChart3,
  Bot,
  CalendarClock,
  FlaskConical,
  History,
  Info,
  LayoutDashboard,
  MapPin,
  Menu,
  MessageSquare,
  Moon,
  Settings,
  Sun,
  Trash2,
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

const NAV_ITEMS: Array<{ key: PageKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'bins', label: 'Smart Bins', icon: Trash2 },
  { key: 'agents', label: 'Intelligent Agents', icon: Bot },
  { key: 'schedule', label: 'Collection Schedule', icon: CalendarClock },
  { key: 'route', label: 'Route Optimization', icon: MapPin },
  { key: 'communication', label: 'Agent Communication', icon: MessageSquare },
  { key: 'lab', label: 'Simulation Lab', icon: FlaskConical },
  { key: 'analytics', label: 'Performance Analytics', icon: BarChart3 },
  { key: 'history', label: 'Collection History', icon: History },
  { key: 'settings', label: 'Settings', icon: Settings },
  { key: 'about', label: 'About', icon: Info },
]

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

  const currentNav = NAV_ITEMS.find((n) => n.key === page) ?? NAV_ITEMS[0]

  const sidebarContent = (
    <div className="flex flex-col h-full bg-navy-900 text-slate-200">
      <div className="flex items-center gap-3 px-5 py-5 border-b border-white/10">
        <EcoCollectLogo className="w-9 h-9 shrink-0" />
        <div className="min-w-0">
          <div className="font-bold text-white tracking-tight leading-tight">EcoCollect</div>
          <div className="text-[11px] text-emerald-300/90 leading-tight truncate">
            Intelligent Waste Management
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
          const active = page === key
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                onNavigate(key)
                setMobileOpen(false)
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-navy-800 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          )
        })}
      </nav>

      <div className="px-4 py-3 border-t border-white/10 text-[11px] text-slate-400 space-y-1">
        <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
          <Activity className="w-3.5 h-3.5" /> 3 Autonomous Agents
        </div>
        <div>Synthetic Simulated Dataset</div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 max-w-[80vw] h-full shadow-xl">{sidebarContent}</div>
          <button
            type="button"
            className="flex-1 bg-black/50"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          />
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="min-w-0">
              <h1 className="text-lg font-bold tracking-tight truncate">{currentNav.label}</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block truncate">
                EcoCollect — Intelligent Waste Management &amp; Collection System
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {simulatedTime && (
              <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-mono bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                Sim Clock: {simulatedTime.replace('T', ' ').slice(0, 16)}
              </span>
            )}
            <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              Synthetic Data
            </span>
            <button
              type="button"
              onClick={onToggleTheme}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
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
