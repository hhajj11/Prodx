'use client'
// FILE: src/components/product/supply-chain-map.tsx
// Leaflet map showing animated product route: factory → hubs → user location

import 'leaflet/dist/leaflet.css'
import { useEffect, useRef, useState } from 'react'
import { MapPin, Truck, Package, Navigation } from 'lucide-react'

interface Waypoint {
  step: number
  label: string
  city: string
  country: string
  country_code: string
  lat: number
  lng: number
  color: string
}

interface SupplyChainMapProps {
  waypoints: Waypoint[]
  productName: string
  userCountry: string | null
}

// Icons per step label
const STEP_ICONS: Record<string, React.ReactNode> = {
  'Factory': <Package size={13} />,
  'Origin': <Package size={13} />,
  'Brand Origin': <Package size={13} />,
  'Distribution Hub': <Truck size={13} />,
  'Your Location': <Navigation size={13} />,
}

export function SupplyChainMap({
  waypoints,
  productName,
  userCountry,
}: SupplyChainMapProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const leafletRef = useRef<any>(null)
  const mapInstanceRef = useRef<any>(null)
  const [activeStep, setActiveStep] = useState(0)
  const [mapReady, setMapReady] = useState(false)

  // Animate active step every 2.2s
  useEffect(() => {
    if (waypoints.length === 0) return

    const t = setInterval(() => {
      setActiveStep((s) => (s + 1) % waypoints.length)
    }, 2200)

    return () => clearInterval(t)
  }, [waypoints.length])

  // Load Leaflet dynamically (avoids SSR issues)
  useEffect(() => {
    if (typeof window === 'undefined' || !mapRef.current) return
    if (mapInstanceRef.current) return // already initialised

    const init = async () => {
      const leaflet = await import('leaflet')
      const L = leaflet.default || leaflet

      // Fix marker icon paths (common Next.js issue)
      delete (L.Icon.Default.prototype as any)._getIconUrl
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: '/leaflet/marker-icon-2x.png',
        iconUrl: '/leaflet/marker-icon.png',
        shadowUrl: '/leaflet/marker-shadow.png',
      })

      if (!mapRef.current || mapInstanceRef.current) return

      // Compute bounds
      const lats = waypoints.map((w) => w.lat)
      const lngs = waypoints.map((w) => w.lng)
      const centerLat = (Math.min(...lats) + Math.max(...lats)) / 2
      const centerLng = (Math.min(...lngs) + Math.max(...lngs)) / 2

      // Create map
      const map = L.map(mapRef.current, {
        center: [centerLat, centerLng],
        zoom: 2,
        zoomControl: true,
        scrollWheelZoom: false,
        attributionControl: false,
      })

      mapInstanceRef.current = map
      leafletRef.current = L

      // Warm cream tile layer (CartoDB Positron)
      L.tileLayer(
        'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
        { subdomains: 'abcd', maxZoom: 19 }
      ).addTo(map)

      // Draw route polyline
      if (waypoints.length >= 2) {
        const latLngs = waypoints.map((w) => [w.lat, w.lng] as L.LatLngTuple)

        // Dashed grey base line
        L.polyline(latLngs, {
          color: 'rgba(0,0,0,0.12)',
          weight: 2,
          dashArray: '6, 5',
        }).addTo(map)

        // Amber accent line
        L.polyline(latLngs, {
          color: '#C17B2F',
          weight: 3,
          opacity: 0.7,
          dashArray: '10, 8',
          className: 'route-line',
        }).addTo(map)
      }

      // Custom circle markers for each waypoint
      waypoints.forEach((wp, i) => {
        const isLast = i === waypoints.length - 1

        // Pulsing circle for destination
        if (isLast) {
          L.circleMarker([wp.lat, wp.lng], {
            radius: 14,
            fillColor: '#7C3AED',
            color: 'white',
            weight: 3,
            fillOpacity: 0.18,
            opacity: 0.4,
          }).addTo(map)
        }

        // Main dot
        L.circleMarker([wp.lat, wp.lng], {
          radius: isLast ? 9 : 7,
          fillColor: wp.color,
          color: 'white',
          weight: 2.5,
          fillOpacity: 1,
          opacity: 1,
        })
          .addTo(map)
          .bindPopup(
            `<div style="font-family:DM Sans,system-ui,sans-serif;min-width:130px">
              <div style="font-size:10px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:${wp.color};margin-bottom:4px">${wp.label}</div>
              <div style="font-size:14px;font-weight:700;color:#0D0D0D;margin-bottom:2px">${wp.city}</div>
              <div style="font-size:12px;color:#888">${wp.country}</div>
            </div>`,
            { className: 'prodx-popup' }
          )
      })

      // Fit map to waypoints with padding
      if (waypoints.length >= 2) {
        const bounds = L.latLngBounds(waypoints.map((w) => [w.lat, w.lng]))
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 6 })
      }

      setMapReady(true)
    }

    init()

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (waypoints.length === 0) return null

  return (
    <div
      style={{
        background: 'white',
        borderRadius: 24,
        border: '1px solid rgba(0,0,0,.07)',
        overflow: 'hidden',
        marginBottom: 24,
        boxShadow: '0 2px 16px rgba(0,0,0,.05)',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '20px 24px 16px',
          borderBottom: '1px solid rgba(0,0,0,.06)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '3px 10px',
              borderRadius: 100,
              background: 'rgba(193,123,47,.08)',
              border: '1px solid rgba(193,123,47,.15)',
              fontSize: 10,
              fontWeight: 800,
              color: '#C17B2F',
              letterSpacing: '.08em',
              textTransform: 'uppercase',
              marginBottom: 6,
            }}
          >
            <MapPin size={10} /> Supply Chain Route
          </div>
          <div
            style={{
              fontSize: 16,
              fontWeight: 800,
              color: '#0D0D0D',
              letterSpacing: '-0.3px',
            }}
          >
            {productName}
          </div>
          {userCountry && (
            <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>
              Tracked to your region · {userCountry}
            </div>
          )}
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 12px',
            borderRadius: 100,
            background: 'rgba(26,107,60,.06)',
            border: '1px solid rgba(26,107,60,.12)',
            fontSize: 11,
            fontWeight: 700,
            color: '#1A6B3C',
          }}
        >
          <div
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: '#1A6B3C',
              boxShadow: '0 0 0 3px rgba(26,107,60,.2)',
              animation: 'mapLivePulse 2s ease-in-out infinite',
            }}
          />
          Live Tracking
        </div>
      </div>

      {/* Map container */}
      <div style={{ position: 'relative', height: 320 }}>
        <style>{`
          .leaflet-container { font-family: 'DM Sans', system-ui, sans-serif; background: #F8F5F0; }
          .prodx-popup .leaflet-popup-content-wrapper {
            border-radius: 14px; box-shadow: 0 8px 28px rgba(0,0,0,.12);
            border: 1px solid rgba(0,0,0,.07); padding: 0;
          }
          .prodx-popup .leaflet-popup-content { margin: 12px 16px; }
          .prodx-popup .leaflet-popup-tip { background: white; }
          .route-line { stroke-dashoffset: 1000; animation: dashDraw 3s linear infinite; }
          @keyframes dashDraw { to { stroke-dashoffset: 0; } }
          @keyframes mapLivePulse { 0%,100%{opacity:1}50%{opacity:.4} }
          .leaflet-control-zoom { border-radius: 10px !important; border: 1px solid rgba(0,0,0,.1) !important; }
          .leaflet-control-zoom a { border-radius: 8px !important; color: #555 !important; }
        `}</style>

        {!mapReady && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: '#F8F5F0',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
              zIndex: 2,
            }}
          >
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                border: '3px solid rgba(193,123,47,.15)',
                borderTopColor: '#C17B2F',
                animation: 'mapSpin .8s linear infinite',
              }}
            />
            <style>{`@keyframes mapSpin{to{transform:rotate(360deg)}}`}</style>
            <span style={{ fontSize: 13, color: '#aaa', fontWeight: 600 }}>
              Loading map…
            </span>
          </div>
        )}

        <div ref={mapRef} style={{ height: '100%', width: '100%' }} />
      </div>

      {/* Step timeline below map */}
      <div
        style={{
          padding: '16px 24px 20px',
          borderTop: '1px solid rgba(0,0,0,.06)',
          background: '#FDFBF8',
        }}
      >
        {/* Progress track */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 0,
            marginBottom: 14,
            position: 'relative',
          }}
        >
          {waypoints.map((wp, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'center',
                flex: i < waypoints.length - 1 ? 1 : 0,
              }}
            >
              {/* Node */}
              <button
                onClick={() => setActiveStep(i)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  border: 'none',
                  background: i <= activeStep ? wp.color : 'rgba(0,0,0,.08)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  flexShrink: 0,
                  transition: 'all .35s cubic-bezier(.34,1.56,.64,1)',
                  color: i <= activeStep ? 'white' : '#aaa',
                  boxShadow:
                    i === activeStep
                      ? `0 0 0 4px ${wp.color}25, 0 4px 12px ${wp.color}40`
                      : 'none',
                  transform: i === activeStep ? 'scale(1.15)' : 'scale(1)',
                }}
              >
                {i < activeStep ? (
                  <svg width="12" height="12" viewBox="0 0 12 12">
                    <path
                      d="M2 6l3 3 5-5"
                      stroke="white"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="none"
                    />
                  </svg>
                ) : (
                  STEP_ICONS[wp.label] ?? <MapPin size={13} />
                )}
              </button>

              {/* Connector */}
              {i < waypoints.length - 1 && (
                <div
                  style={{
                    flex: 1,
                    height: 3,
                    borderRadius: 2,
                    position: 'relative',
                    overflow: 'hidden',
                    background: 'rgba(0,0,0,.07)',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      borderRadius: 2,
                      background: waypoints[i].color,
                      transform: i < activeStep ? 'scaleX(1)' : 'scaleX(0)',
                      transformOrigin: 'left',
                      transition: 'transform .5s cubic-bezier(.4,0,.2,1)',
                    }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Active waypoint detail */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div>
            <div
              style={{
                fontSize: 10,
                fontWeight: 800,
                color: waypoints[activeStep]?.color,
                letterSpacing: '.08em',
                textTransform: 'uppercase',
                marginBottom: 3,
              }}
            >
              {`Step ${activeStep + 1} of ${waypoints.length}`} ·{' '}
              {waypoints[activeStep]?.label}
            </div>
            <div
              style={{
                fontSize: 17,
                fontWeight: 900,
                color: '#0D0D0D',
                letterSpacing: '-0.5px',
                marginBottom: 2,
              }}
            >
              {waypoints[activeStep]?.city}
            </div>
            <div style={{ fontSize: 13, color: '#888' }}>
              {waypoints[activeStep]?.country}
            </div>
          </div>

          {/* All-steps mini list */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 5,
              alignItems: 'flex-end',
            }}
          >
            {waypoints.map((wp, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  fontSize: 11,
                  fontWeight: i === activeStep ? 700 : 500,
                  color: i === activeStep ? wp.color : '#bbb',
                  transition: 'color .2s',
                }}
              >
                <div
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: i <= activeStep ? wp.color : 'rgba(0,0,0,.1)',
                    flexShrink: 0,
                    transition: 'background .3s',
                  }}
                />
                {wp.city}
              </div>
            ))}
          </div>
        </div>

        {/* Auto-progress bar */}
        <div
          style={{
            height: 2,
            background: 'rgba(0,0,0,.06)',
            borderRadius: 1,
            marginTop: 14,
            overflow: 'hidden',
          }}
        >
          <div
            key={activeStep}
            style={{
              height: '100%',
              borderRadius: 1,
              background: waypoints[activeStep]?.color,
              animation: 'scProgress 2.2s linear forwards',
            }}
          />
        </div>
        <style>{`@keyframes scProgress{from{width:0%}to{width:100%}}`}</style>
      </div>
    </div>
  )
}