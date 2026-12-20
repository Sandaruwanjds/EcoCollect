import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  Building2,
  Bus,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  Home,
  Hospital,
  Layers,
  Play,
  Route,
  ShoppingCart,
  Store,
  Target,
  TrainFront,
  Trees,
  Truck,
} from 'lucide-react'
import { AnimatedCard, Card, PriorityBadge, StatusBadge, fillBarColor } from '../components/Badges'
import type { SimulationDetail } from '../types'

interface SchedulePageProps {
  run: SimulationDetail | null
}

function LocationIcon({ name }: { name: string }) {
  const n = name.toLowerCase()
  const cls = 'w-4 h-4 shrink-0'
  if (n.includes('hospital')) return <Hospital className={`${cls} text-rose-500`} />
  if (n.includes('market')) return <Store className={`${cls} text-amber-600`} />
  if (n.includes('shopping') || n.includes('commercial')) return <ShoppingCart className={`${cls} text-indigo-500`} />
  if (n.includes('railway') || n.includes('train')) return <TrainFront className={`${cls} text-sky-600`} />
  if (n.includes('school')) return <GraduationCap className={`${cls} text-blue-600`} />
  if (n.includes('town hall') || n.includes('civic')) return <Building2 className={`${cls} text-slate-600 dark:text-slate-300`} />
  if (n.includes('bus')) return <Bus className={`${cls} text-teal-600`} />
  if (n.includes('park')) return <Trees className={`${cls} text-emerald-600`} />
  return <Home className={`${cls} text-slate-500 dark:text-slate-400`} />
}

export function SchedulePage({ run }: SchedulePageProps) {
  const [expanded, setExpanded] = useState<string | null>(null)

  const summary = useMemo(() => {
    const items = run?.schedule ?? []
    const selected = items.filter(
      (i) => i.status === 'COLLECTED' || i.status === 'ACCEPTED' || i.status === 'PROPOSED',
    )
    const critical = items.filter((i) => i.priority?.level === 'CRITICAL').length
    const estVol = selected.reduce((acc, i) => acc + (i.estimated_volume ?? 0), 0)
    return {
      candidates: selected.length,
      critical,
      estVol,
    }
  }, [run])

  if (!run || !run.schedule?.length) {
    return (
      <Card className="p-10 rounded-2xl text-center text-xs text-slate-500">
        No collection schedule generated yet. Run a simulation cycle to compute utility scores and candidate rankings.
      </Card>
    )
  }

  const kpis = [
    {
      label: 'Collection Candidates',
      value: String(summary.candidates),
      sub: 'Bins selected for collection',
      icon: Target,
      cardBg:
        'bg-gradient-to-br from-emerald-50/90 via-white to-green-50/80 dark:from-emerald-950/50 dark:via-navy-900 dark:to-emerald-950/30 border-emerald-200/70 dark:border-emerald-800/50',
      iconBg: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400',
    },
    {
      label: 'Critical Bins',
      value: String(summary.critical),
      sub: 'Immediate collection',
      icon: AlertTriangle,
      cardBg:
        'bg-gradient-to-br from-rose-50/90 via-white to-red-50/75 dark:from-rose-950/40 dark:via-navy-900 dark:to-red-950/30 border-rose-200/70 dark:border-rose-800/40',
      iconBg: 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400',
    },
    {
      label: 'Estimated Volume',
      value: `${summary.estVol.toFixed(1)} L`,
      sub: 'Total waste to collect',
      icon: Truck,
      cardBg:
        'bg-gradient-to-br from-sky-50/90 via-white to-blue-50/75 dark:from-sky-950/40 dark:via-navy-900 dark:to-blue-950/30 border-sky-200/70 dark:border-sky-800/40',
      iconBg: 'bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400',
    },
    {
      label: 'Collection Priority',
      value: 'Auto-Generated',
      sub: 'Utility-based ranking',
      icon: Route,
      cardBg:
        'bg-gradient-to-br from-violet-50/90 via-white to-indigo-50/75 dark:from-violet-950/40 dark:via-navy-900 dark:to-indigo-950/30 border-violet-200/70 dark:border-violet-800/40',
      iconBg: 'bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400',
    },
  ]

  return (
    <div className="space-y-5">
      {/* Utility Priority Scoring Model Banner */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-2xl border border-emerald-200/80 dark:border-emerald-800/50 bg-gradient-to-r from-[#dcfce7] via-[#ecfdf5] to-[#d1fae5] dark:from-[#0a291f] dark:via-[#0d2f24] dark:to-[#07211a] px-5 py-4 shadow-sm"
      >
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-600/15 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-emerald-950 dark:text-white">
                Utility Priority Scoring Model
              </h2>
              <div className="mt-1 inline-block px-2.5 py-1 rounded-lg bg-white/85 dark:bg-navy-900/70 border border-emerald-200/70 dark:border-emerald-700/50 text-[11px] font-mono font-semibold text-emerald-900 dark:text-emerald-200">
                Score = 0.55 × Fill + 0.20 × Location + 0.15 × Odor + 0.10 × WaitingTime
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Compact eco-truck illustration */}
            <svg viewBox="0 0 180 62" className="hidden lg:block w-40 h-14 select-none pointer-events-none">
              <g fill="#10b981" fillOpacity="0.22">
                <rect x="26" y="14" width="14" height="36" rx="2" />
                <rect x="44" y="6" width="18" height="44" rx="2" />
                <rect x="66" y="20" width="14" height="30" rx="2" />
              </g>
              <path d="M0 54 Q60 44 120 52 T180 48 L180 62 L0 62 Z" fill="#16a34a" fillOpacity="0.55" />
              <circle cx="14" cy="40" r="9" fill="#16a34a" />
              <rect x="13" y="46" width="2.5" height="8" fill="#065f46" />
              <g transform="translate(86, 22)">
                <rect x="20" y="2" width="44" height="26" rx="4" fill="#16a34a" />
                <path d="M18 10 H8 C5 10 3 12 2 16 L1 24 C1 27 3 28 6 28 H18 Z" fill="#0f766e" />
                <path d="M16 13 H9 L7 19 H16 Z" fill="#bbf7d0" />
                <circle cx="12" cy="30" r="5" fill="#0f172a" />
                <circle cx="50" cy="30" r="5" fill="#0f172a" />
              </g>
            </svg>

            <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-mono font-bold bg-emerald-600 text-white shadow-sm shadow-emerald-600/25">
              <Play className="w-3 h-3 fill-current" />
              Run {run.id}
            </span>
          </div>
        </div>
      </motion.div>

      {/* 4 Pastel Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k, idx) => {
          const Icon = k.icon
          return (
            <AnimatedCard
              key={k.label}
              delay={idx * 0.04}
              className={`p-4 rounded-2xl border ${k.cardBg}`}
            >
              <div className="flex items-center gap-3.5">
                <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${k.iconBg}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 truncate">
                    {k.label}
                  </div>
                  <div className="text-xl font-display font-extrabold tracking-tight tabular-nums leading-tight mt-0.5 truncate">
                    {k.value}
                  </div>
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {k.sub}
                  </div>
                </div>
              </div>
            </AnimatedCard>
          )
        })}
      </div>

      {/* Utility-Ranked Collection Queue Table */}
      <Card className="overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50/90 dark:bg-slate-800/60 text-left text-[10.5px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200/80 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4">#</th>
                <th className="py-3.5 px-3">Bin</th>
                <th className="py-3.5 px-3">Location</th>
                <th className="py-3.5 px-3">Fill Level</th>
                <th className="py-3.5 px-3">Est. Volume</th>
                <th className="py-3.5 px-3">Score</th>
                <th className="py-3.5 px-3">Priority</th>
                <th className="py-3.5 px-3">Status</th>
                <th className="py-3.5 px-4">Decision / Reasoning</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 tabular-nums">
              {run.schedule.map((item, idx) => {
                const isOpen = expanded === item.bin_id
                const comp = item.priority?.components
                const fill = item.fill_level ?? 0
                const isSelected =
                  item.status === 'COLLECTED' || item.status === 'ACCEPTED' || item.status === 'PROPOSED'
                return (
                  <tr
                    key={item.bin_id}
                    className="hover:bg-emerald-50/35 dark:hover:bg-emerald-950/20 transition-colors align-middle"
                  >
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-500">
                      {item.rank !== null ? item.rank : idx + 1}
                    </td>
                    <td className="py-3.5 px-3 font-mono font-extrabold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                      {item.bin_id}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="inline-flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
                        <LocationIcon name={item.location_name} />
                        <span>{item.location_name}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 min-w-[115px]">
                      {item.fill_level !== null ? (
                        <div className="space-y-1">
                          <div className="font-bold text-slate-800 dark:text-slate-100">
                            {fill.toFixed(1)}%
                          </div>
                          <div className="w-24 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${fillBarColor(fill)}`}
                              style={{ width: `${Math.min(100, Math.max(0, fill))}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3.5 px-3 font-medium whitespace-nowrap">
                      {item.estimated_volume !== null ? `${item.estimated_volume.toFixed(1)} L` : '—'}
                    </td>
                    <td className="py-3.5 px-3 font-mono font-extrabold text-slate-900 dark:text-white">
                      {item.priority ? item.priority.score.toFixed(1) : '—'}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <PriorityBadge value={item.priority?.level || 'SKIPPED'} />
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <StatusBadge value={item.status} />
                    </td>
                    <td className="py-3.5 px-4 min-w-[240px]">
                      <button
                        type="button"
                        onClick={() => setExpanded(isOpen ? null : item.bin_id)}
                        className={`w-full text-left flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl text-[11px] font-medium transition-colors ${
                          isSelected
                            ? 'bg-emerald-50/80 dark:bg-emerald-500/10 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100/70'
                            : 'bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span className="truncate">{item.decision_reason}</span>
                        {isOpen ? (
                          <ChevronUp className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                        )}
                      </button>

                      <AnimatePresence>
                        {isOpen && comp && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="mt-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700 grid grid-cols-2 gap-1.5 font-mono text-[10px] text-slate-600 dark:text-slate-300">
                              <div>Fill (0.55): +{comp.fill_level_contribution}</div>
                              <div>Location (0.20): +{comp.location_sensitivity_contribution}</div>
                              <div>Odor (0.15): +{comp.odor_risk_contribution}</div>
                              <div>Wait (0.10): +{comp.waiting_time_contribution}</div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
