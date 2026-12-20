import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  Layers,
  LayoutGrid,
  List,
  MapPin,
  Save,
  Search,
  SlidersHorizontal,
  Trash2,
  Truck,
  Wind,
  X,
} from 'lucide-react'
import { AnimatedCard, Card, ConditionBadge, StatusBadge } from '../components/Badges'
import { api } from '../services/api'
import type { BinItem } from '../types'

interface SmartBinsPageProps {
  bins: BinItem[]
  onUpdated: () => void
}

const WASTE_PILL: Record<string, string> = {
  GENERAL: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  ORGANIC: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  PAPER: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
  MIXED: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
  RECYCLABLE: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300',
}

function getBinTheme(condition: string, wasteType: string) {
  if (condition === 'CRITICAL') {
    return {
      border: 'border-rose-300/85 dark:border-rose-500/40',
      bar: 'from-rose-500 to-red-500',
      callout: 'bg-rose-50/80 dark:bg-rose-500/10 text-rose-800 dark:text-rose-200 border-rose-200/60 dark:border-rose-500/20',
      infoIcon: 'text-rose-500',
      binMain: '#ef4444',
      binDark: '#b91c1c',
      binLight: '#f87171',
    }
  }
  if (condition === 'HIGH') {
    const isYellowish = wasteType === 'ORGANIC'
    return {
      border: 'border-amber-300/85 dark:border-amber-500/40',
      bar: 'from-amber-500 to-orange-500',
      callout: 'bg-amber-50/80 dark:bg-amber-500/10 text-amber-900 dark:text-amber-200 border-amber-200/60 dark:border-amber-500/20',
      infoIcon: 'text-amber-500',
      binMain: isYellowish ? '#f59e0b' : '#f97316',
      binDark: isYellowish ? '#d97706' : '#c2410c',
      binLight: isYellowish ? '#fbbf24' : '#fb923c',
    }
  }
  if (condition === 'MODERATE') {
    return {
      border: 'border-amber-200/90 dark:border-amber-500/30',
      bar: 'from-amber-400 to-yellow-500',
      callout: 'bg-amber-50/60 dark:bg-amber-500/10 text-slate-700 dark:text-amber-100 border-amber-200/50 dark:border-amber-500/20',
      infoIcon: 'text-amber-500',
      binMain: wasteType === 'PAPER' ? '#2563eb' : '#f59e0b',
      binDark: wasteType === 'PAPER' ? '#1d4ed8' : '#b45309',
      binLight: wasteType === 'PAPER' ? '#60a5fa' : '#fbbf24',
    }
  }
  return {
    border: 'border-emerald-300/85 dark:border-emerald-500/40',
    bar: 'from-emerald-500 to-green-500',
    callout: 'bg-emerald-50/70 dark:bg-emerald-500/10 text-emerald-900 dark:text-emerald-200 border-emerald-200/60 dark:border-emerald-500/20',
    infoIcon: 'text-emerald-500',
    binMain: '#22c55e',
    binDark: '#15803d',
    binLight: '#4ade80',
  }
}

function WasteBinGraphic({
  main,
  dark,
  light,
}: {
  main: string
  dark: string
  light: string
}) {
  return (
    <svg viewBox="0 0 64 82" className="w-14 h-[72px] shrink-0 drop-shadow-sm select-none">
      {/* Lid handle */}
      <rect x="23" y="4" width="18" height="6" rx="3" fill={dark} />
      {/* Lid top */}
      <rect x="8" y="9" width="48" height="9" rx="4" fill={light} />
      <rect x="8" y="14" width="48" height="5" rx="2" fill={dark} fillOpacity="0.35" />
      {/* Bin body */}
      <path d="M12 19 H52 L48 73 C47.7 76 45.4 78 42.4 78 H21.6 C18.6 78 16.3 76 16 73 Z" fill={main} />
      {/* Subtle 3D side shading */}
      <path d="M12 19 H22 L24 78 H21.6 C18.6 78 16.3 76 16 73 Z" fill="#ffffff" fillOpacity="0.16" />
      <path d="M44 19 H52 L48 73 C47.7 76 45.4 78 42.4 78 H41 Z" fill={dark} fillOpacity="0.28" />
      {/* Crisp white recycling triangle icon */}
      <g transform="translate(32, 48)" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M-7 -3 L0 -12 L7 -3" />
        <path d="M9 2 L6 10 L-3 10" />
        <path d="M-6 10 L-9 2 L-4 -5" />
      </g>
    </svg>
  )
}

export function SmartBinsPage({ bins, onUpdated }: SmartBinsPageProps) {
  const [search, setSearch] = useState('')
  const [conditionFilter, setConditionFilter] = useState('ALL')
  const [sortBy, setSortBy] = useState<'id' | 'fill_desc' | 'odor_desc' | 'priority_desc'>('id')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<{ fill_level: number; odor_risk: number; sensor_status: 'ONLINE' | 'FAULTY' }>({
    fill_level: 0,
    odor_risk: 0,
    sensor_status: 'ONLINE',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const summary = useMemo(() => {
    const total = bins.length
    const critical = bins.filter((b) => b.condition === 'CRITICAL').length
    const required = bins.filter((b) => b.collection_required).length
    const online = bins.filter((b) => b.sensor_status === 'ONLINE').length
    return { total, critical, required, online }
  }, [bins])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = bins.filter((b) => {
      if (conditionFilter !== 'ALL' && b.condition !== conditionFilter) return false
      if (!q) return true
      return (
        b.id.toLowerCase().includes(q) ||
        b.location_name.toLowerCase().includes(q) ||
        b.waste_type.toLowerCase().includes(q)
      )
    })
    return [...list].sort((a, b) => {
      if (sortBy === 'fill_desc') return b.fill_level - a.fill_level
      if (sortBy === 'odor_desc') return b.odor_risk - a.odor_risk
      if (sortBy === 'priority_desc') return b.live_priority_score - a.live_priority_score
      return a.id.localeCompare(b.id)
    })
  }, [bins, search, conditionFilter, sortBy])

  const startEdit = (b: BinItem) => {
    setError(null)
    setEditingId(b.id)
    setDraft({ fill_level: b.fill_level, odor_risk: b.odor_risk, sensor_status: b.sensor_status })
  }

  const saveEdit = async (id: string) => {
    setSaving(true)
    setError(null)
    try {
      await api.updateBin(id, draft)
      setEditingId(null)
      onUpdated()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update bin')
    } finally {
      setSaving(false)
    }
  }

  const topKpis = [
    {
      label: 'Total Bins',
      value: summary.total,
      icon: Trash2,
      cardBg:
        'bg-gradient-to-br from-emerald-50/90 via-white to-green-50/80 dark:from-emerald-950/50 dark:via-navy-900 dark:to-emerald-950/30 border-emerald-200/70 dark:border-emerald-800/50',
      iconBg: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400',
      watermark: 'text-emerald-500 opacity-15',
    },
    {
      label: 'Critical Bins',
      value: summary.critical,
      icon: AlertTriangle,
      cardBg:
        'bg-gradient-to-br from-rose-50/90 via-white to-red-50/75 dark:from-rose-950/40 dark:via-navy-900 dark:to-red-950/30 border-rose-200/70 dark:border-rose-800/40',
      iconBg: 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400',
      watermark: 'text-rose-500 opacity-15',
    },
    {
      label: 'Collection Required',
      value: summary.required,
      icon: Truck,
      cardBg:
        'bg-gradient-to-br from-amber-50/90 via-white to-orange-50/75 dark:from-amber-950/40 dark:via-navy-900 dark:to-orange-950/30 border-amber-200/70 dark:border-amber-800/40',
      iconBg: 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400',
      watermark: 'text-amber-500 opacity-15',
    },
    {
      label: 'Monitored Bins',
      value: summary.online,
      icon: CheckCircle2,
      cardBg:
        'bg-gradient-to-br from-teal-50/90 via-white to-emerald-50/80 dark:from-teal-950/40 dark:via-navy-900 dark:to-emerald-950/30 border-teal-200/70 dark:border-teal-800/40',
      iconBg: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400',
      watermark: 'text-teal-500 opacity-15',
    },
  ]

  return (
    <div className="space-y-5">
      {/* 4 Pastel Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {topKpis.map((k, idx) => {
          const Icon = k.icon
          return (
            <AnimatedCard
              key={k.label}
              delay={idx * 0.04}
              className={`relative overflow-hidden p-4 rounded-2xl border ${k.cardBg}`}
            >
              <div className="relative z-10 flex items-center gap-3.5">
                <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${k.iconBg}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">{k.label}</div>
                  <div className="text-2xl font-display font-extrabold tracking-tight tabular-nums mt-0.5">
                    {k.value}
                  </div>
                </div>
              </div>
              <Icon className={`pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 w-10 h-10 ${k.watermark}`} />
            </AnimatedCard>
          )
        })}
      </div>

      {/* Search, Filter, Sort & View Toggle Bar */}
      <Card className="p-3.5 rounded-2xl flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Bin ID, location or waste stream..."
            className="w-full pl-10 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          />
        </div>
        <select
          value={conditionFilter}
          onChange={(e) => setConditionFilter(e.target.value)}
          className="px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80"
        >
          <option value="ALL">All Conditions</option>
          <option value="CRITICAL">Critical (≥95%)</option>
          <option value="HIGH">High (&gt;75%)</option>
          <option value="MODERATE">Moderate (50–75%)</option>
          <option value="NORMAL">Normal (&lt;50%)</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80"
        >
          <option value="id">Sort: Bin ID</option>
          <option value="fill_desc">Sort: Fill Level</option>
          <option value="odor_desc">Sort: Odor Risk</option>
          <option value="priority_desc">Sort: Priority Score</option>
        </select>
        <div className="inline-flex items-center p-0.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`p-1.5 rounded-lg transition-colors ${
              viewMode === 'grid'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
            title="Card Grid View"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`p-1.5 rounded-lg transition-colors ${
              viewMode === 'list'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
            title="Compact List View"
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </Card>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Bin Cards Grid / List */}
      <div
        className={
          viewMode === 'grid'
            ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
            : 'space-y-3'
        }
      >
        {filtered.map((b, idx) => {
          const isEditing = editingId === b.id
          const theme = getBinTheme(b.condition, b.waste_type)
          const wastePill = WASTE_PILL[b.waste_type] ?? WASTE_PILL.GENERAL

          return (
            <AnimatedCard
              key={b.id}
              delay={idx * 0.03}
              className={`p-4 sm:p-5 rounded-2xl border-2 flex flex-col justify-between gap-3.5 ${theme.border}`}
            >
              <div className="space-y-3.5">
                {/* Card Header: BIN ID + Condition + Status */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono font-extrabold text-sm text-emerald-800 dark:text-emerald-400">
                      {b.id}
                    </span>
                    <ConditionBadge value={b.condition} />
                  </div>
                  <StatusBadge value={b.collection_status} />
                </div>

                {/* Main Content: Bin SVG Illustration + Telemetry */}
                <div className="flex items-center gap-4">
                  <motion.div
                    whileHover={{ scale: 1.06, rotate: [-2, 2, 0] }}
                    transition={{ duration: 0.3 }}
                  >
                    <WasteBinGraphic main={theme.binMain} dark={theme.binDark} light={theme.binLight} />
                  </motion.div>

                  <div className="flex-1 min-w-0 space-y-2.5">
                    <div>
                      <div className="flex items-center gap-1.5 font-bold text-sm text-slate-900 dark:text-white truncate">
                        <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="truncate">{b.location_name}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] text-slate-500">
                        <span className="font-mono">({b.x}, {b.y}) km</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide ${wastePill}`}>
                          {b.waste_type}
                        </span>
                      </div>
                    </div>

                    {/* Fill Level Progress */}
                    <div>
                      <div className="flex items-baseline justify-between gap-2 mb-1 tabular-nums">
                        <div>
                          <div className="text-[10px] font-medium text-slate-500">Fill Level</div>
                          <div className="text-base font-display font-extrabold leading-tight">
                            {b.fill_level.toFixed(1)}%
                          </div>
                        </div>
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          ({b.estimated_volume.toFixed(0)} / {b.capacity_litres} L)
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min(100, Math.max(0, b.fill_level))}%` }}
                          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                          className={`h-full rounded-full bg-gradient-to-r ${theme.bar}`}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3 Inline Metrics: Odor, Wait, Score */}
                <div className="grid grid-cols-3 gap-2 pt-1 text-xs tabular-nums">
                  <div className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-slate-50/90 dark:bg-slate-800/50">
                    <Wind className="w-4 h-4 text-rose-400 shrink-0" />
                    <div>
                      <div className="text-[10px] text-slate-500">Odor</div>
                      <div className="font-bold text-slate-800 dark:text-slate-100">{b.odor_risk.toFixed(0)}%</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-slate-50/90 dark:bg-slate-800/50">
                    <Clock className="w-4 h-4 text-sky-500 shrink-0" />
                    <div>
                      <div className="text-[10px] text-slate-500">Wait</div>
                      <div className="font-bold text-slate-800 dark:text-slate-100">
                        {b.hours_since_collection.toFixed(0)} h
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-slate-50/90 dark:bg-slate-800/50">
                    <Layers className="w-4 h-4 text-amber-500 shrink-0" />
                    <div>
                      <div className="text-[10px] text-slate-500">Score</div>
                      <div className="font-bold text-slate-800 dark:text-slate-100">
                        {b.live_priority_score.toFixed(1)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Eligibility Reason Callout Box */}
                <div className={`flex items-start gap-2 px-3 py-2 rounded-xl border text-[11px] leading-relaxed ${theme.callout}`}>
                  <Info className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${theme.infoIcon}`} />
                  <span>{b.eligibility_reason}.</span>
                </div>

                {/* Live Sensor Editor Drawer */}
                {isEditing && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <label className="font-medium">Fill ({draft.fill_level}%)</label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={draft.fill_level}
                        onChange={(e) => setDraft((d) => ({ ...d, fill_level: Number(e.target.value) }))}
                        className="w-36 accent-emerald-600"
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <label className="font-medium">Odor ({draft.odor_risk}%)</label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={draft.odor_risk}
                        onChange={(e) => setDraft((d) => ({ ...d, odor_risk: Number(e.target.value) }))}
                        className="w-36 accent-emerald-600"
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <label className="font-medium">Sensor</label>
                      <select
                        value={draft.sensor_status}
                        onChange={(e) =>
                          setDraft((d) => ({ ...d, sensor_status: e.target.value as 'ONLINE' | 'FAULTY' }))
                        }
                        className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                      >
                        <option value="ONLINE">ONLINE</option>
                        <option value="FAULTY">FAULTY</option>
                      </select>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Card Footer */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800/80">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      b.sensor_status === 'ONLINE' ? 'bg-emerald-500' : 'bg-purple-500'
                    }`}
                  />
                  {b.sensor_status}
                </span>
                {isEditing ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs border border-slate-200 dark:border-slate-700"
                    >
                      <X className="w-3.5 h-3.5" /> Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => saveEdit(b.id)}
                      disabled={saving}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      <Save className="w-3.5 h-3.5" /> Save
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => startEdit(b)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Adjust Sensor
                  </button>
                )}
              </div>
            </AnimatedCard>
          )
        })}
      </div>
    </div>
  )
}
