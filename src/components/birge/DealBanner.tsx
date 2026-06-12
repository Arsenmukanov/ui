"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface DealBannerProps {
  poolId: number;
  productName: string;
  groupPrice: number;
  discount: number;
  onClose: () => void;
}

// Pre-defined particle burst (no Math.random() to avoid hydration issues)
const PARTICLES = [
  { angle: 0,   dist: 110, color: "#FF6363", size: 6,  delay: 0.05 },
  { angle: 22,  dist: 95,  color: "#FFD700", size: 4,  delay: 0.08 },
  { angle: 45,  dist: 120, color: "#FF6363", size: 5,  delay: 0.02 },
  { angle: 67,  dist: 100, color: "#56C2FF", size: 4,  delay: 0.12 },
  { angle: 90,  dist: 115, color: "#FF6363", size: 7,  delay: 0.0  },
  { angle: 112, dist: 90,  color: "#FFD700", size: 5,  delay: 0.06 },
  { angle: 135, dist: 108, color: "#FF6363", size: 4,  delay: 0.1  },
  { angle: 157, dist: 102, color: "#56C2FF", size: 6,  delay: 0.03 },
  { angle: 180, dist: 118, color: "#FF6363", size: 5,  delay: 0.07 },
  { angle: 202, dist: 94,  color: "#FFD700", size: 4,  delay: 0.11 },
  { angle: 225, dist: 112, color: "#FF6363", size: 7,  delay: 0.04 },
  { angle: 247, dist: 98,  color: "#56C2FF", size: 5,  delay: 0.09 },
  { angle: 270, dist: 120, color: "#FF6363", size: 4,  delay: 0.01 },
  { angle: 292, dist: 105, color: "#FFD700", size: 6,  delay: 0.13 },
  { angle: 315, dist: 96,  color: "#FF6363", size: 5,  delay: 0.06 },
  { angle: 337, dist: 114, color: "#56C2FF", size: 4,  delay: 0.08 },
] as const;

function formatPrice(n: number) {
  return n.toLocaleString("ru-KZ").replace(",", " ") + " ₸";
}

export function DealBanner({ poolId, productName, groupPrice, discount, onClose }: DealBannerProps) {
  const [show, setShow] = useState(false);
  const [burstDone, setBurstDone] = useState(false);

  useEffect(() => {
    requestAnimationFrame(() => setShow(true));
    const t = setTimeout(() => setBurstDone(true), 900);
    return () => clearTimeout(t);
  }, []);

  const handleClose = () => {
    setShow(false);
    setTimeout(onClose, 350);
  };

  return (
    <div
      className={cn(
        "fixed inset-0 z-[100] flex items-center justify-center px-4 transition-all duration-300",
        show ? "opacity-100" : "opacity-0"
      )}
    >
      {/* backdrop */}
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={handleClose}
      />

      {/* card */}
      <div
        className={cn(
          "relative w-full max-w-[420px] overflow-visible rounded-2xl border border-[#FF6363]/30 bg-[#0d0f14] p-0 shadow-[0_0_80px_rgba(255,99,99,0.25)] transition-all duration-500",
          show ? "translate-y-0 scale-100 opacity-100" : "translate-y-8 scale-95 opacity-0"
        )}
      >
        {/* animated glow border */}
        <div className="deal-glow-border absolute inset-0 rounded-2xl" />

        {/* particle burst */}
        {!burstDone && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible">
            {PARTICLES.map((p, i) => {
              const rad = (p.angle * Math.PI) / 180;
              const tx = Math.cos(rad) * p.dist;
              const ty = Math.sin(rad) * p.dist;
              return (
                <div
                  key={i}
                  className="absolute rounded-full"
                  style={{
                    width: p.size,
                    height: p.size,
                    background: p.color,
                    animation: `particle-fly 0.7s ease-out ${p.delay}s both`,
                    "--tx": `${tx}px`,
                    "--ty": `${ty}px`,
                  } as React.CSSProperties}
                />
              );
            })}
          </div>
        )}

        {/* header bar */}
        <div className="flex items-center justify-between rounded-t-2xl bg-[#FF6363]/10 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#FF6363]">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M2 7l3.5 3.5 6.5-7" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <span className="text-[12px] font-semibold text-white/80">IntentGrid · Групповая сделка</span>
          </div>
          <button
            onClick={handleClose}
            className="flex h-6 w-6 items-center justify-center rounded-full bg-white/5 text-white/30 transition-colors hover:bg-white/10 hover:text-white/60"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* main content */}
        <div className="px-6 py-6">
          {/* pool badge */}
          <div className="mb-4 flex items-center gap-2">
            <span className="rounded-full border border-[#FF6363]/30 bg-[#FF6363]/10 px-2.5 py-0.5 font-mono text-[11px] text-[#FF6363]">
              Пул #{poolId}
            </span>
            <span className="font-mono text-[11px] text-white/25">достиг 25 участников</span>
          </div>

          {/* product name */}
          <p className="text-[15px] font-semibold leading-snug text-white">{productName}</p>

          {/* price reveal */}
          <div className="mt-5 flex items-end gap-3">
            <span className="text-[36px] font-bold leading-none tracking-tight text-white">
              {formatPrice(groupPrice)}
            </span>
            <span className="mb-1 rounded-md bg-[#FF6363]/20 px-2 py-0.5 font-mono text-[14px] font-bold text-[#FF6363]">
              −{discount}%
            </span>
          </div>
          <p className="mt-1.5 text-[12px] text-white/30">
            Групповая цена · сформирована автоматически
          </p>

          {/* divider */}
          <div className="my-5 h-px bg-white/[0.06]" />

          {/* narrative */}
          <div className="rounded-xl border border-white/6 bg-white/[0.025] px-4 py-3.5">
            <p className="text-[13px] leading-relaxed text-white/60">
              Твоё желание прямо сейчас создало оптовую сделку для{" "}
              <span className="text-white/90 font-medium">всего города</span>.
              IntentGrid уведомил всех 25 участников о финальной цене.
            </p>
          </div>

          {/* CTA */}
          <div className="mt-5 flex gap-3">
            <button
              onClick={handleClose}
              className="h-11 flex-1 rounded-xl bg-[#FF6363] text-[13px] font-semibold text-white transition-all hover:bg-[#ff4d4d] hover:shadow-[0_0_28px_rgba(255,99,99,0.5)] active:scale-[0.98]"
            >
              Отлично, жду поставку →
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes particle-fly {
          0%   { transform: translate(0, 0) scale(1); opacity: 1; }
          100% { transform: translate(var(--tx), var(--ty)) scale(0); opacity: 0; }
        }
        .deal-glow-border {
          background: transparent;
          box-shadow: inset 0 0 0 1px rgba(255,99,99,0.2);
          animation: deal-glow 1.8s ease-in-out infinite alternate;
          pointer-events: none;
        }
        @keyframes deal-glow {
          from { box-shadow: inset 0 0 0 1px rgba(255,99,99,0.15), 0 0 40px rgba(255,99,99,0.18); }
          to   { box-shadow: inset 0 0 0 1px rgba(255,99,99,0.4),  0 0 70px rgba(255,99,99,0.35); }
        }
      `}</style>
    </div>
  );
}
