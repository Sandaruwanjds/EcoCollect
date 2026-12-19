import { Card } from '../components/Badges'

export function AboutPage() {
  return (
    <div className="space-y-6 max-w-4xl">
      <Card className="p-6 space-y-3">
        <h2 className="text-lg font-bold">EcoCollect — Intelligent Multi-Agent Waste Management System</h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Academic prototype developed for <b>EEI6320 / EES6320 — Intelligent Systems and Agent Technology (Project 5)</b> at
          <b> The Open University of Sri Lanka</b>. EcoCollect demonstrates how three autonomous software agents cooperate through a
          FIPA-ACL-inspired message bus to monitor waste levels, prioritize collection requests, and plan capacity-aware routes.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30">
            <div className="font-bold text-emerald-800 dark:text-emerald-300">Agent 01: BinMonitorAgent</div>
            <div className="text-slate-600 dark:text-slate-400 mt-1">Simple Reflex Agent using condition–action rules on fill level and odor risk.</div>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30">
            <div className="font-bold text-emerald-800 dark:text-emerald-300">Agent 02: SchedulerAgent</div>
            <div className="text-slate-600 dark:text-slate-400 mt-1">Utility-Based Agent computing weighted priority scores and managing proposals.</div>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30">
            <div className="font-bold text-emerald-800 dark:text-emerald-300">Agent 03: RouteTruckAgent</div>
            <div className="text-slate-600 dark:text-slate-400 mt-1">Goal-Based Agent enforcing truck capacity and planning Nearest Neighbor routes.</div>
          </div>
        </div>
      </Card>

      <Card className="p-6 space-y-2 text-sm">
        <h3 className="font-semibold">Scope, Assumptions &amp; Known Limitations</h3>
        <ul className="list-disc list-inside space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
          <li><b>Synthetic Dataset:</b> All 10 waste bins and coordinates are simulated for academic evaluation; no physical IoT sensors are connected.</li>
          <li><b>Ordinary Municipal Waste:</b> Hospital-area bins represent ordinary municipal waste, not clinical or hazardous waste.</li>
          <li><b>Euclidean Grid:</b> Distances are calculated in kilometres on an abstract 2-D grid rather than a real road network with traffic or one-way streets.</li>
          <li><b>Heuristic Routing:</b> Nearest Neighbor is a fast greedy heuristic and does not guarantee a globally optimal Traveling Salesman tour.</li>
          <li><b>Single Truck per Cycle:</b> One truck operates per cycle; bins rejected due to capacity remain deferred and are reconsidered in the next cycle.</li>
          <li><b>Knowledge Model:</b> Shared domain concepts are represented as Python dataclasses and structured JSON rather than a formal OWL ontology.</li>
        </ul>
      </Card>
    </div>
  )
}
