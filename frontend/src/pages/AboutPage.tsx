import {
  CheckCircle2,
  ClipboardList,
  Cpu,
  Info,
  MapPin,
  ShieldAlert,
  Wifi,
} from 'lucide-react'
import { AnimatedCard, Card } from '../components/Badges'
import { EcoCollectFullLogo } from '../components/Logo'

export function AboutPage() {
  const agents = [
    {
      name: 'BinMonitorAgent',
      arch: 'Simple Reflex Agent',
      desc: 'Evaluates fill and odor thresholds via condition–action rules and validates sensor health.',
      icon: Wifi,
      cardBg: 'bg-emerald-50/75 dark:bg-emerald-500/10 border-emerald-200/70 dark:border-emerald-500/25',
      iconBg: 'bg-emerald-500 text-white',
    },
    {
      name: 'SchedulerAgent',
      arch: 'Utility-Based Agent',
      desc: 'Computes normalized weighted utility scores, ranks critical bins first, and negotiates proposals.',
      icon: ClipboardList,
      cardBg: 'bg-amber-50/75 dark:bg-amber-500/10 border-amber-200/70 dark:border-amber-500/25',
      iconBg: 'bg-amber-400 text-white',
    },
    {
      name: 'RouteTruckAgent',
      arch: 'Goal-Based Agent',
      desc: 'Enforces truck capacity constraints and plans Nearest Neighbor dispatch routes from the depot.',
      icon: MapPin,
      cardBg: 'bg-violet-50/75 dark:bg-violet-500/10 border-violet-200/70 dark:border-violet-500/25',
      iconBg: 'bg-violet-500 text-white',
    },
  ]

  const techStack = [
    'Python 3.12 · FastAPI',
    'SQLAlchemy · SQLite',
    'React 18 · TypeScript',
    'Tailwind CSS · Framer Motion',
    'Leaflet · Colombo GIS Map',
    'FIPA-ACL Message Bus',
  ]

  return (
    <div className="space-y-5 max-w-6xl">
      {/* Hero Brand Card */}
      <Card className="p-6 rounded-2xl bg-gradient-to-r from-[#dcfce7]/80 via-white to-[#ecfdf5]/80 dark:from-[#0a291f] dark:via-navy-900 dark:to-[#07211a] border-emerald-200/80 dark:border-emerald-800/50 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-emerald-200/60 dark:border-emerald-800/50">
          <EcoCollectFullLogo className="h-14" />
          <div className="text-left sm:text-right">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-600 text-white shadow-xs">
              EEI6320 · Project 5
            </span>
            <div className="text-xs font-medium text-slate-600 dark:text-emerald-200/80 mt-1.5">
              The Open University of Sri Lanka
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-lg font-display font-extrabold text-slate-900 dark:text-white">
            Intelligent Waste Management &amp; Collection System
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-4xl">
            EcoCollect is a full-stack multi-agent prototype demonstrating how three autonomous software agents cooperate
            through a FIPA-ACL-inspired message bus to monitor waste levels, prioritize urgent collection requests, and plan
            capacity-constrained collection routes.
          </p>
        </div>

        {/* 3 Pastel Agent Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          {agents.map((a, idx) => {
            const Icon = a.icon
            return (
              <AnimatedCard key={a.name} delay={idx * 0.05} className={`p-4 rounded-2xl border ${a.cardBg}`}>
                <div className="flex items-center gap-3 mb-2.5">
                  <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${a.iconBg}`}>
                    <Icon className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="font-mono text-xs font-extrabold text-slate-900 dark:text-white">{a.name}</div>
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{a.arch}</div>
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{a.desc}</p>
              </AnimatedCard>
            )
          })}
        </div>
      </Card>

      {/* Bottom 2-Column Split: Scope & Limitations + Technology & Verification */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="p-6 rounded-2xl lg:col-span-8 space-y-3.5 text-xs">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" />
            </span>
            <h3 className="text-sm font-bold">Scope, Assumptions &amp; Known Limitations</h3>
          </div>
          <ul className="space-y-2.5 text-slate-600 dark:text-slate-300 leading-relaxed">
            <li className="flex items-start gap-2">
              <Info className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span><b>Synthetic Dataset:</b> All 10 waste bins and coordinates are simulated for academic evaluation; no physical IoT sensors are connected.</span>
            </li>
            <li className="flex items-start gap-2">
              <Info className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span><b>Ordinary Municipal Waste:</b> Hospital-area bins represent ordinary municipal waste, not clinical or hazardous waste.</span>
            </li>
            <li className="flex items-start gap-2">
              <Info className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span><b>Euclidean Grid &amp; Colombo GIS Projection:</b> Route optimization distances are computed in kilometres on an abstract 10×10 km Euclidean grid and projected onto Colombo Municipal landmarks for visualization.</span>
            </li>
            <li className="flex items-start gap-2">
              <Info className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span><b>Heuristic Routing:</b> Nearest Neighbor is a fast greedy heuristic and does not guarantee a globally optimal TSP route.</span>
            </li>
            <li className="flex items-start gap-2">
              <Info className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span><b>Single Truck per Cycle:</b> Bins rejected due to capacity remain deferred and are reconsidered in subsequent cycles.</span>
            </li>
            <li className="flex items-start gap-2">
              <Info className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span><b>Knowledge Model:</b> Shared domain concepts are represented as Python dataclasses and structured JSON rather than a formal OWL ontology.</span>
            </li>
          </ul>
        </Card>

        <Card className="p-6 rounded-2xl lg:col-span-4 space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Cpu className="w-4 h-4" />
            </span>
            <h3 className="text-sm font-bold">Technology Stack</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {techStack.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold bg-emerald-50/90 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-500/20"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                {item}
              </span>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
