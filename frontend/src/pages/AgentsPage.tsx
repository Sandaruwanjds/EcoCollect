import { motion } from 'framer-motion'
import {
  ArrowRight,
  BarChart2,
  Brain,
  Camera,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Database,
  FileText,
  Flag,
  Layers,
  Mail,
  MapPin,
  MessageSquare,
  RefreshCw,
  Route,
  Settings,
  Target,
  Truck,
  Wifi,
} from 'lucide-react'
import { AnimatedCard, Card } from '../components/Badges'
import type { AgentInfo, SimulationStatus } from '../types'

interface AgentsPageProps {
  agents: AgentInfo[]
  status: SimulationStatus | null
}

const AGENT_STYLE: Record<
  string,
  {
    icon: typeof Wifi
    tag: string
    cardBg: string
    border: string
    iconBg: string
    accentText: string
  }
> = {
  BinMonitorAgent: {
    icon: Wifi,
    tag: 'Layer 01 · Sensing & Rules',
    cardBg: 'bg-gradient-to-b from-emerald-50/85 via-white to-white dark:from-emerald-950/40 dark:via-navy-900 dark:to-navy-900',
    border: 'border-emerald-200/80 dark:border-emerald-700/40',
    iconBg: 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/25',
    accentText: 'text-emerald-600 dark:text-emerald-400',
  },
  SchedulerAgent: {
    icon: ClipboardList,
    tag: 'Layer 02 · Utility Ranking',
    cardBg: 'bg-gradient-to-b from-amber-50/85 via-white to-white dark:from-amber-950/35 dark:via-navy-900 dark:to-navy-900',
    border: 'border-amber-200/80 dark:border-amber-700/40',
    iconBg: 'bg-amber-400 text-white shadow-sm shadow-amber-400/25',
    accentText: 'text-amber-600 dark:text-amber-400',
  },
  RouteTruckAgent: {
    icon: MapPin,
    tag: 'Layer 03 · Capacity & Dispatch',
    cardBg: 'bg-gradient-to-b from-violet-50/85 via-white to-white dark:from-violet-950/35 dark:via-navy-900 dark:to-navy-900',
    border: 'border-violet-200/80 dark:border-violet-700/40',
    iconBg: 'bg-violet-500 text-white shadow-sm shadow-violet-500/25',
    accentText: 'text-violet-600 dark:text-violet-400',
  },
}

const STAGE_ICONS = [
  Settings,
  Camera,
  Wifi,
  Mail,
  Layers,
  FileText,
  CheckCircle2,
  Route,
  Truck,
  Database,
  BarChart2,
  Flag,
]

export function AgentsPage({ agents, status }: AgentsPageProps) {
  return (
    <div className="space-y-5">
      {/* Agent Coordination Topology */}
      <Card className="p-6 rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-base font-bold">Agent Coordination Topology</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Three cooperating agents with FIPA-ACL message-bus communication and sequential workflow.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-slate-700">
            <Layers className="w-3.5 h-3.5 text-emerald-600" />
            3-Tier Message Bus
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-11 items-center gap-3">
          {agents.map((a, idx) => {
            const style = AGENT_STYLE[a.name] ?? AGENT_STYLE.BinMonitorAgent
            const Icon = style.icon
            return (
              <div key={a.name} className="contents">
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: idx * 0.08 }}
                  className={`md:col-span-3 p-4 rounded-2xl border ${style.border} ${style.cardBg} space-y-3 shadow-2xs`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${style.iconBg}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-sm truncate">{a.display_name}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{a.architecture}</div>
                    </div>
                  </div>
                  <div className="flex justify-center">
                    <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100/90 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="w-3 h-3" />
                      {a.state === 'IDLE' ? 'Active' : a.state}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800 flex items-center justify-between text-[11px] font-mono font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                    <span>TX: {a.messages_sent}</span>
                    <span>RX: {a.messages_received}</span>
                  </div>
                </motion.div>

                {idx < agents.length - 1 && (
                  <div className="md:col-span-1 flex flex-col items-center justify-center py-1 text-center">
                    <motion.div
                      animate={{ x: [0, 3, 0] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                      className="inline-flex items-center gap-0.5 font-mono text-[9.5px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 px-2 py-0.5 rounded-full border border-emerald-200/80 dark:border-emerald-500/25 whitespace-nowrap"
                    >
                      {idx === 0 ? 'INFORM' : 'PROPOSE'}
                      <ArrowRight className="w-3 h-3 text-emerald-500" />
                    </motion.div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 whitespace-nowrap">
                      {idx === 0 ? '(Validated Bins)' : '(Selected Bins)'}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Feedback Loop Strip */}
        <div className="mt-4 flex items-center justify-center">
          <div className="hidden md:block flex-1 h-px bg-gradient-to-r from-transparent via-emerald-400/60 to-emerald-500" />
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[11px] font-bold tracking-wide text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/80 dark:border-emerald-500/25">
            <RefreshCw className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            COLLECTION FEEDBACK / STATUS UPDATE (ACCEPT · REJECT · CONFIRM)
          </div>
          <div className="hidden md:block flex-1 h-px bg-gradient-to-l from-transparent via-emerald-400/60 to-emerald-500" />
        </div>
      </Card>

      {/* 12-Stage Execution Pipeline */}
      {status?.stages && (
        <Card className="p-5 rounded-2xl">
          <div className="flex items-center gap-2 mb-4">
            <span className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Route className="w-4 h-4" />
            </span>
            <h3 className="text-sm font-bold">12-Stage Execution Pipeline</h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {status.stages.map((s, idx) => {
              const done = (status.active_run?.completed_stages ?? 0) >= s.index
              const isNext = status.active_run?.next_stage?.index === s.index
              const StageIcon = STAGE_ICONS[idx % STAGE_ICONS.length]
              return (
                <div
                  key={s.key}
                  className={`relative flex items-center gap-2 px-3 py-2.5 rounded-xl text-[11px] border transition-colors ${
                    done
                      ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-500/40 text-emerald-900 dark:text-emerald-200'
                      : isNext
                        ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/40 text-amber-900 dark:text-amber-200'
                        : 'bg-slate-50/70 dark:bg-slate-900/50 border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <StageIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div className="min-w-0 leading-tight">
                    <span className="font-mono font-extrabold text-emerald-700 dark:text-emerald-400 mr-1 tabular-nums">
                      {String(s.index).padStart(2, '0')}
                    </span>
                    <span className="font-medium">{s.title}</span>
                  </div>
                  {idx !== 5 && idx !== 11 && (
                    <ChevronRight className="hidden lg:block w-3.5 h-3.5 text-slate-300 dark:text-slate-700 absolute -right-2.5 top-1/2 -translate-y-1/2 z-10" />
                  )}
                </div>
              )
            })}
          </div>
        </Card>
      )}

      {/* Three Detailed Agent Specification Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {agents.map((a, idx) => {
          const style = AGENT_STYLE[a.name] ?? AGENT_STYLE.BinMonitorAgent
          const Icon = style.icon
          return (
            <AnimatedCard
              key={a.name}
              delay={idx * 0.06}
              className={`p-5 rounded-2xl border ${style.border} ${style.cardBg} flex flex-col justify-between gap-4`}
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${style.iconBg}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{style.tag}</div>
                      <h3 className="text-[15px] font-extrabold leading-snug">{a.display_name}</h3>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 shrink-0">
                    <CheckCircle2 className="w-3 h-3" />
                    Active
                  </span>
                </div>

                <div className="text-xs space-y-3">
                  <div className="flex items-center justify-between py-2 px-3 rounded-xl bg-white/80 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                    <span className="text-slate-500 font-medium">Architecture</span>
                    <span className="font-bold text-slate-900 dark:text-white">{a.architecture}</span>
                  </div>

                  <div className="flex items-start gap-2">
                    <Target className={`w-4 h-4 shrink-0 mt-0.5 ${style.accentText}`} />
                    <div>
                      <div className="font-bold text-slate-800 dark:text-slate-100">Objective</div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5">{a.goal}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <Brain className={`w-4 h-4 shrink-0 mt-0.5 ${style.accentText}`} />
                    <div>
                      <div className="font-bold text-slate-800 dark:text-slate-100">Reasoning</div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5">{a.reasoning_method}</p>
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1">
                      Inputs / Percepts
                    </div>
                    <ul className="space-y-1 text-slate-600 dark:text-slate-400">
                      {a.perceptions.map((p) => (
                        <li key={p} className="flex items-start gap-1.5">
                          <ArrowRight className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${style.accentText}`} />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* PEAS Specification */}
                <div className="p-3 rounded-xl border border-slate-200/70 dark:border-slate-800 bg-white/75 dark:bg-slate-900/50 text-[11px] space-y-1.5">
                  <div className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-[10px]">
                    PEAS Specification
                  </div>
                  <div className="grid grid-cols-[18px_1fr] gap-y-1 text-slate-600 dark:text-slate-400">
                    <span className={`font-mono font-bold ${style.accentText}`}>P</span>
                    <span>{a.peas.performance}</span>
                    <span className={`font-mono font-bold ${style.accentText}`}>E</span>
                    <span>{a.peas.environment}</span>
                    <span className={`font-mono font-bold ${style.accentText}`}>A</span>
                    <span>{a.peas.actuators}</span>
                    <span className={`font-mono font-bold ${style.accentText}`}>S</span>
                    <span>{a.peas.sensors}</span>
                  </div>
                </div>
              </div>

              {/* Telemetry footer */}
              <div className="pt-3 border-t border-slate-200/60 dark:border-slate-800 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-slate-500">
                    <MessageSquare className="w-3.5 h-3.5" /> Bus Traffic
                  </span>
                  <span className="font-mono font-bold tabular-nums">
                    {a.messages_sent} sent · {a.messages_received} recv
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-[11px] leading-relaxed">
                  <div className="font-bold text-[10px] uppercase tracking-wider text-slate-400 mb-0.5">
                    Latest Decision
                  </div>
                  {a.latest_decision ? (
                    <div className="text-slate-700 dark:text-slate-200">
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        [{a.latest_decision.subject}]
                      </span>{' '}
                      {a.latest_decision.explanation}
                    </div>
                  ) : (
                    <span className="text-slate-400">Awaiting simulation run.</span>
                  )}
                </div>
              </div>
            </AnimatedCard>
          )
        })}
      </div>
    </div>
  )
}
