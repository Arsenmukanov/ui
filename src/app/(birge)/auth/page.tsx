"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

type Stage = "loading" | "ready";

function EsimCard({ stage }: { stage: Stage }) {
  return (
    <div className="relative w-[340px] overflow-hidden rounded-2xl border border-white/10 bg-[#0d0f14] p-8 shadow-[0_0_80px_-20px_rgba(255,99,99,0.25)]">
      {/* chip grid texture */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg,transparent,transparent 14px,rgba(255,255,255,1) 14px,rgba(255,255,255,1) 15px)," +
            "repeating-linear-gradient(90deg,transparent,transparent 14px,rgba(255,255,255,1) 14px,rgba(255,255,255,1) 15px)",
        }}
      />

      {/* SIM chip */}
      <div className="mb-6 flex items-center gap-3">
        <div className="h-8 w-10 rounded-[4px] border border-white/20 bg-gradient-to-br from-white/10 to-white/5" />
        <div className="h-1.5 w-1.5 rounded-full bg-[#FF6363]" />
        <span className="font-mono text-[11px] uppercase tracking-widest text-white/30">
          eSIM · IntentGrid ID
        </span>
      </div>

      {/* status block */}
      <div className="min-h-[72px]">
        {stage === "loading" ? (
          <div className="flex items-start gap-3">
            <Spinner />
            <div>
              <p className="text-[15px] font-medium leading-snug text-white">
                Загружаем identity-профиль…
              </p>
              <p className="mt-1 font-mono text-[11px] text-white/30">
                Привязка к устройству
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FF6363] text-[11px] font-bold text-white">
              ✓
            </span>
            <div>
              <p className="text-[15px] font-medium leading-snug text-white">
                Профиль доставлен как eSIM
              </p>
              <p className="mt-1 font-mono text-[11px] text-white/40">
                устройство привязано
              </p>
            </div>
          </div>
        )}
      </div>

      {/* scan line animation */}
      {stage === "loading" && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-full overflow-hidden rounded-2xl">
          <div className="scan-line absolute inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#FF6363]/50 to-transparent" />
        </div>
      )}
    </div>
  );
}

function Spinner() {
  return (
    <svg
      className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-[#FF6363]"
      viewBox="0 0 24 24"
      fill="none"
    >
      <circle
        cx="12" cy="12" r="10"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="31.4"
        strokeDashoffset="10"
        className="opacity-25"
      />
      <path
        d="M12 2a10 10 0 0 1 10 10"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function AuthPage() {
  const [stage, setStage] = useState<Stage>("loading");
  const [showBtn, setShowBtn] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const t1 = setTimeout(() => setStage("ready"), 3000);
    const t2 = setTimeout(() => setShowBtn(true), 3600);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  return (
    <>
      <style>{`
        @keyframes scanline {
          0% { top: -4px; }
          100% { top: 100%; }
        }
        .scan-line { animation: scanline 1.6s linear infinite; }
      `}</style>

      <main className="flex min-h-screen flex-col items-center justify-center gap-10 px-4">
        {/* wordmark */}
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FF6363] text-base font-bold text-white">
            B
          </span>
          <span className="text-xl font-semibold tracking-tight text-white">
            IntentGrid
          </span>
          <span className="rounded-full border border-white/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-white/30">
            beta
          </span>
        </div>

        <EsimCard stage={stage} />

        {/* CTA */}
        <div
          className={cn(
            "transition-all duration-500",
            showBtn ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0 pointer-events-none"
          )}
        >
          <button
            onClick={() => router.push("/onboarding/interests")}
            className="h-11 rounded-xl bg-[#FF6363] px-7 text-[14px] font-semibold text-white transition-all hover:bg-[#ff4d4d] hover:shadow-[0_0_28px_rgba(255,99,99,0.5)]"
          >
            Войти в пространство спроса
          </button>
        </div>

        <p className="font-mono text-[11px] text-white/20">
          Данные не передаются третьим лицам
        </p>
      </main>
    </>
  );
}
