import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Pause, Play, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react'
import type { RouteData, RouteStop } from '../types'
import { conditionHex } from './Badges'

export interface MapBinPoint {
  bin_id: string
  location_name: string
  x: number
  y: number
  fill_level: number
  condition: string
}

interface CityMapProps {
  bins: MapBinPoint[]
  route?: RouteData | null
  comparisonRoute?: RouteData | null
  showComparison?: boolean
  compact?: boolean
}

const PAD = 50
const GRID_MAX = 10
const VIEW_W = 560
const VIEW_H = 440

function toSvg(x: number, y: number) {
  const sx = PAD + (x / GRID_MAX) * (VIEW_W - PAD * 2)
  const sy = VIEW_H - PAD - (y / GRID_MAX) * (VIEW_H - PAD * 2)
  return { sx, sy }
}

export function CityMap({ bins, route, comparisonRoute, showComparison = false, compact = false }: CityMapProps) {
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const dragStart = useRef({ x: 0, y: 0 })

  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)

  const stops: RouteStop[] = route?.stops ?? []
  const maxStep = Math.max(stops.length - 1, 0)

  useEffect(() => {
    setPlaying(false)
    setProgress(0)
  }, [route?.total_distance, stops.length])

  useEffect(() => {
    if (!playing || maxStep === 0) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      setProgress((prev) => {
        const next = prev + dt * 0.85
        if (next >= maxStep) {
          setPlaying(false)
          return maxStep
        }
        return next
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, maxStep])

  const stopNumberByBin = useMemo(() => {
    const map: Record<string, number> = {}
    let num = 1
    for (const s of stops) {
      if (s.bin_id && !(s.bin_id in map)) {
        map[s.bin_id] = num++
      }
    }
    return map
  }, [stops])

  const truckPos = useMemo(() => {
    if (stops.length === 0) return toSvg(0, 0)
    const idx = Math.min(Math.floor(progress), Math.max(stops.length - 2, 0))
    const frac = progress - idx
    const a = stops[idx]
    const b = stops[Math.min(idx + 1, stops.length - 1)]
    return toSvg(a.x + (b.x - a.x) * frac, a.y + (b.y - a.y) * frac)
  }, [stops, progress])

  const depot = toSvg(0, 0)

  const handleMouseDown = (e: React.MouseEvent) => {
    if (compact) return
    setDragging(true)
    dragStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y }
  }
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging) return
    setPan({ x: e.clientX - dragStart.current.x, y: e.clientY - dragStart.current.y })
  }
  const handleMouseUp = () => setDragging(false)

  const resetView = () => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }

  return (
    <div className="space-y-3">
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (progress >= maxStep) setProgress(0)
                setPlaying((p) => !p)
              }}
              disabled={maxStep === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-40 transition-colors"
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              {playing ? 'Pause Replay' : 'Replay Truck Route'}
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false)
                setProgress(0)
              }}
              disabled={maxStep === 0}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.2, +(z + 0.2).toFixed(1)))}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              title="Zoom in"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.7, +(z - 0.2).toFixed(1)))}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              title="Zoom out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={resetView}
              className="px-2 py-1 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 tabular-nums"
            >
              {Math.round(zoom * 100)}%
            </button>
          </div>
        </div>
      )}

      <div
        className={`relative overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-navy-950 ${compact ? '' : 'cursor-grab active:cursor-grabbing'}`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className={`w-full ${compact ? 'h-56' : 'h-[420px]'} select-none`}>
          <defs>
            <marker id="arrow-emerald" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669" />
            </marker>
          </defs>
          <g transform={`translate(${pan.x}, ${pan.y}) translate(${VIEW_W / 2}, ${VIEW_H / 2}) scale(${zoom}) translate(${-VIEW_W / 2}, ${-VIEW_H / 2})`}>
            {Array.from({ length: GRID_MAX + 1 }).map((_, i) => {
              const p1 = toSvg(i, 0)
              const p2 = toSvg(i, GRID_MAX)
              const h1 = toSvg(0, i)
              const h2 = toSvg(GRID_MAX, i)
              return (
                <g key={i}>
                  <line x1={p1.sx} y1={p1.sy} x2={p2.sx} y2={p2.sy} stroke="currentColor" className="text-slate-200/80 dark:text-slate-800/70" strokeWidth="1" />
                  <line x1={h1.sx} y1={h1.sy} x2={h2.sx} y2={h2.sy} stroke="currentColor" className="text-slate-200/80 dark:text-slate-800/70" strokeWidth="1" />
                  {!compact && i % 2 === 0 && (
                    <>
                      <text x={p1.sx} y={VIEW_H - 28} textAnchor="middle" className="fill-slate-400 text-[10px] font-mono">{i} km</text>
                      <text x={24} y={h1.sy + 3} textAnchor="middle" className="fill-slate-400 text-[10px] font-mono">{i}</text>
                    </>
                  )}
                </g>
              )
            })}

            {showComparison && comparisonRoute && comparisonRoute.stops.length > 1 && (
              <polyline
                fill="none"
                stroke="#94a3b8"
                strokeWidth="1.8"
                strokeDasharray="6 4"
                points={comparisonRoute.stops
                  .map((s) => {
                    const p = toSvg(s.x, s.y)
                    return `${p.sx},${p.sy}`
                  })
                  .join(' ')}
              />
            )}

            {stops.length > 1 &&
              stops.slice(0, -1).map((from, idx) => {
                const to = stops[idx + 1]
                const a = toSvg(from.x, from.y)
                const b = toSvg(to.x, to.y)
                const mx = (a.sx + b.sx) / 2
                const my = (a.sy + b.sy) / 2
                return (
                  <g key={`${from.sequence}-${to.sequence}`}>
                    <motion.path
                      d={`M ${a.sx} ${a.sy} L ${b.sx} ${b.sy}`}
                      fill="none"
                      stroke="#059669"
                      strokeWidth="2.5"
                      markerEnd="url(#arrow-emerald)"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.35, delay: idx * 0.06 }}
                    />
                    {!compact && (
                      <text x={mx} y={my - 5} textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-400 text-[9px] font-mono font-medium">
                        {to.leg_distance.toFixed(1)} km
                      </text>
                    )}
                  </g>
                )
              })}

            {/* Depot */}
            <g transform={`translate(${depot.sx}, ${depot.sy})`}>
              <rect x="-11" y="-11" width="22" height="22" rx="5" fill="#0b1222" stroke="#10b981" strokeWidth="2" />
              <text x="0" y="3.5" textAnchor="middle" className="fill-white text-[9px] font-mono font-bold">D</text>
              <text x="0" y="23" textAnchor="middle" className="fill-slate-700 dark:fill-slate-300 text-[10px] font-semibold">
                Depot (0,0)
              </text>
            </g>

            {/* Bins */}
            {bins.map((b) => {
              const p = toSvg(b.x, b.y)
              const stopNum = stopNumberByBin[b.bin_id]
              const color = conditionHex(b.condition)
              return (
                <g key={b.bin_id} transform={`translate(${p.sx}, ${p.sy})`}>
                  <circle
                    r={stopNum ? 11 : 8}
                    fill={color}
                    stroke="#ffffff"
                    strokeWidth="2"
                    opacity={stopNum || stops.length <= 1 ? 1 : 0.45}
                  />
                  {stopNum ? (
                    <text x="0" y="3.5" textAnchor="middle" className="fill-white text-[10px] font-mono font-bold">
                      {stopNum}
                    </text>
                  ) : null}
                  <text
                    x="0"
                    y={stopNum ? -15 : -12}
                    textAnchor="middle"
                    className="fill-slate-800 dark:fill-slate-200 text-[9.5px] font-mono font-semibold"
                  >
                    {b.bin_id}
                  </text>
                  {!compact && (
                    <text x="0" y={stopNum ? 22 : 19} textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[8.5px]">
                      {b.location_name} ({b.fill_level.toFixed(0)}%)
                    </text>
                  )}
                </g>
              )
            })}

            {/* Animated truck marker */}
            {stops.length > 1 && (playing || progress > 0) && (
              <g transform={`translate(${truckPos.sx}, ${truckPos.sy})`}>
                <circle r="13" fill="#10b981" fillOpacity="0.22" />
                <circle r="9" fill="#0b1222" stroke="#34d399" strokeWidth="2.5" />
                <text x="0" y="3" textAnchor="middle" className="fill-emerald-300 text-[9px] font-mono font-bold">T</text>
              </g>
            )}
          </g>
        </svg>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-navy-900 border border-emerald-500 inline-block" /> Depot (0, 0)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-red-500 inline-block" /> Critical
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-orange-500 inline-block" /> High
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" /> Moderate
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> Normal
        </span>
        {showComparison && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 border-t-2 border-dashed border-slate-400 inline-block" /> Baseline
          </span>
        )}
        <span className="ml-auto text-[10px] font-mono text-slate-400">
          Simulated Euclidean Grid (km)
        </span>
      </div>
    </div>
  )
}
