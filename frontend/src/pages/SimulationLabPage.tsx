import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { FastForward, Play, RotateCcw, Shuffle, StepForward } from 'lucide-react'
import { AnimatedCard, Card } from '../components/Badges'
import { api } from '../services/api'
import type { ScenarioItem, SimulationStatus } from '../types'

interface SimulationLabPageProps {
  settings: Record<string, unknown>
  status: SimulationStatus | null
  onChanged: () => void
}

export function SimulationLabPage({ settings, status, onChanged }: SimulationLabPageProps) {
  const [scenarios, setScenarios] = useState<ScenarioItem[]>([])
  const [capacity, setCapacity] = useState<number>(Number(settings.truck_capacity_litres || 2500))
  const [threshold, setThreshold] = useState<number>(Number(settings.collection_threshold || 75))
  const [seed, setSeed] = useState<number>(Number(settings.random_seed || 42))
  const [cycles, setCycles] = useState<number>(1)
  const [advanceHours, setAdvanceHours] = useState<number>(Number(settings.advance_hours || 6))
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.scenarios().then((r) => setScenarios(r.items)).catch(() => {})
  }, [])

  useEffect(() => {
    if (settings.truck_capacity_litres) setCapacity(Number(settings.truck_capacity_litres))
    if (settings.collection_threshold) setThreshold(Number(settings.collection_threshold))
    if (settings.random_seed !== undefined) setSeed(Number(settings.random_seed))
  }, [settings])

  const wrap = async (fn: () => Promise<string>) => {
    setBusy(true)
    setError(null)
    try {
      const msg = await fn()
      setFeedback(msg)
      onChanged()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Operation failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card className="p-6 space-y-5">
        <div>
          <h2 className="text-sm font-bold">Simulation Execution Controls</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Adjust capacity, eligibility thresholds, or seeds, and execute full cycles or single-stage transitions.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
          <label className="space-y-1">
            <span className="font-medium text-slate-600 dark:text-slate-300">Truck Capacity (L)</span>
            <input
              type="number"
              min={100}
              max={10000}
              step={100}
              value={capacity}
              onChange={(e) => setCapacity(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 font-mono tabular-nums"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-600 dark:text-slate-300">Collection Threshold (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              step={5}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 font-mono tabular-nums"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-600 dark:text-slate-300">Random Seed</span>
            <input
              type="number"
              min={0}
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 font-mono tabular-nums"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-600 dark:text-slate-300">Cycles</span>
            <input
              type="number"
              min={1}
              max={10}
              value={cycles}
              onChange={(e) => setCycles(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 font-mono tabular-nums"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-600 dark:text-slate-300">Advance Increment (h)</span>
            <input
              type="number"
              min={1}
              max={72}
              value={advanceHours}
              onChange={(e) => setAdvanceHours(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 font-mono tabular-nums"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <motion.button
            type="button"
            whileHover={{ scale: 1.015 }}
            whileTap={{ scale: 0.985 }}
            disabled={busy}
            onClick={() =>
              wrap(async () => {
                const res = await api.runSimulation({
                  cycles,
                  advance_hours: cycles > 1 ? advanceHours : 0,
                  truck_capacity_litres: capacity,
                  collection_threshold: threshold,
                  random_seed: seed,
                })
                return `Completed ${res.cycles_completed} cycle(s). Run ${res.latest_run.id}: ${res.latest_run.collected_bins} collected, ${res.latest_run.deferred_bins} deferred, ${res.latest_run.total_distance.toFixed(2)} km.`
              })
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5 fill-current" /> Run Dispatch Cycle
          </motion.button>

          <button
            type="button"
            disabled={busy}
            onClick={() =>
              wrap(async () => {
                const res = await api.stepSimulation()
                return `Stage ${res.stage.index}/${res.total_stages} (${res.stage.title}) completed — ${res.new_messages.length} message(s).`
              })
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 disabled:opacity-50"
          >
            <StepForward className="w-3.5 h-3.5" /> Step Stage
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() =>
              wrap(async () => {
                const res = await api.randomize(seed)
                return `Randomized bin telemetry deterministically with seed ${res.seed}.`
              })
            }
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            <Shuffle className="w-3.5 h-3.5" /> Randomize Levels
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() =>
              wrap(async () => {
                const res = await api.advance(advanceHours)
                return `Advanced clock by ${res.hours_advanced} h to ${res.simulated_time}.`
              })
            }
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            <FastForward className="w-3.5 h-3.5" /> Advance +{advanceHours}h
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() =>
              wrap(async () => {
                await api.reset({ clear_history: false })
                return 'Environment restored to baseline synthetic dataset.'
              })
            }
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Environment
          </button>
        </div>

        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-800 dark:text-emerald-300"
          >
            {feedback}
          </motion.div>
        )}
        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}
      </Card>

      {status?.active_run && (
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm">
              Active Step Run: <span className="font-mono text-emerald-600">{status.active_run.run_id}</span>
            </h3>
            <span className="text-xs font-mono tabular-nums">
              {status.active_run.completed_stages} / {status.stages.length} stages
            </span>
          </div>
          <div className="space-y-1.5 text-xs">
            {status.active_run.stage_log.map((s) => (
              <div key={s.index} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 flex flex-wrap justify-between gap-2">
                <span className="font-medium">
                  <span className="font-mono text-slate-400 mr-1.5">{String(s.index).padStart(2, '0')}</span>
                  {s.title}
                </span>
                <span className="font-mono text-[11px] text-slate-500">
                  {JSON.stringify(s.summary)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
          Predefined Evaluation Scenarios
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {scenarios.map((sc, idx) => (
            <AnimatedCard key={sc.key} delay={idx * 0.04} className="p-5 flex flex-col justify-between gap-4">
              <div>
                <h4 className="font-bold text-sm">{sc.title}</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">{sc.description}</p>
                <div className="mt-3 text-[11px] font-mono text-slate-500 tabular-nums">
                  Capacity {sc.truck_capacity_litres} L · {sc.recommended.cycles} cycle(s)
                  {sc.recommended.advance_hours > 0 ? ` · +${sc.recommended.advance_hours}h` : ''}
                </div>
              </div>
              <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    wrap(async () => {
                      const res = await api.runSimulation({
                        scenario: sc.key,
                        cycles: sc.recommended.cycles,
                        advance_hours: sc.recommended.advance_hours,
                      })
                      return `Scenario "${sc.title}" completed: ${res.latest_run.collected_bins} collected, ${res.latest_run.deferred_bins} deferred, ${res.latest_run.total_distance.toFixed(2)} km.`
                    })
                  }
                  className="flex-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                >
                  Run Scenario
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    wrap(async () => {
                      await api.reset({ scenario: sc.key })
                      return `Loaded "${sc.title}". Inspect bins or step through stages manually.`
                    })
                  }
                  className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
                >
                  Load Only
                </button>
              </div>
            </AnimatedCard>
          ))}
        </div>
      </div>
    </div>
  )
}
