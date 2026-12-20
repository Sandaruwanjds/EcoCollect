export function EcoCollectLogo({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <div
      className={`inline-flex items-center justify-center shrink-0 ${className}`}
      aria-label="EcoCollect Logo"
    >
      <img
        src="/ecocollect-icon.png"
        alt="EcoCollect"
        className="w-full h-full object-contain drop-shadow-[0_2px_8px_rgba(34,197,94,0.28)]"
      />
    </div>
  )
}

export function EcoCollectFullLogo({ className = 'h-12' }: { className?: string }) {
  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <img
        src="/ecocollect-icon.png"
        alt="EcoCollect"
        className="h-full w-auto object-contain drop-shadow-[0_2px_8px_rgba(34,197,94,0.25)]"
      />
      <div className="leading-tight">
        <div className="font-display font-extrabold text-xl tracking-tight">
          <span className="text-emerald-950 dark:text-white">Eco</span>
          <span className="text-emerald-600 dark:text-emerald-400">Collect</span>
        </div>
        <div className="text-[11px] font-medium text-slate-500 dark:text-emerald-200/70">
          Intelligent Waste Management
        </div>
      </div>
    </div>
  )
}
