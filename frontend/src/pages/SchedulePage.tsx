import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { Card, PriorityBadge, StatusBadge } from '../components/Badges'
import type { SimulationDetail } from '../types'

interface SchedulePageProps {
  run: SimulationDetail | null
}

export function SchedulePage({ run }: SchedulePageProps) {
  const [expanded, setExpanded] = useState<string | null>(null)

  if (!run || !run.schedule?.length) {
    return (
      <Card className="p-10 text-center text-xs text-slate-500">
        No collection schedule generated yet. Run a simulation cycle to compute utility scores and candidate rankings.
      </Card>
    )
  }

  return (
    <div className="space-y-5">
      <Card className="p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold">Utility Priority Scoring Model</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono">
            Score = 0.55×Fill + 0.20×Location + 0.15×Odor + 0.10×WaitingTime
          </p>
        </div>
        <span className="text-xs font-mono px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
          Run {run.id}
        </span>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-left text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3 px-4">Rank</th>
                <th className="py-3 px-4">Bin</th>
                <th className="py-3 px-4">Fill</th>
                <th className="py-3 px-4">Est. Volume</th>
                <th className="py-3 px-4">Score</th>
                <th className="py-3 px-4">Tier</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Reasoning</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 tabular-nums">
              {run.schedule.map((item) => {
                const isOpen = expanded === item.bin_id
                const comp = item.priority?.components
                return (
                  <tr key={item.bin_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 align-top">
                    <td className="py-3 px-4 font-mono font-bold text-slate-700 dark:text-slate-200">
                      {item.rank !== null ? `#${item.rank}` : '—'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">{item.bin_id}</div>
                      <div className="text-[11px] text-slate-500">{item.location_name}</div>
                    </td>
                    <td className="py-3 px-4 font-medium">
                      {item.fill_level !== null ? `${item.fill_level.toFixed(1)}%` : '—'}
                    </td>
                    <td className="py-3 px-4">
                      {item.estimated_volume !== null ? `${item.estimated_volume.toFixed(1)} L` : '—'}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold">
                      {item.priority ? item.priority.score.toFixed(2) : '—'}
                    </td>
                    <td className="py-3 px-4">
                      <PriorityBadge value={item.priority?.level || 'SKIPPED'} />
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge value={item.status} />
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => setExpanded(isOpen ? null : item.bin_id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                      >
                        {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        {isOpen ? 'Hide' : 'Inspect'}
                      </button>
                      <AnimatePresence>
                        {isOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="mt-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700 text-[11px] space-y-2 max-w-md">
                              <div className="text-slate-700 dark:text-slate-200 leading-relaxed">{item.decision_reason}</div>
                              {comp && (
                                <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px] pt-2 border-t border-slate-200 dark:border-slate-700 text-slate-500">
                                  <div>Fill (0.55): +{comp.fill_level_contribution}</div>
                                  <div>Location (0.20): +{comp.location_sensitivity_contribution}</div>
                                  <div>Odor (0.15): +{comp.odor_risk_contribution}</div>
                                  <div>Wait (0.10): +{comp.waiting_time_contribution}</div>
                                </div>
                              )}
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
