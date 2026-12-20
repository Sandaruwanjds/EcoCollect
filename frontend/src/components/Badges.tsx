import React from 'react'
import { motion } from 'framer-motion'

const CONDITION_STYLES: Record<string, { badge: string; dot: string }> = {
  NORMAL: {
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/25',
    dot: 'bg-emerald-500',
  },
  MODERATE: {
    badge: 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/25',
    dot: 'bg-amber-500',
  },
  HIGH: {
    badge: 'bg-orange-50 text-orange-700 ring-orange-600/20 dark:bg-orange-500/10 dark:text-orange-300 dark:ring-orange-500/25',
    dot: 'bg-orange-500',
  },
  CRITICAL: {
    badge: 'bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/25',
    dot: 'bg-red-500',
  },
}

const STATUS_STYLES: Record<string, string> = {
  COLLECTED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/25',
  COMPLETED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/25',
  ACCEPTED: 'bg-teal-50 text-teal-700 ring-teal-600/20 dark:bg-teal-500/10 dark:text-teal-300 dark:ring-teal-500/25',
  PROPOSED: 'bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-500/25',
  DEFERRED: 'bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/25',
  REJECTED: 'bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/25',
  ABORTED: 'bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/25',
  FAILED: 'bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/25',
  SKIPPED: 'bg-slate-100 text-slate-600 ring-slate-500/15 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700',
  NOT_REQUIRED: 'bg-slate-100 text-slate-600 ring-slate-500/15 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700',
  PENDING: 'bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
  SENSOR_FAULT: 'bg-purple-50 text-purple-700 ring-purple-600/20 dark:bg-purple-500/10 dark:text-purple-300 dark:ring-purple-500/25',
}

const PERFORMATIVE_STYLES: Record<string, string> = {
  INFORM: 'bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-500/25',
  PROPOSE: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20 dark:bg-indigo-500/10 dark:text-indigo-300 dark:ring-indigo-500/25',
  ACCEPT: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/25',
  REJECT: 'bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/25',
  REQUEST: 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/25',
  CONFIRM: 'bg-teal-50 text-teal-700 ring-teal-600/20 dark:bg-teal-500/10 dark:text-teal-300 dark:ring-teal-500/25',
  FAILURE: 'bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/25',
}

export function ConditionBadge({ value }: { value: string }) {
  const style = CONDITION_STYLES[value] || CONDITION_STYLES.NORMAL
  const isCritical = value === 'CRITICAL'
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide ring-1 ring-inset ${style.badge}`}>
      <span className="relative flex h-1.5 w-1.5">
        {isCritical && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
        )}
        <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${style.dot}`} />
      </span>
      {value}
    </span>
  )
}

export function PriorityBadge({ value }: { value: string }) {
  const map: Record<string, string> = {
    CRITICAL: CONDITION_STYLES.CRITICAL.badge,
    HIGH: CONDITION_STYLES.HIGH.badge,
    MEDIUM: CONDITION_STYLES.MODERATE.badge,
    SKIPPED: STATUS_STYLES.SKIPPED,
  }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold tracking-wide ring-1 ring-inset ${map[value] || STATUS_STYLES.SKIPPED}`}>
      {value}
    </span>
  )
}

export function StatusBadge({ value }: { value: string }) {
  const prefix =
    value === 'COMPLETED' || value === 'COLLECTED' || value === 'ACCEPTED'
      ? '✓ '
      : value === 'ABORTED' || value === 'FAILED' || value === 'REJECTED'
        ? '✕ '
        : ''
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ring-1 ring-inset ${STATUS_STYLES[value] || STATUS_STYLES.SKIPPED}`}>
      {prefix}
      {value.replace(/_/g, ' ')}
    </span>
  )
}

export function PerformativeBadge({ value }: { value: string }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-semibold ring-1 ring-inset ${PERFORMATIVE_STYLES[value] || STATUS_STYLES.SKIPPED}`}>
      {value}
    </span>
  )
}

export function fillBarColor(fill: number): string {
  if (fill >= 95) return 'bg-red-500'
  if (fill > 75) return 'bg-orange-500'
  if (fill >= 50) return 'bg-amber-500'
  return 'bg-emerald-500'
}

export function conditionHex(condition: string): string {
  switch (condition) {
    case 'CRITICAL':
      return '#ef4444'
    case 'HIGH':
      return '#f97316'
    case 'MODERATE':
      return '#f59e0b'
    default:
      return '#10b981'
  }
}

export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`bg-white dark:bg-navy-900 border border-slate-200/80 dark:border-slate-800/80 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors ${className}`}
    >
      {children}
    </div>
  )
}

export function AnimatedCard({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode
  className?: string
  delay?: number
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      whileHover={{ y: -2, transition: { duration: 0.18 } }}
      transition={{ duration: 0.3, delay, ease: [0.22, 1, 0.36, 1] }}
      className={`bg-white dark:bg-navy-900 border border-slate-200/80 dark:border-emerald-950/80 rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.05)] hover:shadow-[0_8px_20px_rgba(16,185,129,0.08)] hover:border-emerald-300/60 dark:hover:border-emerald-700/60 transition-all ${className}`}
    >
      {children}
    </motion.div>
  )
}
