import { useEffect, useRef } from 'react'
import maplibregl, { type GeoJSONSource, type Map as MLMap, type Marker } from 'maplibre-gl'
import Supercluster from 'supercluster'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { LngLat } from '../lib/geo'
import type { PlaceKind } from '../data/places'
import { Icon, iconSvg, type IconName } from './Icon'

export type MapPoint = { id: string; lat: number; lon: number; kind: PlaceKind; label: string }

const STYLE = 'https://tiles.openfreemap.org/styles/positron'
const KIND_ICON: Record<PlaceKind, IconName> = { tailor: 'scissors', repair: 'heartHand', workshop: 'needle', class: 'sparkle' }
const iconMarkup = Object.fromEntries((Object.keys(KIND_ICON) as PlaceKind[]).map((k) => [k, iconSvg(KIND_ICON[k])])) as Record<PlaceKind, string>

type Props = {
  points: MapPoint[]
  origin: LngLat
  selectedId: string | null
  route: Array<[number, number]> | null
  onSelect: (id: string) => void
  onLocate?: () => void
  locateLabel?: string
  fitOrigin?: boolean
  zoomLabels?: [string, string]
}

export function MapView({ points, origin, selectedId, route, onSelect, onLocate, locateLabel, fitOrigin, zoomLabels = ['Zoom in', 'Zoom out'] }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MLMap | null>(null)
  const markers = useRef(new Map<string, Marker>())
  const originMarker = useRef<Marker | null>(null)
  const index = useRef<Supercluster | null>(null)
  const selectedRef = useRef(selectedId)
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect
  selectedRef.current = selectedId

  const renderMarkers = () => {
    const map = mapRef.current
    if (!map || !index.current) return
    const bounds = map.getBounds()
    const clusters = index.current.getClusters(
      [bounds.getWest() - 0.02, bounds.getSouth() - 0.02, bounds.getEast() + 0.02, bounds.getNorth() + 0.02],
      Math.round(map.getZoom()),
    )
    const seen = new Set<string>()
    for (const feature of clusters) {
      const [lon, lat] = feature.geometry.coordinates as [number, number]
      const props = feature.properties as { cluster?: boolean; cluster_id?: number; point_count?: number; id?: string; kind?: PlaceKind; label?: string }
      const key = props.cluster ? `c-${props.cluster_id}` : `p-${props.id}`
      seen.add(key)
      let marker = markers.current.get(key)
      if (!marker) {
        const el = document.createElement('button')
        el.type = 'button'
        if (props.cluster) {
          el.className = 'map-cluster'
          el.textContent = String(props.point_count)
          el.setAttribute('aria-label', `${props.point_count}`)
          el.addEventListener('click', (e) => {
            e.stopPropagation()
            const zoom = index.current!.getClusterExpansionZoom(props.cluster_id!)
            map.easeTo({ center: [lon, lat], zoom: Math.min(zoom, 17), duration: 600 })
          })
        } else {
          el.className = `map-pin map-pin--${props.kind}`
          el.innerHTML = `<span class="map-pin__dot">${iconMarkup[props.kind!]}</span><span class="map-pin__label"></span>`
          el.querySelector('.map-pin__label')!.textContent = props.label ?? ''
          el.setAttribute('aria-label', props.label ?? '')
          el.addEventListener('click', (e) => {
            e.stopPropagation()
            onSelectRef.current(props.id!)
          })
        }
        marker = new maplibregl.Marker({ element: el, anchor: props.cluster ? 'center' : 'bottom' }).setLngLat([lon, lat]).addTo(map)
        markers.current.set(key, marker)
      }
      if (!props.cluster) marker.getElement().classList.toggle('is-selected', props.id === selectedRef.current)
    }
    for (const [key, marker] of markers.current) {
      if (!seen.has(key)) {
        marker.remove()
        markers.current.delete(key)
      }
    }
  }

  useEffect(() => {
    if (!container.current) return
    const map = new maplibregl.Map({
      container: container.current,
      style: STYLE,
      center: [origin.lon, origin.lat],
      zoom: 13,
      attributionControl: { compact: true },
      dragRotate: false,
      pitchWithRotate: false,
    })
    map.touchZoomRotate.disableRotation()
    mapRef.current = map
    map.on('load', () => {
      map.addSource('route', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      map.addLayer({ id: 'route-casing', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': 8 } })
      map.addLayer({ id: 'route-line', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#000000', 'line-width': 4, 'line-dasharray': [0.1, 1.8] } })
      renderMarkers()
    })
    map.on('moveend', renderMarkers)
    return () => {
      map.remove()
      mapRef.current = null
      markers.current.clear()
      originMarker.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const cluster = new Supercluster({ radius: 48, maxZoom: 15 })
    cluster.load(
      points.map((p) => ({
        type: 'Feature' as const,
        geometry: { type: 'Point' as const, coordinates: [p.lon, p.lat] },
        properties: { id: p.id, kind: p.kind, label: p.label },
      })),
    )
    index.current = cluster
    for (const marker of markers.current.values()) marker.remove()
    markers.current.clear()
    renderMarkers()
    const map = mapRef.current
    if (map && points.length) {
      const near = [...points]
        .sort((a, b) => Math.hypot(a.lat - origin.lat, a.lon - origin.lon) - Math.hypot(b.lat - origin.lat, b.lon - origin.lon))
        .slice(0, 6)
      const bounds = new maplibregl.LngLatBounds([origin.lon, origin.lat], [origin.lon, origin.lat])
      for (const p of near) bounds.extend([p.lon, p.lat])
      map.fitBounds(bounds, { padding: 80, maxZoom: 14.5, duration: 0 })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (!originMarker.current) {
      const el = document.createElement('div')
      el.className = 'map-me'
      el.innerHTML = '<span class="map-me__pulse"></span><span class="map-me__dot"></span>'
      originMarker.current = new maplibregl.Marker({ element: el }).setLngLat([origin.lon, origin.lat]).addTo(map)
    } else {
      originMarker.current.setLngLat([origin.lon, origin.lat])
    }
  }, [origin])

  useEffect(() => {
    for (const [key, marker] of markers.current) {
      if (key.startsWith('p-')) marker.getElement().classList.toggle('is-selected', key === `p-${selectedId}`)
    }
    const map = mapRef.current
    const point = points.find((p) => p.id === selectedId)
    if (map && point && !route) {
      if (fitOrigin) {
        const bounds = new maplibregl.LngLatBounds([origin.lon, origin.lat], [origin.lon, origin.lat]).extend([point.lon, point.lat])
        map.fitBounds(bounds, { padding: { top: 110, bottom: 120, left: 72, right: 72 }, maxZoom: 15, duration: 900 })
      } else {
        map.easeTo({ center: [point.lon, point.lat], zoom: Math.max(map.getZoom(), 14), duration: 700 })
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const apply = () => {
      const source = map.getSource('route') as GeoJSONSource | undefined
      if (!source) return
      source.setData({
        type: 'FeatureCollection',
        features: route ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: route } }] : [],
      })
      if (route && route.length > 1) {
        const bounds = new maplibregl.LngLatBounds(route[0], route[0])
        for (const c of route) bounds.extend(c)
        map.fitBounds(bounds, { padding: { top: 110, bottom: 120, left: 72, right: 72 }, maxZoom: 16, duration: 900 })
      }
    }
    if (map.getSource('route')) apply()
    else map.once('load', apply)
  }, [route])

  return (
    <div className="map">
      <div ref={container} className="map__canvas" />
      <div className="map__controls">
        {onLocate && (
          <button className="map__btn" aria-label={locateLabel} title={locateLabel} onClick={onLocate}>
            <Icon name="locate" size={20} />
          </button>
        )}
        <div className="map__zoom">
          <button className="map__btn" aria-label={zoomLabels[0]} onClick={() => mapRef.current?.zoomIn()}>
            +
          </button>
          <button className="map__btn" aria-label={zoomLabels[1]} onClick={() => mapRef.current?.zoomOut()}>
            −
          </button>
        </div>
      </div>
    </div>
  )
}
