import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  BarChart2,
  CheckCircle2,
  Clock,
  Database,
  Dices,
  FastForward,
  Flame,
  FolderOpen,
  Layers,
  LayoutGrid,
  Leaf,
  List,
  MapPin,
  Play,
  RefreshCw,
  RotateCcw,
  Settings,
  Shuffle,
  StepForward,
  Truck,
} from 'lucide-react'
import { AnimatedCard, Card } from '../components/Badges'
import type { MapBinPoint } from '../components/CityMap'
import { ColomboMap } from '../components/ColomboMap'
import { api } from '../services/api'
import type { BinItem, ScenarioItem, SimulationDetail, SimulationStatus } from '../types'

interface SimulationLabPageProps {
  settings: Record<string, unknown>
  status: SimulationStatus | null
  bins?: BinItem[]
  latestRun?: SimulationDetail | null
  onChanged: () => void
}

function getScenarioStyle(key: string) {
  const k = key.toLowerCase()
  if (k.includes('below') || k.includes('empty')) {
    return {
      icon: Layers,
      iconBg: 'bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400',
    }
  }
  if (k.includes('critical') || k.includes('full')) {
    return {
      icon: AlertTriangle,
      iconBg: 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400',
    }
  }
  if (k.includes('capacity') || k.includes('limited')) {
    return {
      icon: Truck,
      iconBg: 'bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400',
    }
  }
  if (k.includes('odor')) {
    return {
      icon: Flame,
      iconBg: 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400',
    }
  }
  if (k.includes('dynamic') || k.includes('accum')) {
    return {
      icon: BarChart2,
      iconBg: 'bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400',
    }
  }
  return {
    icon: Leaf,
    iconBg: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400',
  }
}

export function SimulationLabPage({
  settings,
  status,
  bins = [],
  latestRun = null,
  onChanged,
}: SimulationLabPageProps) {
  const [scenarios, setScenarios] = useState<ScenarioItem[]>([])
  const [datasets, setDatasets] = useState<
    Array<{ key: string; title: string; subtitle: string; zone: string; file: string }>
  >([])
  const [activeDataset, setActiveDataset] = useState<string>(
    String(settings.active_dataset || 'colombo_central'),
  )
  const [capacity, setCapacity] = useState<number>(Number(settings.truck_capacity_litres || 2500))
  const [threshold, setThreshold] = useState<number>(Number(settings.collection_threshold || 75))
  const [seed, setSeed] = useState<number>(Number(settings.random_seed || 42))
  const [cycles, setCycles] = useState<number>(1)
  const [advanceHours, setAdvanceHours] = useState<number>(Number(settings.advance_hours || 6))
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.scenarios().then((r) => setScenarios(r.items)).catch(() => {})
    api
      .datasets()
      .then((r) => {
        setDatasets(r.items)
        setActiveDataset(r.active_dataset)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (settings.truck_capacity_litres) setCapacity(Number(settings.truck_capacity_litres))
    if (settings.collection_threshold) setThreshold(Number(settings.collection_threshold))
    if (settings.random_seed !== undefined) setSeed(Number(settings.random_seed))
    if (settings.active_dataset) setActiveDataset(String(settings.active_dataset))
  }, [settings])

  const mapBins: MapBinPoint[] = latestRun?.initial_snapshot?.length
    ? latestRun.initial_snapshot.map((b) => ({
        bin_id: String(b.bin_id),
        location_name: String(b.location_name),
        x: Number(b.x),
        y: Number(b.y),
        fill_level: Number(b.fill_level),
        condition: String(b.condition || 'NORMAL'),
      }))
    : bins.map((b) => ({
        bin_id: b.id,
        location_name: b.location_name,
        x: b.x,
        y: b.y,
        fill_level: b.fill_level,
        condition: b.condition,
      }))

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
      {/* Simulation Execution Controls */}
      <Card className="relative overflow-hidden p-6 rounded-2xl space-y-5">
        <div className="flex items-start gap-3">
          <span className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Settings className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-base font-bold">Simulation Execution Controls</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Adjust capacity, eligibility thresholds, or seeds and execute full cycles or single-stage transitions.
            </p>
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 text-xs">
          <label className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60 space-y-1.5">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
              <Truck className="w-3.5 h-3.5 text-emerald-600" /> Truck Capacity (L)
            </span>
            <input
              type="number"
              min={100}
              max={10000}
              step={100}
              value={capacity}
              onChange={(e) => setCapacity(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 font-mono font-bold tabular-nums"
            />
          </label>
          <label className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60 space-y-1.5">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
              <Layers className="w-3.5 h-3.5 text-emerald-600" /> Collection Threshold (%)
            </span>
            <input
              type="number"
              min={0}
              max={100}
              step={5}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 font-mono font-bold tabular-nums"
            />
          </label>
          <label className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60 space-y-1.5">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
              <Dices className="w-3.5 h-3.5 text-emerald-600" /> Random Seed
            </span>
            <input
              type="number"
              min={0}
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 font-mono font-bold tabular-nums"
            />
          </label>
          <label className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60 space-y-1.5">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
              <RefreshCw className="w-3.5 h-3.5 text-emerald-600" /> Cycles
            </span>
            <input
              type="number"
              min={1}
              max={10}
              value={cycles}
              onChange={(e) => setCycles(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 font-mono font-bold tabular-nums"
            />
          </label>
          <label className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60 space-y-1.5">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
              <Clock className="w-3.5 h-3.5 text-emerald-600" /> Advance Increment (h)
            </span>
            <input
              type="number"
              min={1}
              max={72}
              value={advanceHours}
              onChange={(e) => setAdvanceHours(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 font-mono font-bold tabular-nums"
            />
          </label>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5">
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
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-green-600 text-white hover:from-emerald-700 hover:to-green-700 disabled:opacity-50 shadow-sm shadow-emerald-600/20"
          >
            <Play className="w-3.5 h-3.5 fill-current" /> Run Dispatch Cycle
          </motion.button>

          <button
            type="button"
            disabled={busy}
            onClick={() =>
              wrap(async () => {
                const res = await api.stepSimulation()
                return `Stage ${res.stage.index}/${res.total_stages} (${res.stage.title}) completed · ${res.new_messages.length} message(s).`
              })
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#062d2b] dark:bg-emerald-100 text-white dark:text-emerald-950 hover:opacity-90 disabled:opacity-50"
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
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50"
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
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50"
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
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-400 hover:bg-rose-100/70 disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Environment
          </button>
        </div>

        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative z-10 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-xs font-medium text-emerald-800 dark:text-emerald-300"
          >
            {feedback}
          </motion.div>
        )}
        {error && (
          <div className="relative z-10 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}
      </Card>

      {/* Active Step Run Log */}
      {status?.active_run && (
        <Card className="p-5 rounded-2xl space-y-3 border-emerald-300/70 dark:border-emerald-700/50">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm">
              Active Step Run: <span className="font-mono text-emerald-600">{status.active_run.run_id}</span>
            </h3>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 tabular-nums">
              {status.active_run.completed_stages} / {status.stages.length} stages
            </span>
          </div>
          <div className="space-y-1.5 text-xs">
            {status.active_run.stage_log.map((s) => (
              <div
                key={s.index}
                className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex flex-wrap justify-between gap-2"
              >
                <span className="font-semibold">
                  <span className="font-mono text-emerald-600 mr-1.5">{String(s.index).padStart(2, '0')}</span>
                  {s.title}
                </span>
                <span className="font-mono text-[11px] text-slate-500">{JSON.stringify(s.summary)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* 3 Colombo Zone Datasets Switcher + Live Map Preview */}
      {datasets.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-sm font-bold">Colombo Zone Datasets (3 Synthetic Datasets)</h3>
            </div>
            <span className="text-[11px] text-slate-500">
              Switch dataset to inspect different Colombo zones &amp; colored truck routes live
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {datasets.map((ds, idx) => {
              const isSelected = activeDataset === ds.key
              const accents = [
                'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400',
                'bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400',
                'bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400',
              ]
              return (
                <AnimatedCard
                  key={ds.key}
                  delay={idx * 0.04}
                  className={`p-4 rounded-2xl border-2 flex flex-col justify-between gap-3.5 ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/30'
                      : 'border-slate-200/80 dark:border-slate-800'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${accents[idx % accents.length]}`}>
                          <MapPin className="w-4 h-4" />
                        </span>
                        <div>
                          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                            Dataset 0{idx + 1} · {ds.file}
                          </div>
                          <h4 className="font-bold text-sm leading-tight">{ds.title}</h4>
                        </div>
                      </div>
                      {isSelected && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 shrink-0">
                          <CheckCircle2 className="w-3 h-3" /> Active
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{ds.subtitle}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        wrap(async () => {
                          const res = await api.switchDataset(ds.key, true)
                          setActiveDataset(res.active_dataset)
                          return `Switched to "${ds.title}" and ran dispatch: ${res.latest_run?.collected_bins ?? 0} collected, ${(res.latest_run?.total_distance ?? 0).toFixed(2)} km.`
                        })
                      }
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                    >
                      <Play className="w-3 h-3 fill-current" /> Load &amp; Run
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        wrap(async () => {
                          const res = await api.switchDataset(ds.key, false)
                          setActiveDataset(res.active_dataset)
                          return `Loaded "${ds.title}" (${ds.file}). Ready to inspect or run.`
                        })
                      }
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
                    >
                      <FolderOpen className="w-3.5 h-3.5 text-slate-500" /> Load Only
                    </button>
                  </div>
                </AnimatedCard>
              )
            })}
          </div>

          {/* Live Multi-Colored Colombo Map right inside Simulation Lab */}
          <Card className="p-5 rounded-2xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="font-bold text-sm">Live Colombo Route Map (Multi-Colored Path Preview)</h3>
              </div>
              <span className="text-[11px] text-slate-500">
                Click any colored route segment or bin marker to inspect details
              </span>
            </div>
            <ColomboMap
              bins={mapBins}
              route={latestRun?.route}
              datasetKey={activeDataset}
            />
          </Card>
        </div>
      )}

      {/* Predefined Evaluation Scenarios */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-sm font-bold">Predefined Evaluation Scenarios</h3>
          </div>
          <div className="inline-flex items-center p-0.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/70">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'grid'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'list'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
              title="List View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
              : 'space-y-3'
          }
        >
          {scenarios.map((sc, idx) => {
            const st = getScenarioStyle(sc.key)
            const Icon = st.icon
            return (
              <AnimatedCard
                key={sc.key}
                delay={idx * 0.04}
                className="p-5 rounded-2xl flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${st.iconBg}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-sm leading-snug">{sc.title}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        {sc.description}
                      </p>
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100/90 dark:bg-slate-800/80 text-[11px] font-mono font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                    <Truck className="w-3.5 h-3.5 text-slate-400" />
                    Capacity {sc.truck_capacity_litres} L · {sc.recommended.cycles} cycle(s)
                    {sc.recommended.advance_hours > 0 ? ` · +${sc.recommended.advance_hours}h` : ''}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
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
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                  >
                    <Play className="w-3 h-3 fill-current" /> Run Scenario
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
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
                  >
                    <FolderOpen className="w-3.5 h-3.5 text-slate-500" /> Load Only
                  </button>
                </div>
              </AnimatedCard>
            )
          })}
        </div>
      </div>
    </div>
  )
}
