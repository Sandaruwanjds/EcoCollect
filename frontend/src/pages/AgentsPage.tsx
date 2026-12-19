import { ArrowRight, Bot, Cpu, MessageSquare, ShieldCheck } from 'lucide-react'
import { Card } from '../components/Badges'
import type { AgentInfo, SimulationStatus } from '../types'

interface AgentsPageProps {
  agents: AgentInfo[]
  status: SimulationStatus | null
}

export function AgentsPage({ agents, status }: AgentsPageProps) {
  return (
    <div className="space-y-6">
      {/* Interactive Multi-Agent Architecture Diagram */}
      <Card className="p-6">
        <h2 className="text-base font-semibold mb-1">Multi-Agent Cooperation Architecture</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
          All three autonomous agents communicate exclusively via the structured MessageBus using FIPA-ACL-inspired performatives.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-5 items-center gap-3">
          {agents.map((a, idx) => (
            <div key={a.name} className="contents">
              <div className="p-4 rounded-xl border-2 border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/20 text-center space-y-1">
                <div className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-emerald-600 text-white mx-auto">
                  <Bot className="w-5 h-5" />
                </div>
                <div className="font-bold text-sm">{a.display_name}</div>
                <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">{a.architecture}</div>
                <div className="text-[11px] text-slate-500">
                  State: <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">{a.state}</span>
                </div>
                <div className="text-[11px] text-slate-500">
                  Sent: <b>{a.messages_sent}</b> • Recv: <b>{a.messages_received}</b>
                </div>
              </div>
              {idx < agents.length - 1 && (
                <div className="flex flex-col items-center justify-center text-xs text-slate-500 py-2">
                  <div className="flex items-center gap-1 font-mono text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">
                    {idx === 0 ? 'INFORM / FAILURE' : 'PROPOSE / REQUEST'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {idx === 0 ? '← INFORM (collected)' : '← ACCEPT / REJECT / CONFIRM'}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Simulation stages strip */}
        {status?.stages && (
          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-500 mb-2">12-Stage Simulation Pipeline</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {status.stages.map((s) => {
                const done = (status.active_run?.completed_stages ?? 0) >= s.index
                const isNext = status.active_run?.next_stage?.index === s.index
                return (
                  <div
                    key={s.key}
                    className={`px-2.5 py-2 rounded-lg text-[11px] border ${
                      done
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
                        : isNext
                          ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 text-amber-800 dark:text-amber-300'
                          : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <span className="font-mono font-bold mr-1">{s.index}.</span>
                    {s.title}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </Card>

      {/* Three Agent Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {agents.map((a) => (
          <Card key={a.name} className="p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400">{a.name}</span>
                  <h3 className="text-base font-bold">{a.display_name}</h3>
                </div>
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800">
                  {a.state}
                </span>
              </div>

              <div className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
                <Cpu className="w-3.5 h-3.5" /> {a.architecture}
              </div>

              <div className="text-xs space-y-2">
                <div>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Goal: </span>
                  <span className="text-slate-600 dark:text-slate-400">{a.goal}</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Reasoning: </span>
                  <span className="text-slate-600 dark:text-slate-400">{a.reasoning_method}</span>
                </div>
                <div>
                  <div className="font-semibold text-slate-700 dark:text-slate-300 mb-1">Perceptions:</div>
                  <ul className="list-disc list-inside text-slate-600 dark:text-slate-400 space-y-0.5">
                    {a.perceptions.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* PEAS box */}
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-[11px] space-y-1">
                <div className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> PEAS Specification
                </div>
                <div><b>P:</b> {a.peas.performance}</div>
                <div><b>E:</b> {a.peas.environment}</div>
                <div><b>A:</b> {a.peas.actuators}</div>
                <div><b>S:</b> {a.peas.sensors}</div>
              </div>
            </div>

            {/* Live activity */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <MessageSquare className="w-3.5 h-3.5" /> Messages
                </span>
                <span className="font-mono font-semibold">
                  {a.messages_sent} sent / {a.messages_received} recv
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-[11px]">
                <div className="font-semibold text-slate-500 mb-0.5">Latest Decision</div>
                {a.latest_decision ? (
                  <div>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      [{a.latest_decision.subject}] {a.latest_decision.decision}:
                    </span>{' '}
                    {a.latest_decision.explanation}
                  </div>
                ) : (
                  <span className="italic text-slate-400">No decisions yet — run a simulation.</span>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
