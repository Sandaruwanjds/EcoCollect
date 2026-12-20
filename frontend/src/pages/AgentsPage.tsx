import { motion } from 'framer-motion'
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Layers,
  MessageSquare,
  Radar,
  Truck,
} from 'lucide-react'
import { AnimatedCard, Card } from '../components/Badges'
import type { AgentInfo, SimulationStatus } from '../types'

interface AgentsPageProps {
  agents: AgentInfo[]
  status: SimulationStatus | null
}

const AGENT_META: Record<string, { icon: typeof Radar; accent: string; tag: string }> = {
  BinMonitorAgent: {
    icon: Radar,
    accent: 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-500/10 ring-sky-600/20',
    tag: 'Layer 01 · Sensing & Rules',
  },
  SchedulerAgent: {
    icon: ClipboardList,
    accent: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 ring-amber-600/20',
    tag: 'Layer 02 · Utility Ranking',
  },
  RouteTruckAgent: {
    icon: Truck,
    accent: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 ring-emerald-600/20',
    tag: 'Layer 03 · Capacity & Dispatch',
  },
}

export function AgentsPage({ agents, status }: AgentsPageProps) {
  return (
    <div className="space-y-6">
      {/* Architecture & Protocol Flow */}
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="text-base font-bold">Agent Coordination Topology</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Autonomous components exchange typed FIPA-ACL performatives exclusively through the persisted MessageBus.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            <Layers className="w-3.5 h-3.5 text-emerald-600" />
            3-Tier Message Bus
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 items-center gap-3">
          {agents.map((a, idx) => {
            const meta = AGENT_META[a.name] ?? AGENT_META.BinMonitorAgent
            const Icon = meta.icon
            const isActive = a.state === 'DONE' || a.messages_sent > 0
            return (
              <div key={a.name} className="contents">
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: idx * 0.08 }}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ring-1 ring-inset ${meta.accent}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <span
                      className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
                          : 'bg-slate-200/70 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {a.state}
                    </span>
                  </div>
                  <div>
                    <div className="font-semibold text-sm">{a.display_name}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{a.architecture}</div>
                  </div>
                  <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-500 tabular-nums">
                    <span>TX {a.messages_sent}</span>
                    <span>RX {a.messages_received}</span>
                  </div>
                </motion.div>

                {idx < agents.length - 1 && (
                  <div className="flex flex-col items-center justify-center py-2 text-center">
                    <motion.div
                      animate={{ x: [0, 4, 0] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                      className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded-full ring-1 ring-emerald-500/20"
                    >
                      {idx === 0 ? 'INFORM / FAILURE' : 'PROPOSE / REQUEST'}
                      <ArrowRight className="w-3.5 h-3.5 text-emerald-500" />
                    </motion.div>
                    <motion.div
                      animate={{ x: [0, -3, 0] }}
                      transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
                      className="font-mono text-[10px] text-slate-400 mt-1"
                    >
                      {idx === 0 ? '← INFORM (collected)' : '← ACCEPT / REJECT / CONFIRM'}
                    </motion.div>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* 12-Stage Pipeline */}
        {status?.stages && (
          <div className="mt-6 pt-5 border-t border-slate-200/70 dark:border-slate-800">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-3">
              12-Stage Execution Pipeline
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {status.stages.map((s) => {
                const done = (status.active_run?.completed_stages ?? 0) >= s.index
                const isNext = status.active_run?.next_stage?.index === s.index
                return (
                  <div
                    key={s.key}
                    className={`px-3 py-2 rounded-lg text-[11px] border transition-colors ${
                      done
                        ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
                        : isNext
                          ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-300'
                          : 'bg-slate-50/60 dark:bg-slate-900/40 border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <span className="font-mono font-semibold text-slate-400 mr-1.5 tabular-nums">
                      {String(s.index).padStart(2, '0')}
                    </span>
                    {s.title}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </Card>

      {/* Three Agent Specification Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {agents.map((a, idx) => {
          const meta = AGENT_META[a.name] ?? AGENT_META.BinMonitorAgent
          const Icon = meta.icon
          return (
            <AnimatedCard key={a.name} delay={idx * 0.06} className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ring-1 ring-inset shrink-0 ${meta.accent}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-[11px] font-mono text-slate-500">{meta.tag}</div>
                      <h3 className="text-[15px] font-bold leading-snug">{a.display_name}</h3>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {a.state}
                  </span>
                </div>

                <div className="text-xs space-y-2.5">
                  <div className="flex items-center justify-between py-1.5 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                    <span className="text-slate-500">Architecture</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{a.architecture}</span>
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-0.5">Objective</div>
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{a.goal}</p>
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-0.5">Reasoning</div>
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{a.reasoning_method}</p>
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Inputs / Percepts</div>
                    <ul className="space-y-1 text-slate-600 dark:text-slate-400">
                      {a.perceptions.map((p) => (
                        <li key={p} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* PEAS Specification */}
                <div className="p-3 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] space-y-1.5">
                  <div className="font-semibold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-[10px]">
                    PEAS Specification
                  </div>
                  <div className="grid grid-cols-[18px_1fr] gap-y-1 text-slate-600 dark:text-slate-400">
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">P</span>
                    <span>{a.peas.performance}</span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">E</span>
                    <span>{a.peas.environment}</span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">A</span>
                    <span>{a.peas.actuators}</span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">S</span>
                    <span>{a.peas.sensors}</span>
                  </div>
                </div>
              </div>

              {/* Telemetry footer */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-slate-500">
                    <MessageSquare className="w-3.5 h-3.5" /> Bus Traffic
                  </span>
                  <span className="font-mono font-semibold tabular-nums">
                    {a.messages_sent} sent · {a.messages_received} recv
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-[11px] leading-relaxed">
                  <div className="font-semibold text-[10px] uppercase tracking-wider text-slate-400 mb-0.5">
                    Latest Decision
                  </div>
                  {a.latest_decision ? (
                    <div className="text-slate-700 dark:text-slate-200">
                      <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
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
