"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

interface DemandCluster {
  id: string;
  cx: number;
  cy: number;
  count: number;
  label: string;
  category: string;
  delay: number;
  size: "sm" | "md" | "lg";
}

const CLUSTERS: DemandCluster[] = [
  { id: "c1", cx: 310, cy: 248, count: 234, label: "Центр",          category: "Электроника",    delay: 0,    size: "lg" },
  { id: "c2", cx: 492, cy: 188, count: 187, label: "Бизнес-район",   category: "Бытовая техника",delay: 0.4,  size: "lg" },
  { id: "c3", cx: 136, cy: 318, count: 142, label: "Алтай",          category: "Одежда",         delay: 0.8,  size: "md" },
  { id: "c4", cx: 582, cy: 164, count: 98,  label: "Esentai Park",   category: "Спорт",          delay: 0.3,  size: "md" },
  { id: "c5", cx: 402, cy: 340, count: 76,  label: "Алматы-2",       category: "Авто",           delay: 1.1,  size: "sm" },
  { id: "c6", cx: 218, cy: 158, count: 63,  label: "Мкрн. Тастак",  category: "Детские товары", delay: 0.6,  size: "sm" },
  { id: "c7", cx: 680, cy: 220, count: 51,  label: "Наурызбай",      category: "Инструменты",    delay: 1.4,  size: "sm" },
];

const SIZE_R = { sm: 5, md: 7, lg: 9 };

type ClusterId = (typeof CLUSTERS)[number]["id"];

export function DemandMap() {
  const [hovered, setHovered] = useState<ClusterId | null>(null);
  const hoveredCluster = CLUSTERS.find((c) => c.id === hovered);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/8 bg-[#07080a]">
      <style>{`
        @keyframes ring-out {
          0%   { r: var(--r0); opacity: 0.55; }
          100% { r: var(--r1); opacity: 0;    }
        }
        @keyframes dot-breathe {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0.55; }
        }
        .demand-ring {
          animation: ring-out 2.4s ease-out infinite;
        }
        .demand-ring-2 {
          animation: ring-out 2.4s ease-out 0.8s infinite;
        }
        .demand-dot {
          animation: dot-breathe 2.4s ease-in-out infinite;
        }
      `}</style>

      {/* header */}
      <div className="flex items-center justify-between border-b border-white/8 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#FF6363]" />
          <span className="font-mono text-[11px] uppercase tracking-widest text-white/40">
            Карта спроса · Алматы
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] text-white/25">
            {CLUSTERS.reduce((s, c) => s + c.count, 0)} активных интентов
          </span>
          <span className="rounded-full border border-white/8 bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-white/30">
            live
          </span>
        </div>
      </div>

      {/* SVG map */}
      <div className="relative select-none">
        <svg
          viewBox="0 0 800 480"
          className="w-full"
          style={{ height: "clamp(260px, 38vw, 440px)" }}
        >
          {/* ── background ── */}
          <rect width="800" height="480" fill="#07080a" />

          {/* ── grid (city blocks) ── */}
          <g stroke="rgba(255,255,255,0.028)" strokeWidth="0.8">
            {/* horizontal streets */}
            {[155, 180, 200, 225, 248, 270, 295, 318, 342, 365, 388].map((y) => (
              <line key={y} x1="60" y1={y} x2="740" y2={y} />
            ))}
            {/* vertical streets */}
            {[90, 136, 182, 220, 260, 310, 360, 402, 445, 492, 538, 582, 630, 680, 726].map((x) => (
              <line key={x} x1={x} y1="100" x2={x} y2="420" />
            ))}
          </g>

          {/* ── major roads (brighter) ── */}
          <g stroke="rgba(255,255,255,0.07)" strokeWidth="1.5">
            {/* Al-Farabi Ave */}
            <line x1="60" y1="200" x2="740" y2="200" />
            {/* Raiymbek */}
            <line x1="60" y1="365" x2="740" y2="365" />
            {/* Seifullina */}
            <line x1="220" y1="100" x2="220" y2="420" />
            {/* Dostyk */}
            <line x1="492" y1="100" x2="492" y2="420" />
            {/* Furmanova */}
            <line x1="310" y1="100" x2="310" y2="420" />
          </g>

          {/* ── road labels ── */}
          <g fontFamily="ui-monospace,monospace" fontSize="9" fill="rgba(255,255,255,0.18)">
            <text x="68"  y="196">Al-Farabi</text>
            <text x="68"  y="361">Raiymbek</text>
            <text x="222" y="118">Seifullina</text>
            <text x="494" y="118">Dostyk</text>
          </g>

          {/* ── Kok-Tobe hill (east) ── */}
          <ellipse cx="720" cy="148" rx="42" ry="28"
            fill="rgba(255,255,255,0.015)"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="1"
          />
          <text x="698" y="152" fontFamily="ui-monospace,monospace" fontSize="8" fill="rgba(255,255,255,0.2)">
            Коктобе
          </text>

          {/* ── mountain silhouette (south) ── */}
          <path
            d="M0 435 L55 395 L110 418 L180 368 L255 405 L330 360 L400 385 L455 352 L520 370 L585 338 L648 362 L710 340 L770 358 L800 345 L800 480 L0 480 Z"
            fill="rgba(255,255,255,0.018)"
            stroke="rgba(255,255,255,0.04)"
            strokeWidth="0.8"
          />
          <text x="370" y="455" fontFamily="ui-monospace,monospace" fontSize="8.5"
            fill="rgba(255,255,255,0.15)" textAnchor="middle">
            Заилийский Алатау
          </text>

          {/* ── city boundary ring ── */}
          <ellipse cx="400" cy="278" rx="340" ry="175"
            fill="none"
            stroke="rgba(255,255,255,0.04)"
            strokeWidth="1"
            strokeDasharray="4 6"
          />

          {/* ── cluster zones (heat areas) ── */}
          {CLUSTERS.map((c) => (
            <ellipse
              key={`zone-${c.id}`}
              cx={c.cx}
              cy={c.cy}
              rx={c.size === "lg" ? 52 : c.size === "md" ? 36 : 24}
              ry={c.size === "lg" ? 38 : c.size === "md" ? 26 : 18}
              fill={hovered === c.id ? "rgba(255,99,99,0.07)" : "rgba(255,99,99,0.025)"}
              stroke="rgba(255,99,99,0.12)"
              strokeWidth="1"
              strokeDasharray="3 5"
              style={{ transition: "fill 0.2s" }}
            />
          ))}

          {/* ── demand dots with pulse rings ── */}
          {CLUSTERS.map((c) => {
            const r = SIZE_R[c.size];
            const isHov = hovered === c.id;
            return (
              <g
                key={c.id}
                style={{ cursor: "pointer" }}
                onMouseEnter={() => setHovered(c.id)}
                onMouseLeave={() => setHovered(null)}
              >
                {/* outer pulse rings */}
                <circle
                  className="demand-ring"
                  cx={c.cx} cy={c.cy}
                  fill="none"
                  stroke="#FF6363"
                  strokeWidth="1"
                  style={{
                    "--r0": `${r + 6}px`,
                    "--r1": `${r + 24}px`,
                    animationDelay: `${c.delay}s`,
                  } as React.CSSProperties}
                  r={r + 6}
                />
                <circle
                  className="demand-ring-2"
                  cx={c.cx} cy={c.cy}
                  fill="none"
                  stroke="#FF6363"
                  strokeWidth="0.8"
                  style={{
                    "--r0": `${r + 10}px`,
                    "--r1": `${r + 32}px`,
                    animationDelay: `${c.delay + 0.4}s`,
                  } as React.CSSProperties}
                  r={r + 10}
                />

                {/* core dot */}
                <circle
                  className="demand-dot"
                  cx={c.cx} cy={c.cy} r={r}
                  fill={isHov ? "#FF6363" : "#FF6363"}
                  fillOpacity={isHov ? 1 : 0.85}
                  style={{
                    animationDelay: `${c.delay}s`,
                    filter: isHov
                      ? "drop-shadow(0 0 8px rgba(255,99,99,0.9))"
                      : "drop-shadow(0 0 4px rgba(255,99,99,0.55))",
                    transition: "filter 0.2s",
                  }}
                />

                {/* count badge */}
                {c.size !== "sm" && (
                  <text
                    x={c.cx}
                    y={c.cy - r - 6}
                    textAnchor="middle"
                    fontFamily="ui-monospace,monospace"
                    fontSize={c.size === "lg" ? "10" : "9"}
                    fill="rgba(255,255,255,0.6)"
                  >
                    {c.count}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {/* tooltip */}
        {hoveredCluster && (
          <div
            className="pointer-events-none absolute top-3 right-3 min-w-[180px] rounded-xl border border-white/10 bg-[#0d0f14]/95 p-3.5 backdrop-blur-md"
            style={{ animation: "fadeIn 0.15s ease" }}
          >
            <p className="text-[13px] font-semibold text-white">{hoveredCluster.label}</p>
            <p className="mt-0.5 text-[11px] text-white/40">{hoveredCluster.category}</p>
            <div className="mt-3 space-y-1.5">
              <div className="flex justify-between text-[11px]">
                <span className="text-white/35">Активных интентов</span>
                <span className="font-mono text-[#FF6363]">{hoveredCluster.count}</span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-white/35">Статус</span>
                <span className="font-mono text-emerald-400">Формируется</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* legend */}
      <div className="flex flex-wrap items-center gap-5 border-t border-white/8 px-5 py-3">
        {CLUSTERS.map((c) => (
          <button
            key={c.id}
            onMouseEnter={() => setHovered(c.id)}
            onMouseLeave={() => setHovered(null)}
            className={cn(
              "flex items-center gap-1.5 transition-opacity",
              hovered && hovered !== c.id ? "opacity-30" : "opacity-100"
            )}
          >
            <span className="h-2 w-2 rounded-full bg-[#FF6363]"
              style={{ opacity: c.size === "lg" ? 1 : c.size === "md" ? 0.75 : 0.5 }}
            />
            <span className="text-[11px] text-white/40">{c.label}</span>
            <span className="font-mono text-[10px] text-[#FF6363]/70">{c.count}</span>
          </button>
        ))}
      </div>

      <style>{`@keyframes fadeIn { from { opacity:0; transform:translateY(-4px); } to { opacity:1; transform:none; } }`}</style>
    </div>
  );
}
