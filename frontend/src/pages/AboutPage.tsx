import { AnimatedCard, Card } from '../components/Badges'
import { EcoCollectFullLogo } from '../components/Logo'

export function AboutPage() {
  return (
    <div className="space-y-6 max-w-4xl">
      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-200/70 dark:border-slate-800">
          <EcoCollectFullLogo className="h-14" />
          <div className="text-right">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              EEI6320 / EES6320 · Project 5
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              The Open University of Sri Lanka
            </div>
          </div>
        </div>
        <h2 className="text-lg font-bold">Intelligent Waste Management &amp; Collection System</h2>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          EcoCollect is a full-stack multi-agent prototype demonstrating how three autonomous software agents cooperate
          through a FIPA-ACL-inspired message bus to monitor waste levels, prioritize urgent collection requests, and plan
          capacity-constrained collection routes.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
          {[
            { name: 'BinMonitorAgent', arch: 'Simple Reflex Agent', desc: 'Evaluates fill and odor thresholds via condition–action rules.' },
            { name: 'SchedulerAgent', arch: 'Utility-Based Agent', desc: 'Computes normalized weighted utility scores and negotiates proposals.' },
            { name: 'RouteTruckAgent', arch: 'Goal-Based Agent', desc: 'Enforces truck capacity and plans Nearest Neighbor dispatch routes.' },
          ].map((a, idx) => (
            <AnimatedCard key={a.name} delay={idx * 0.05} className="p-3.5 bg-slate-50/70 dark:bg-slate-800/40">
              <div className="font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">{a.name}</div>
              <div className="font-semibold text-xs mt-0.5">{a.arch}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{a.desc}</div>
            </AnimatedCard>
          ))}
        </div>
      </Card>

      <Card className="p-6 space-y-2.5 text-xs">
        <h3 className="text-sm font-bold">Scope, Assumptions &amp; Known Limitations</h3>
        <ul className="list-disc list-inside space-y-1.5 text-slate-600 dark:text-slate-300 leading-relaxed">
          <li><b>Synthetic Dataset:</b> All 10 waste bins and coordinates are simulated for academic evaluation; no physical IoT sensors are connected.</li>
          <li><b>Ordinary Municipal Waste:</b> Hospital-area bins represent ordinary municipal waste, not clinical or hazardous waste.</li>
          <li><b>Euclidean Grid:</b> Distances are calculated in kilometres on an abstract 10×10 km grid rather than a live road network.</li>
          <li><b>Heuristic Routing:</b> Nearest Neighbor is a fast greedy heuristic and does not guarantee a globally optimal route.</li>
          <li><b>Single Truck per Cycle:</b> Bins rejected due to capacity remain deferred and are reconsidered in subsequent cycles.</li>
          <li><b>Knowledge Model:</b> Shared domain concepts are represented as Python dataclasses and structured JSON rather than a formal OWL ontology.</li>
        </ul>
      </Card>
    </div>
  )
}
