import { useEffect, useState } from 'react'
import { FastForward, Play, RotateCcw, Shuffle, StepForward } from 'lucide-react'
import { Card } from '../components/Badges'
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
      {/* Control Panel */}
      <Card className="p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold">Interactive Multi-Agent Simulation Controls</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Configure parameters, step through the 12-stage execution pipeline, or run multi-cycle accumulation experiments.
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
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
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
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-600 dark:text-slate-300">Random Seed</span>
            <input
              type="number"
              min={0}
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-600 dark:text-slate-300">Simulation Cycles</span>
            <input
              type="number"
              min={1}
              max={10}
              value={cycles}
              onChange={(e) => setCycles(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-600 dark:text-slate-300">Advance Hours</span>
            <input
              type="number"
              min={1}
              max={72}
              value={advanceHours}
              onChange={(e) => setAdvanceHours(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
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
                return `Completed ${res.cycles_completed} cycle(s). Latest run ${res.latest_run.id}: ${res.latest_run.collected_bins} collected, ${res.latest_run.deferred_bins} deferred, ${res.latest_run.total_distance.toFixed(2)} km.`
              })
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <Play className="w-4 h-4" /> Run Multi-Agent System
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() =>
              wrap(async () => {
                const res = await api.stepSimulation()
                return `Stage ${res.stage.index}/${res.total_stages} (${res.stage.title}) completed — ${res.new_messages.length} new message(s).`
              })
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <StepForward className="w-4 h-4" /> Step Simulation
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() =>
              wrap(async () => {
                const res = await api.randomize(seed)
                return `Randomized all 10 bins deterministically with seed ${res.seed}.`
              })
            }
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            <Shuffle className="w-4 h-4" /> Randomize Waste Levels
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() =>
              wrap(async () => {
                const res = await api.advance(advanceHours)
                return `Advanced simulated clock by ${res.hours_advanced} h to ${res.simulated_time}.`
              })
            }
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            <FastForward className="w-4 h-4" /> Advance Time (+{advanceHours}h)
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() =>
              wrap(async () => {
                await api.reset({ clear_history: false })
                return 'Environment restored to original synthetic dataset defaults.'
              })
            }
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 disabled:opacity-50"
          >
            <RotateCcw className="w-4 h-4" /> Reset Environment
          </button>
        </div>

        {feedback && (
          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300">
            {feedback}
          </div>
        )}
        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}
      </Card>

      {/* Active Step-by-Step Progress */}
      {status?.active_run && (
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm">
              Step-by-Step Run in Progress: <span className="font-mono text-emerald-600">{status.active_run.run_id}</span>
            </h3>
            <span className="text-xs font-mono">
              {status.active_run.completed_stages} / {status.stages.length} stages completed
            </span>
          </div>
          <div className="space-y-1.5 text-xs">
            {status.active_run.stage_log.map((s) => (
              <div key={s.index} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 flex flex-wrap justify-between gap-2">
                <span className="font-medium">
                  {s.index}. {s.title}
                </span>
                <span className="font-mono text-[11px] text-slate-500">
                  {JSON.stringify(s.summary)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Predefined Scenarios */}
      <div>
        <h3 className="text-sm font-semibold mb-3">Predefined Academic Test Scenarios</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {scenarios.map((sc) => (
            <Card key={sc.key} className="p-5 flex flex-col justify-between gap-4">
              <div>
                <h4 className="font-semibold text-sm">{sc.title}</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{sc.description}</p>
                <div className="mt-2 text-[11px] font-mono text-slate-500">
                  Truck: {sc.truck_capacity_litres} L • Cycles: {sc.recommended.cycles}
                  {sc.recommended.advance_hours > 0 ? ` (+${sc.recommended.advance_hours}h/cycle)` : ''}
                </div>
              </div>
              <div className="flex gap-2">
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
                  className="flex-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  Run Scenario
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    wrap(async () => {
                      await api.reset({ scenario: sc.key })
                      return `Loaded scenario "${sc.title}" into the environment. You can now inspect bins or step through it.`
                    })
                  }
                  className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
                >
                  Load Only
                </button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
