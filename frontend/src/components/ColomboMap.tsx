import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Crosshair, Layers, Pause, Play, RotateCcw } from 'lucide-react'
import type { RouteData, RouteStop } from '../types'
import { conditionHex } from './Badges'
import type { MapBinPoint } from './CityMap'

interface ColomboMapProps {
  bins: MapBinPoint[]
  route?: RouteData | null
  comparisonRoute?: RouteData | null
  showComparison?: boolean
  compact?: boolean
  datasetKey?: string
}

interface ColomboLandmark {
  lat: number
  lng: number
  landmark: string
  area: string
  category:
    | 'hospital'
    | 'market'
    | 'civic'
    | 'railway'
    | 'park'
    | 'school'
    | 'residential'
    | 'commercial'
    | 'bus'
}

interface ZoneConfig {
  label: string
  center: [number, number]
  depot: { lat: number; lng: number; name: string; area: string }
  bins: Record<string, ColomboLandmark>
}

export const COLOMBO_ZONES: Record<string, ZoneConfig> = {
  colombo_central: {
    label: 'Colombo Central · Live GIS',
    center: [6.9175, 79.8605],
    depot: {
      lat: 6.931,
      lng: 79.8745,
      name: 'CMC Central Depot',
      area: 'Maligawatta, Colombo 10',
    },
    bins: {
      'BIN-001': { lat: 6.9188, lng: 79.8689, landmark: 'National Hospital of Sri Lanka', area: 'Regent St, Colombo 10', category: 'hospital' },
      'BIN-002': { lat: 6.9362, lng: 79.8508, landmark: 'Pettah Central Market', area: 'Pettah, Colombo 11', category: 'market' },
      'BIN-003': { lat: 6.9154, lng: 79.8636, landmark: 'Colombo Town Hall', area: 'Cinnamon Gardens, Colombo 07', category: 'civic' },
      'BIN-004': { lat: 6.9293, lng: 79.8657, landmark: 'Maradana Railway Station', area: 'Maradana, Colombo 10', category: 'railway' },
      'BIN-005': { lat: 6.9132, lng: 79.8602, landmark: 'Viharamahadevi Park', area: 'Colombo 07', category: 'park' },
      'BIN-006': { lat: 6.9042, lng: 79.8615, landmark: 'Royal College Colombo', area: 'Reid Ave, Colombo 07', category: 'school' },
      'BIN-007': { lat: 6.9082, lng: 79.8718, landmark: 'Cinnamon Gardens Residential', area: 'Ward Place, Colombo 07', category: 'residential' },
      'BIN-008': { lat: 6.8935, lng: 79.8555, landmark: 'Bambalapitiya Residential', area: 'Colombo 04', category: 'residential' },
      'BIN-009': { lat: 6.9271, lng: 79.8448, landmark: 'One Galle Face Complex', area: 'Galle Face, Colombo 02', category: 'commercial' },
      'BIN-010': { lat: 6.9332, lng: 79.8556, landmark: 'Pettah Central Bus Stand', area: 'Bastian Mw, Colombo 11', category: 'bus' },
    },
  },
  colombo_north: {
    label: 'Colombo North & Port · Live GIS',
    center: [6.9535, 79.871],
    depot: {
      lat: 6.9472,
      lng: 79.8748,
      name: 'Grandpass Municipal Yard',
      area: 'Grandpass, Colombo 14',
    },
    bins: {
      'BIN-001': { lat: 6.9635, lng: 79.8685, landmark: 'Modara Clinic', area: 'Modara, Colombo 15', category: 'hospital' },
      'BIN-002': { lat: 6.9578, lng: 79.8862, landmark: 'Peliyagoda Fish Market', area: 'Peliyagoda', category: 'market' },
      'BIN-003': { lat: 6.9488, lng: 79.8622, landmark: 'Kotahena Civic Hub', area: 'Kotahena, Colombo 13', category: 'civic' },
      'BIN-004': { lat: 6.9378, lng: 79.8798, landmark: 'Dematagoda Station', area: 'Dematagoda, Colombo 09', category: 'railway' },
      'BIN-005': { lat: 6.9708, lng: 79.8698, landmark: 'Crow Island Beach Park', area: 'Mattakkuliya, Colombo 15', category: 'park' },
      'BIN-006': { lat: 6.9462, lng: 79.8595, landmark: "St. Benedict's College", area: 'Kotahena, Colombo 13', category: 'school' },
      'BIN-007': { lat: 6.9672, lng: 79.8772, landmark: 'Mattakkuliya Residential', area: 'Colombo 15', category: 'residential' },
      'BIN-008': { lat: 6.9512, lng: 79.8775, landmark: 'Grandpass Residential', area: 'Colombo 14', category: 'residential' },
      'BIN-009': { lat: 6.9422, lng: 79.8648, landmark: 'Armour St. Complex', area: 'Colombo 12', category: 'commercial' },
      'BIN-010': { lat: 6.9438, lng: 79.8512, landmark: 'Colombo Port Gate', area: 'Kochchikade, Colombo 13', category: 'bus' },
    },
  },
  colombo_south: {
    label: 'Colombo South & Coastal · Live GIS',
    center: [6.8665, 79.8725],
    depot: {
      lat: 6.8585,
      lng: 79.8712,
      name: 'Dehiwala Municipal Depot',
      area: 'Dehiwala-Mount Lavinia',
    },
    bins: {
      'BIN-001': { lat: 6.8668, lng: 79.8768, landmark: 'Colombo Central Hospital', area: 'Colombo South', category: 'hospital' },
      'BIN-002': { lat: 6.8742, lng: 79.8602, landmark: 'Wellawatte Market', area: 'Wellawatte, Colombo 06', category: 'market' },
      'BIN-003': { lat: 6.8528, lng: 79.8654, landmark: 'Dehiwala Civic Center', area: 'Galle Rd, Dehiwala', category: 'civic' },
      'BIN-004': { lat: 6.8248, lng: 79.8645, landmark: 'Ratmalana Railway Station', area: 'Ratmalana', category: 'railway' },
      'BIN-005': { lat: 6.8898, lng: 79.8885, landmark: 'Nawala Wetland Park', area: 'Nawala', category: 'park' },
      'BIN-006': { lat: 6.8895, lng: 79.8582, landmark: 'Visakha Vidyalaya', area: 'Vajira Rd, Colombo 04', category: 'school' },
      'BIN-007': { lat: 6.8832, lng: 79.8668, landmark: 'Havelock Town Residential', area: 'Colombo 05', category: 'residential' },
      'BIN-008': { lat: 6.8785, lng: 79.8782, landmark: 'Kirulapone Residential', area: 'Colombo 05', category: 'residential' },
      'BIN-009': { lat: 6.8698, lng: 79.8896, landmark: 'Nugegoda Supermarket', area: 'High Level Rd, Nugegoda', category: 'commercial' },
      'BIN-010': { lat: 6.8465, lng: 79.8648, landmark: 'Dehiwala Bus Stand', area: 'Dehiwala', category: 'bus' },
    },
  },
}

// Keep backward-compatible exports
export const COLOMBO_DEPOT = COLOMBO_ZONES.colombo_central.depot
export const COLOMBO_BIN_COORDS = COLOMBO_ZONES.colombo_central.bins

export const ROUTE_LEG_COLORS = [
  '#10b981', // Leg 1: Emerald
  '#0ea5e9', // Leg 2: Sky Blue
  '#8b5cf6', // Leg 3: Violet
  '#f59e0b', // Leg 4: Amber
  '#f43f5e', // Leg 5: Rose
  '#06b6d4', // Leg 6: Cyan
  '#ec4899', // Leg 7: Pink
  '#84cc16', // Leg 8: Lime
  '#6366f1', // Leg 9: Indigo
  '#14b8a6', // Leg 10: Teal
]
const RETURN_LEG_COLOR = '#0f766e'

function detectZone(datasetKey: string | undefined, bins: MapBinPoint[]): ZoneConfig {
  if (datasetKey && COLOMBO_ZONES[datasetKey]) {
    return COLOMBO_ZONES[datasetKey]
  }
  const names = bins.map((b) => b.location_name.toLowerCase()).join(' ')
  if (names.includes('peliyagoda') || names.includes('modara') || names.includes('kotahena')) {
    return COLOMBO_ZONES.colombo_north
  }
  if (names.includes('dehiwala') || names.includes('wellawatte') || names.includes('nugegoda')) {
    return COLOMBO_ZONES.colombo_south
  }
  return COLOMBO_ZONES.colombo_central
}

function toZoneLatLng(zone: ZoneConfig, binId: string | null | undefined, x: number, y: number): [number, number] {
  if (!binId) return [zone.depot.lat, zone.depot.lng]
  const known = zone.bins[binId]
  if (known) return [known.lat, known.lng]
  const lat = zone.center[0] - 0.025 + (y / 10) * 0.05
  const lng = zone.center[1] - 0.02 + (x / 10) * 0.04
  return [lat, lng]
}

function getCategorySvg(category: ColomboLandmark['category']): string {
  switch (category) {
    case 'hospital':
      return `<path d="M11 4h2v6h6v2h-6v6h-2v-6H5v-2h6V4z" fill="currentColor"/>`
    case 'market':
      return `<path d="M4 9l1.5-4.5h13L20 9M4 9v10a1 1 0 001 1h14a1 1 0 001-1V9M4 9h16M9 20v-6h6v6" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
    case 'civic':
      return `<path d="M3 21h18M4 18h16M6 18V9m4 9V9m4 9V9m4 9V9M2 9l10-6 10 6H2z" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
    case 'railway':
      return `<rect x="5" y="3" width="14" height="14" rx="3" stroke="currentColor" stroke-width="2" fill="none"/><path d="M5 11h14M9 14h.01M15 14h.01M8 21l2-4m6 4l-2-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`
    case 'park':
      return `<path d="M12 22v-7m0 0l-5-3 5-8 5 8-5 3zm-4 3l4-2 4 2" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
    case 'school':
      return `<path d="M22 10L12 5 2 10l10 5 10-5zM6 12v5c0 1.66 2.69 3 6 3s6-1.34 6-3v-5" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
    case 'commercial':
      return `<path d="M6 8h12l1 12H5L6 8zm3 0V6a3 3 0 016 0v2" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
    case 'bus':
      return `<rect x="4" y="4" width="16" height="13" rx="2" stroke="currentColor" stroke-width="2" fill="none"/><path d="M4 10h16M8 14h.01M16 14h.01M6 17v2m12-2v2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`
    case 'residential':
    default:
      return `<path d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1v-9.5z" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
  }
}

function createBinIcon(
  bin: MapBinPoint,
  meta: ColomboLandmark | undefined,
  stopNum: number | undefined,
  compact: boolean,
): L.DivIcon {
  const color = conditionHex(bin.condition)
  const category = meta?.category ?? 'residential'
  const isCritical = bin.condition === 'CRITICAL'
  const size = compact ? 30 : 36

  const html = `
    <div class="ec-marker-wrap" style="position:relative;display:flex;flex-direction:column;align-items:center;">
      ${
        isCritical
          ? `<span class="ec-pulse-ring" style="position:absolute;top:0;width:${size}px;height:${size}px;border-radius:9999px;background:${color};opacity:0.35;"></span>`
          : ''
      }
      <div style="
        position:relative;
        width:${size}px;
        height:${size}px;
        border-radius:9999px;
        background:${color};
        border:2.5px solid #ffffff;
        box-shadow:0 4px 12px rgba(15,23,42,0.32);
        display:flex;
        align-items:center;
        justify-content:center;
        color:#ffffff;
      ">
        <svg viewBox="0 0 24 24" width="${compact ? 15 : 18}" height="${compact ? 15 : 18}">
          ${getCategorySvg(category)}
        </svg>
        ${
          stopNum !== undefined
            ? `<span style="
                position:absolute;
                top:-6px;
                right:-6px;
                min-width:19px;
                height:19px;
                padding:0 4px;
                border-radius:9999px;
                background:#059669;
                border:2px solid #ffffff;
                color:#ffffff;
                font-family:ui-monospace,SFMono-Regular,monospace;
                font-size:10px;
                font-weight:700;
                display:flex;
                align-items:center;
                justify-content:center;
                box-shadow:0 2px 6px rgba(0,0,0,0.28);
              ">${stopNum}</span>`
            : ''
        }
      </div>
      ${
        !compact
          ? `<div style="
              margin-top:3px;
              padding:1px 6px;
              border-radius:6px;
              background:rgba(15,23,42,0.88);
              color:#f8fafc;
              font-size:10px;
              font-weight:600;
              font-family:ui-monospace,SFMono-Regular,monospace;
              white-space:nowrap;
              box-shadow:0 2px 6px rgba(0,0,0,0.2);
              border:1px solid rgba(255,255,255,0.14);
            ">${bin.bin_id} · ${Math.round(bin.fill_level)}%</div>`
          : ''
      }
    </div>
  `

  return L.divIcon({
    html,
    className: 'ec-custom-div-icon',
    iconSize: [compact ? 30 : 88, compact ? 30 : 56],
    iconAnchor: [compact ? 15 : 44, size / 2],
    popupAnchor: [0, -(size / 2 + 6)],
  })
}

function createDepotIcon(depotName: string, compact: boolean): L.DivIcon {
  const size = compact ? 32 : 40
  const html = `
    <div style="display:flex;flex-direction:column;align-items:center;">
      <div style="
        width:${size}px;
        height:${size}px;
        border-radius:10px;
        background:linear-gradient(135deg,#062d2b,#0f766e);
        border:2.5px solid #10b981;
        box-shadow:0 6px 16px rgba(16,185,129,0.4);
        display:flex;
        align-items:center;
        justify-content:center;
        color:#6ee7b7;
      ">
        <svg viewBox="0 0 24 24" width="${compact ? 17 : 21}" height="${compact ? 17 : 21}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 21V9l9-6 9 6v12"/>
          <path d="M9 21v-7h6v7"/>
        </svg>
      </div>
      <div style="
        margin-top:3px;
        padding:1px 7px;
        border-radius:6px;
        background:#059669;
        color:#ffffff;
        font-size:10px;
        font-weight:700;
        white-space:nowrap;
        box-shadow:0 2px 6px rgba(0,0,0,0.22);
      ">${compact ? 'Depot' : depotName}</div>
    </div>
  `
  return L.divIcon({
    html,
    className: 'ec-custom-div-icon',
    iconSize: [120, 58],
    iconAnchor: [60, size / 2],
    popupAnchor: [0, -(size / 2 + 6)],
  })
}

function createLegBadgeIcon(label: string, color: string): L.DivIcon {
  const html = `
    <div style="
      display:inline-flex;
      align-items:center;
      justify-content:center;
      padding:2px 7px;
      border-radius:9999px;
      background:${color};
      color:#ffffff;
      border:2px solid #ffffff;
      font-family:ui-monospace,SFMono-Regular,monospace;
      font-size:9.5px;
      font-weight:800;
      white-space:nowrap;
      box-shadow:0 3px 8px rgba(15,23,42,0.3);
    ">${label}</div>
  `
  return L.divIcon({
    html,
    className: 'ec-custom-div-icon',
    iconSize: [64, 22],
    iconAnchor: [32, 11],
  })
}

function createTruckIcon(): L.DivIcon {
  const html = `
    <div style="position:relative;display:flex;align-items:center;justify-content:center;">
      <span class="ec-pulse-ring" style="position:absolute;width:44px;height:44px;border-radius:9999px;background:#10b981;opacity:0.4;"></span>
      <div style="
        position:relative;
        width:38px;
        height:38px;
        border-radius:9999px;
        background:linear-gradient(135deg,#059669,#10b981);
        border:3px solid #ffffff;
        box-shadow:0 6px 18px rgba(5,150,105,0.55);
        display:flex;
        align-items:center;
        justify-content:center;
        color:#ffffff;
      ">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M10 17h4V5H2v12h3"/>
          <path d="M14 9h4l4 4v4h-3"/>
          <circle cx="7.5" cy="17.5" r="2.5"/>
          <circle cx="17.5" cy="17.5" r="2.5"/>
        </svg>
      </div>
    </div>
  `
  return L.divIcon({
    html,
    className: 'ec-custom-div-icon',
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  })
}

type TileStyle = 'street' | 'osm' | 'satellite' | 'dark'

function getTileConfig(style: TileStyle) {
  if (style === 'satellite') {
    return {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      attribution: '&copy; Esri &mdash; World Imagery',
      className: '',
    }
  }
  if (style === 'osm') {
    return {
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; OpenStreetMap contributors',
      className: '',
    }
  }
  if (style === 'dark') {
    return {
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; OpenStreetMap contributors',
      className: 'ec-dark-tiles',
    }
  }
  return {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri &mdash; World Street Map',
    className: '',
  }
}

export function ColomboMap({
  bins,
  route,
  comparisonRoute,
  showComparison = false,
  compact = false,
  datasetKey,
}: ColomboMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const tileLayerRef = useRef<L.TileLayer | null>(null)
  const overlayGroupRef = useRef<L.LayerGroup | null>(null)
  const truckMarkerRef = useRef<L.Marker | null>(null)

  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark'),
  )
  const [tileStyle, setTileStyle] = useState<TileStyle>('street')
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<1 | 2>(1)
  const [progress, setProgress] = useState(0)

  const zone = useMemo(() => detectZone(datasetKey, bins), [datasetKey, bins])
  const stops: RouteStop[] = route?.stops ?? []
  const maxStep = Math.max(stops.length - 1, 0)

  const routeLatLngs = useMemo(
    () => stops.map((s) => toZoneLatLng(zone, s.bin_id, s.x, s.y)),
    [stops, zone],
  )

  const routeLegs = useMemo(() => {
    if (stops.length < 2) return []
    return stops.slice(0, -1).map((from, idx) => {
      const to = stops[idx + 1]
      const isReturn = to.stop_type === 'DEPOT' && idx === stops.length - 2
      const color = isReturn ? RETURN_LEG_COLOR : ROUTE_LEG_COLORS[idx % ROUTE_LEG_COLORS.length]
      return {
        index: idx + 1,
        from,
        to,
        fromPos: routeLatLngs[idx],
        toPos: routeLatLngs[idx + 1],
        isReturn,
        color,
        fromLabel: from.bin_id ? from.bin_id : 'Depot',
        toLabel: to.bin_id ? to.bin_id : 'Depot',
      }
    })
  }, [stops, routeLatLngs])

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

  useEffect(() => {
    if (typeof document === 'undefined') return
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'))
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return
    const map = L.map(containerRef.current, {
      center: zone.center,
      zoom: compact ? 12 : 13,
      zoomControl: !compact,
      scrollWheelZoom: !compact,
      attributionControl: true,
    })
    overlayGroupRef.current = L.layerGroup().addTo(map)
    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
      tileLayerRef.current = null
      overlayGroupRef.current = null
      truckMarkerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compact])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current)
    }
    const effectiveStyle: TileStyle = tileStyle === 'street' && isDark ? 'dark' : tileStyle
    const cfg = getTileConfig(effectiveStyle)
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 19,
      className: cfg.className,
    }).addTo(map)
  }, [tileStyle, isDark])

  useEffect(() => {
    setPlaying(false)
    setProgress(0)
  }, [route?.total_distance, stops.length, zone.label])

  // Render multi-colored legs, baseline, depot, and bin markers
  useEffect(() => {
    const map = mapRef.current
    const group = overlayGroupRef.current
    if (!map || !group) return

    group.clearLayers()
    truckMarkerRef.current = null

    const boundsPoints: [number, number][] = [[zone.depot.lat, zone.depot.lng]]

    // 1. Optional Baseline comparison route
    if (showComparison && comparisonRoute && comparisonRoute.stops.length > 1) {
      const compLatLngs = comparisonRoute.stops.map((s) => toZoneLatLng(zone, s.bin_id, s.x, s.y))
      L.polyline(compLatLngs, {
        color: isDark ? '#94a3b8' : '#64748b',
        weight: 2.2,
        opacity: 0.55,
        dashArray: '8 6',
      }).addTo(group)
    }

    // 2. Multi-colored Proposed Intelligent Route (distinct color per leg!)
    for (const leg of routeLegs) {
      // White/dark casing underneath for crisp contrast on satellite/street
      L.polyline([leg.fromPos, leg.toPos], {
        color: isDark ? '#0f172a' : '#ffffff',
        weight: 8,
        opacity: 0.85,
        lineJoin: 'round',
      }).addTo(group)

      const line = L.polyline([leg.fromPos, leg.toPos], {
        color: leg.color,
        weight: 4.5,
        opacity: 0.96,
        dashArray: leg.isReturn ? '10 6' : undefined,
        lineJoin: 'round',
      }).addTo(group)

      const legPopup = `
        <div style="font-family:Inter,system-ui,sans-serif;min-width:190px;">
          <div style="display:flex;align-items:center;gap:6px;">
            <span style="width:10px;height:10px;border-radius:9999px;background:${leg.color};display:inline-block;"></span>
            <strong style="font-size:12px;">${leg.isReturn ? 'Return to Depot' : `Route Leg #${leg.index}`}</strong>
          </div>
          <div style="font-size:12px;font-weight:700;margin-top:4px;color:#0f172a;">
            ${leg.fromLabel} → ${leg.toLabel}
          </div>
          <div style="font-size:11px;color:#475569;margin-top:6px;padding-top:6px;border-top:1px solid #e2e8f0;">
            <div>Leg Distance: <strong>${leg.to.leg_distance.toFixed(2)} km</strong></div>
            <div>Cumulative: <strong>${leg.to.cumulative_distance.toFixed(2)} km</strong></div>
            <div>Truck Load: <strong>${leg.to.cumulative_load.toFixed(1)} L</strong></div>
          </div>
        </div>
      `
      line.bindPopup(legPopup)

      if (!compact) {
        const midLat = (leg.fromPos[0] + leg.toPos[0]) / 2
        const midLng = (leg.fromPos[1] + leg.toPos[1]) / 2
        const badgeText = leg.isReturn
          ? `↩ ${leg.to.leg_distance.toFixed(1)}k`
          : `L${leg.index} · ${leg.to.leg_distance.toFixed(1)}k`
        const badge = L.marker([midLat, midLng], {
          icon: createLegBadgeIcon(badgeText, leg.color),
          zIndexOffset: 250,
        }).addTo(group)
        badge.bindPopup(legPopup)
      }
    }

    // 3. Depot Marker
    const depotMarker = L.marker([zone.depot.lat, zone.depot.lng], {
      icon: createDepotIcon(zone.depot.name, compact),
      zIndexOffset: 300,
    }).addTo(group)

    depotMarker.bindPopup(`
      <div style="font-family:Inter,system-ui,sans-serif;min-width:170px;">
        <div style="font-weight:700;font-size:13px;color:#059669;">${zone.depot.name}</div>
        <div style="font-size:11px;color:#64748b;margin-top:2px;">${zone.depot.area}</div>
        <div style="font-size:11px;margin-top:6px;padding-top:6px;border-top:1px solid #e2e8f0;">
          Dispatch Origin &amp; Return Hub
        </div>
      </div>
    `)

    // 4. Smart Waste Bin Markers
    for (const b of bins) {
      const pos = toZoneLatLng(zone, b.bin_id, b.x, b.y)
      boundsPoints.push(pos)
      const stopNum = stopNumberByBin[b.bin_id]
      const meta = zone.bins[b.bin_id]
      const color = conditionHex(b.condition)

      const marker = L.marker(pos, {
        icon: createBinIcon(b, meta, stopNum, compact),
        zIndexOffset: b.condition === 'CRITICAL' ? 450 : 150,
      }).addTo(group)

      marker.bindPopup(`
        <div style="font-family:Inter,system-ui,sans-serif;min-width:195px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span style="font-family:ui-monospace,monospace;font-weight:700;font-size:12px;">${b.bin_id}</span>
            <span style="font-size:10px;font-weight:700;padding:2px 6px;border-radius:9999px;background:${color}22;color:${color};">
              ${b.condition}
            </span>
          </div>
          <div style="font-weight:700;font-size:13px;margin-top:4px;">${meta?.landmark ?? b.location_name}</div>
          <div style="font-size:11px;color:#64748b;">${meta?.area ?? b.location_name}</div>
          <div style="margin-top:8px;">
            <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px;">
              <span>Fill Level</span>
              <strong>${b.fill_level.toFixed(0)}%</strong>
            </div>
            <div style="height:6px;width:100%;background:#e2e8f0;border-radius:9999px;overflow:hidden;">
              <div style="height:100%;width:${Math.min(100, b.fill_level)}%;background:${color};border-radius:9999px;"></div>
            </div>
          </div>
          ${
            stopNum !== undefined
              ? `<div style="margin-top:8px;font-size:11px;font-weight:600;color:#059669;">Assigned Stop #${stopNum}</div>`
              : `<div style="margin-top:8px;font-size:11px;color:#94a3b8;">Not scheduled in current cycle</div>`
          }
        </div>
      `)
    }

    // 5. Truck Marker
    if (routeLatLngs.length > 0) {
      truckMarkerRef.current = L.marker(routeLatLngs[0], {
        icon: createTruckIcon(),
        zIndexOffset: 1000,
      }).addTo(group)
    }

    if (boundsPoints.length > 1) {
      map.fitBounds(L.latLngBounds(boundsPoints), {
        padding: compact ? [36, 36] : [60, 60],
        maxZoom: compact ? 13 : 14,
      })
    }
  }, [bins, routeLegs, routeLatLngs, comparisonRoute, showComparison, stopNumberByBin, compact, isDark, zone])

  useEffect(() => {
    if (!playing || maxStep === 0) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      setProgress((prev) => {
        const next = prev + dt * 0.75 * speed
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
  }, [playing, maxStep, speed])

  useEffect(() => {
    const marker = truckMarkerRef.current
    if (!marker || routeLatLngs.length === 0) return
    const idx = Math.min(Math.floor(progress), Math.max(routeLatLngs.length - 2, 0))
    const frac = progress - idx
    const a = routeLatLngs[idx]
    const b = routeLatLngs[Math.min(idx + 1, routeLatLngs.length - 1)]
    marker.setLatLng([a[0] + (b[0] - a[0]) * frac, a[1] + (b[1] - a[1]) * frac])
  }, [progress, routeLatLngs])

  const activeLeg = useMemo(() => {
    if (routeLegs.length === 0) return null
    const idx = Math.min(Math.floor(progress), routeLegs.length - 1)
    return routeLegs[idx]
  }, [routeLegs, progress])

  const recenterColombo = () => {
    const map = mapRef.current
    if (!map) return
    const pts: [number, number][] = [
      [zone.depot.lat, zone.depot.lng],
      ...bins.map((b) => toZoneLatLng(zone, b.bin_id, b.x, b.y)),
    ]
    map.fitBounds(L.latLngBounds(pts), { padding: [60, 60], maxZoom: 14 })
  }

  return (
    <div className="space-y-3">
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (progress >= maxStep) setProgress(0)
                setPlaying((p) => !p)
              }}
              disabled={maxStep === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-40 shadow-sm transition-colors"
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              {playing ? 'Pause Truck' : 'Replay Truck on Colombo Map'}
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
            <button
              type="button"
              onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
              disabled={maxStep === 0}
              className="px-2 py-1.5 rounded-lg text-xs font-mono font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
              title="Toggle replay speed"
            >
              {speed}x
            </button>
            {activeLeg && (
              <span
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold border"
                style={{
                  backgroundColor: `${activeLeg.color}18`,
                  borderColor: `${activeLeg.color}50`,
                  color: activeLeg.color,
                }}
              >
                <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: activeLeg.color }} />
                {activeLeg.isReturn ? 'Return' : `Leg ${activeLeg.index}`}: {activeLeg.fromLabel} → {activeLeg.toLabel}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 text-[11px]">
              <Layers className="w-3.5 h-3.5 mx-1.5 text-slate-400" />
              {(['street', 'osm', 'satellite', 'dark'] as TileStyle[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setTileStyle(st)}
                  className={`px-2 py-1 rounded-md capitalize font-medium transition-colors ${
                    tileStyle === st
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {st === 'osm' ? 'OSM' : st}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={recenterColombo}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              title="Recenter Map"
            >
              <Crosshair className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div className="relative overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div ref={containerRef} className={`w-full ${compact ? 'h-60' : 'h-[470px]'} z-0`} />

        {/* Top-right Zone Live Badge */}
        <div className="pointer-events-none absolute top-3 right-3 z-[400] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-white/90 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 shadow-sm backdrop-blur-sm">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          {zone.label}
        </div>

        {/* Bottom-left Floating Legend */}
        {!compact && (
          <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap items-center gap-3 px-3 py-1.5 rounded-lg text-[10px] font-medium bg-white/90 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 shadow-sm backdrop-blur-sm">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Critical
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-500" /> High
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Moderate
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Normal
            </span>
            {showComparison && (
              <span className="inline-flex items-center gap-1">
                <span className="w-4 h-0.5 border-t-2 border-dashed border-slate-500 inline-block" /> Baseline
              </span>
            )}
          </div>
        )}
      </div>

      {/* Multi-Colored Route Legs Strip (click any leg on the map to inspect details!) */}
      {!compact && routeLegs.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 mr-1">
            Route Path Colors:
          </span>
          {routeLegs.map((leg) => (
            <span
              key={leg.index}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-mono font-bold border bg-white dark:bg-slate-900/80"
              style={{ borderColor: `${leg.color}60`, color: leg.color }}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: leg.color }}
              />
              {leg.isReturn ? 'Return' : `L${leg.index}`}: {leg.fromLabel} → {leg.toLabel} ({leg.to.leg_distance.toFixed(1)} km)
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
