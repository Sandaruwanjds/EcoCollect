import { useState } from 'react'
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
      <Card className="p-10 text-center text-sm text-slate-500">
        No collection schedule generated yet. Run a simulation from Overview or Simulation Lab to see ranked priority candidates.
      </Card>
    )
  }

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <h2 className="text-base font-semibold">Utility-Based Priority Formula</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono">
          Priority Score = (0.55 × Fill Level) + (0.20 × Location Sensitivity) + (0.15 × Odor Risk) + (0.10 × Waiting Time Score)
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Showing schedule from simulation <span className="font-mono font-semibold">{run.id}</span>. Critical bins (fill ≥ 95% or score ≥ 85) are ranked first, followed by descending priority score with deterministic tie-breaking.
        </p>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="py-3 px-4">Rank</th>
                <th className="py-3 px-4">Bin</th>
                <th className="py-3 px-4">Fill %</th>
                <th className="py-3 px-4">Est. Volume</th>
                <th className="py-3 px-4">Priority Score</th>
                <th className="py-3 px-4">Priority Class</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Breakdown</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {run.schedule.map((item) => {
                const isOpen = expanded === item.bin_id
                const comp = item.priority?.components
                return (
                  <tr key={item.bin_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono font-bold">
                      {item.rank !== null ? `#${item.rank}` : '—'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">{item.bin_id}</div>
                      <div className="text-xs text-slate-500">{item.location_name}</div>
                    </td>
                    <td className="py-3 px-4 font-medium">
                      {item.fill_level !== null ? `${item.fill_level.toFixed(1)}%` : '—'}
                    </td>
                    <td className="py-3 px-4">
                      {item.estimated_volume !== null ? `${item.estimated_volume.toFixed(1)} L` : '—'}
                    </td>
                    <td className="py-3 px-4 font-bold">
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
                        className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 hover:underline"
                      >
                        {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        {isOpen ? 'Hide' : 'Explain'}
                      </button>
                      {isOpen && (
                        <div className="mt-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-800 text-xs space-y-2 max-w-md">
                          <div className="text-slate-700 dark:text-slate-200">{item.decision_reason}</div>
                          {comp && (
                            <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px] pt-1 border-t border-slate-200 dark:border-slate-700">
                              <div>Fill (0.55): +{comp.fill_level_contribution}</div>
                              <div>Location (0.20): +{comp.location_sensitivity_contribution}</div>
                              <div>Odor (0.15): +{comp.odor_risk_contribution}</div>
                              <div>Wait (0.10): +{comp.waiting_time_contribution}</div>
                            </div>
                          )}
                        </div>
                      )}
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
