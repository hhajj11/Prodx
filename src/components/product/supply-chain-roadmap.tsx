// FILE: src/components/product/supply-chain-roadmap.tsx
//
// FIX #4: Replaces the step timeline that lived under the map in
// supply-chain-map.tsx with a cleaner, more advanced 21st.dev-style
// roadmap. Built on the same shadcn Card primitive as the generic
// RoadmapCard from the snippet, but purpose-built for product
// traceability waypoints (factory → hubs → destination).
//
// Theme: matches the site's warm cream light theme. Uses amber (#C17B2F)
// as the primary accent, soft borders, and subtle shadow.
//
// Usage inside SupplyChainMap (or directly under the <SupplyChainMap />):
//
//   <SupplyChainRoadmap
//     waypoints={waypoints}
//     activeStep={activeStep}
//     onStepClick={setActiveStep}
//     productName={productName}
//   />

"use client"

import { motion } from "framer-motion"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Package,
  Factory,
  Truck,
  Warehouse,
  Navigation,
  MapPin,
  Check,
} from "lucide-react"

// ── Types ──────────────────────────────────────────────────────────────────

export interface SupplyChainWaypoint {
  step: number
  label: string               // "Factory" | "Origin" | "Distribution Hub" | "Your Location" | …
  city: string
  country: string
  country_code?: string
  lat?: number
  lng?: number
  color?: string              // accent color override (optional)
  confidence?: number         // 0–100, from supply_chain_nodes.confidence
  source?: string             // "verified" | "estimated" | "derived"
}

export interface SupplyChainRoadmapProps {
  waypoints: SupplyChainWaypoint[]
  activeStep?: number
  onStepClick?: (index: number) => void
  title?: string
  description?: string
  productName?: string
}

// ── Step type → icon ───────────────────────────────────────────────────────

function stepIcon(label: string, size = 14) {
  const l = label.toLowerCase()
  if (l.includes("factory") || l.includes("origin") || l.includes("brand"))
    return <Factory size={size} />
  if (l.includes("warehouse") || l.includes("stor"))
    return <Warehouse size={size} />
  if (l.includes("hub") || l.includes("distribution") || l.includes("transport"))
    return <Truck size={size} />
  if (l.includes("you") || l.includes("destination") || l.includes("retail"))
    return <Navigation size={size} />
  return <Package size={size} />
}

// ── Status derivation ──────────────────────────────────────────────────────

function stepStatus(
  index: number,
  activeStep: number,
): "done" | "in-progress" | "upcoming" {
  if (index < activeStep) return "done"
  if (index === activeStep) return "in-progress"
  return "upcoming"
}

// ── Theme tokens (inline so this works without tailwind config changes) ──

const THEME = {
  accent: "#C17B2F",         // warm amber — matches hero "em" color
  accentSoft: "rgba(193,123,47,.1)",
  accentBorder: "rgba(193,123,47,.22)",
  muted: "rgba(13,13,13,.08)",
  mutedSoft: "rgba(13,13,13,.04)",
  line: "rgba(13,13,13,.07)",
  bg: "#FDFBF8",             // cream card background
  text: "#0D0D0D",
  textMuted: "#9a8f82",
}

// ── Main component ─────────────────────────────────────────────────────────

export function SupplyChainRoadmap({
  waypoints,
  activeStep = 0,
  onStepClick,
  title = "Traceability Roadmap",
  description = "Every step this product took — from origin to your doorstep.",
  productName,
}: SupplyChainRoadmapProps) {
  if (!waypoints || waypoints.length === 0) {
    return (
      <Card
        className="w-full"
        style={{
          background: THEME.bg,
          border: `1px solid ${THEME.line}`,
          boxShadow: "0 1px 3px rgba(0,0,0,.03)",
        }}
      >
        <CardContent className="py-8 text-center">
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 14,
              background: THEME.mutedSoft,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 12px",
              color: THEME.textMuted,
            }}
          >
            <MapPin size={20} />
          </div>
          <div style={{ fontSize: 14, fontWeight: 700, color: THEME.text }}>
            No traceability data yet
          </div>
          <div style={{ fontSize: 12, color: THEME.textMuted, marginTop: 4 }}>
            Supply-chain steps will appear here once this product is mapped.
          </div>
        </CardContent>
      </Card>
    )
  }

  const clamped = Math.min(Math.max(0, activeStep), waypoints.length - 1)

  return (
    <Card
      className="w-full"
      style={{
        background: THEME.bg,
        border: `1px solid ${THEME.line}`,
        borderRadius: 18,
        boxShadow: "0 1px 3px rgba(0,0,0,.03)",
        overflow: "hidden",
        fontFamily: "'DM Sans', system-ui, sans-serif",
      }}
    >
      <CardHeader style={{ padding: "20px 24px 14px" }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "3px 10px",
            borderRadius: 100,
            background: THEME.accentSoft,
            border: `1px solid ${THEME.accentBorder}`,
            fontSize: 10,
            fontWeight: 800,
            letterSpacing: ".08em",
            textTransform: "uppercase",
            color: THEME.accent,
            alignSelf: "flex-start",
            marginBottom: 6,
          }}
        >
          <Navigation size={10} /> Supply Chain
        </div>
        <CardTitle
          style={{
            fontSize: 19,
            fontWeight: 900,
            letterSpacing: "-0.6px",
            color: THEME.text,
          }}
        >
          {title}
        </CardTitle>
        <CardDescription style={{ fontSize: 12.5, color: THEME.textMuted, marginTop: 2 }}>
          {productName ? `${productName} — ${description}` : description}
        </CardDescription>
      </CardHeader>

      <CardContent style={{ padding: "0 28px 28px" }}>
        <div style={{ position: "relative", paddingTop: 8 }}>
          {/* ── Timeline base line ── */}
          <div
            style={{
              position: "absolute",
              left: 8,
              right: 8,
              top: 30,
              height: 2,
              background: THEME.muted,
              borderRadius: 2,
            }}
          />

          {/* ── Timeline progress line (amber, fills to active step) ── */}
          {waypoints.length > 1 && (
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{
                scaleX: clamped / Math.max(waypoints.length - 1, 1),
              }}
              transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
              style={{
                position: "absolute",
                left: 8,
                right: 8,
                top: 30,
                height: 2,
                background: `linear-gradient(90deg, ${THEME.accent}, ${THEME.accent}cc)`,
                borderRadius: 2,
                transformOrigin: "left center",
              }}
            />
          )}

          {/* ── Steps ── */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${waypoints.length}, 1fr)`,
              gap: 0,
              position: "relative",
            }}
          >
            {waypoints.map((wp, index) => {
              const status = stepStatus(index, clamped)
              const isDone = status === "done"
              const isActive = status === "in-progress"
              const isUpcoming = status === "upcoming"
              const dotColor =
                wp.color ?? (isDone || isActive ? THEME.accent : "rgba(13,13,13,.14)")

              return (
                <motion.button
                  key={index}
                  type="button"
                  onClick={() => onStepClick?.(index)}
                  className="group"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: index * 0.08 }}
                  style={{
                    position: "relative",
                    paddingTop: 52,
                    paddingLeft: 8,
                    paddingRight: 8,
                    textAlign: "center",
                    background: "transparent",
                    border: "none",
                    cursor: onStepClick ? "pointer" : "default",
                    fontFamily: "inherit",
                  }}
                >
                  {/* ── Dot ── */}
                  <motion.div
                    whileHover={onStepClick ? { scale: 1.12 } : undefined}
                    style={{
                      position: "absolute",
                      left: "50%",
                      top: 22,
                      transform: "translateX(-50%)",
                      width: 18,
                      height: 18,
                      borderRadius: "50%",
                      background: isUpcoming ? "white" : dotColor,
                      border: `2px solid ${isUpcoming ? "rgba(13,13,13,.12)" : dotColor}`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "white",
                      boxShadow: isActive
                        ? `0 0 0 5px ${THEME.accent}22, 0 3px 10px ${THEME.accent}40`
                        : isDone
                        ? `0 1px 3px rgba(0,0,0,.1)`
                        : "none",
                      transition: "box-shadow .25s, background .25s",
                      zIndex: 2,
                    }}
                  >
                    {isDone && (
                      <Check size={10} strokeWidth={3.5} color="white" />
                    )}
                    {isActive && (
                      <div
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: "50%",
                          background: "white",
                        }}
                      />
                    )}
                  </motion.div>

                  {/* ── Step label badge ── */}
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      padding: "3px 9px",
                      borderRadius: 100,
                      background: isDone || isActive ? THEME.accent : "white",
                      border: `1px solid ${
                        isDone || isActive ? THEME.accent : "rgba(13,13,13,.12)"
                      }`,
                      color: isDone || isActive ? "white" : THEME.textMuted,
                      fontSize: 9.5,
                      fontWeight: 800,
                      letterSpacing: ".05em",
                      textTransform: "uppercase",
                      marginBottom: 8,
                      transition: "all .25s",
                    }}
                  >
                    {stepIcon(wp.label, 10)}
                    <span>Step {wp.step || index + 1}</span>
                  </div>

                  {/* ── Title (step label) ── */}
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 800,
                      color: THEME.text,
                      letterSpacing: "-0.2px",
                      lineHeight: 1.25,
                    }}
                  >
                    {wp.label}
                  </div>

                  {/* ── City ── */}
                  <div
                    style={{
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: isActive ? THEME.accent : THEME.textMuted,
                      marginTop: 2,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 3,
                    }}
                  >
                    <MapPin size={9} />
                    {wp.city}
                  </div>

                  {/* ── Country ── */}
                  <div
                    style={{
                      fontSize: 10.5,
                      color: "#B8B0A6",
                      marginTop: 1,
                      fontWeight: 500,
                    }}
                  >
                    {wp.country}
                  </div>

                  {/* ── Confidence / source footnote ── */}
                  {(wp.confidence != null || wp.source) && (
                    <div
                      style={{
                        marginTop: 6,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 3,
                        padding: "2px 7px",
                        borderRadius: 100,
                        background: "rgba(13,13,13,.03)",
                        border: "1px solid rgba(13,13,13,.06)",
                        fontSize: 9,
                        fontWeight: 700,
                        color: THEME.textMuted,
                        letterSpacing: ".02em",
                      }}
                    >
                      {wp.source && (
                        <>
                          <span
                            style={{
                              width: 4,
                              height: 4,
                              borderRadius: "50%",
                              background:
                                wp.source === "verified"
                                  ? "#1A6B3C"
                                  : wp.source === "estimated"
                                  ? "#C17B2F"
                                  : "#9a8f82",
                            }}
                          />
                          {wp.source}
                        </>
                      )}
                      {wp.confidence != null && wp.source && <span>·</span>}
                      {wp.confidence != null && <span>{wp.confidence}%</span>}
                    </div>
                  )}
                </motion.button>
              )
            })}
          </div>
        </div>

        {/* ── Legend ── */}
        <div
          style={{
            marginTop: 22,
            paddingTop: 14,
            borderTop: `1px solid ${THEME.line}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
            <LegendDot color={THEME.accent} label="Completed" />
            <LegendDot color={THEME.accent} ring label="In transit" />
            <LegendDot color="rgba(13,13,13,.14)" outline label="Upcoming" />
          </div>
          <div
            style={{
              fontSize: 10.5,
              color: THEME.textMuted,
              fontWeight: 600,
              letterSpacing: ".02em",
            }}
          >
            {waypoints.length} step{waypoints.length !== 1 ? "s" : ""} tracked
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ── Small legend dot helper ────────────────────────────────────────────────

function LegendDot({
  color,
  label,
  ring,
  outline,
}: {
  color: string
  label: string
  ring?: boolean
  outline?: boolean
}) {
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        fontSize: 10.5,
        fontWeight: 600,
        color: "#9a8f82",
      }}
    >
      <span
        style={{
          width: 10,
          height: 10,
          borderRadius: "50%",
          background: outline ? "white" : color,
          border: outline
            ? "2px solid rgba(13,13,13,.12)"
            : `2px solid ${color}`,
          boxShadow: ring ? `0 0 0 3px ${color}25` : undefined,
          display: "inline-block",
        }}
      />
      {label}
    </div>
  )
}