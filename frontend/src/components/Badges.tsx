import React from 'react'

const CONDITION_STYLES: Record<string, string> = {
  NORMAL: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  MODERATE: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  HIGH: 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300',
  CRITICAL: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
}

const STATUS_STYLES: Record<string, string> = {
  COLLECTED: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  ACCEPTED: 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300',
  PROPOSED: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300',
  DEFERRED: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
  REJECTED: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
  SKIPPED: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  NOT_REQUIRED: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  PENDING: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300',
  SENSOR_FAULT: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300',
}

const PERFORMATIVE_STYLES: Record<string, string> = {
  INFORM: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300',
  PROPOSE: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300',
  ACCEPT: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  REJECT: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
  REQUEST: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  CONFIRM: 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300',
  FAILURE: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
}

export function ConditionBadge({ value }: { value: string }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${CONDITION_STYLES[value] || 'bg-slate-100 text-slate-700'}`}>
      {value}
    </span>
  )
}

export function PriorityBadge({ value }: { value: string }) {
  const map: Record<string, string> = {
    CRITICAL: CONDITION_STYLES.CRITICAL,
    HIGH: CONDITION_STYLES.HIGH,
    MEDIUM: CONDITION_STYLES.MODERATE,
    SKIPPED: STATUS_STYLES.SKIPPED,
  }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${map[value] || STATUS_STYLES.SKIPPED}`}>
      {value}
    </span>
  )
}

export function StatusBadge({ value }: { value: string }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_STYLES[value] || STATUS_STYLES.SKIPPED}`}>
      {value.replace(/_/g, ' ')}
    </span>
  )
}

export function PerformativeBadge({ value }: { value: string }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-semibold ${PERFORMATIVE_STYLES[value] || 'bg-slate-100 text-slate-700'}`}>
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
    <div className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm ${className}`}>
      {children}
    </div>
  )
}
