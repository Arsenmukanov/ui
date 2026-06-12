"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

const CATEGORIES = [
  { id: "electronics", label: "Электроника", icon: "⚡" },
  { id: "appliances", label: "Бытовая техника", icon: "🌀" },
  { id: "clothes", label: "Одежда и обувь", icon: "👟" },
  { id: "sport", label: "Спорт", icon: "🏋️" },
  { id: "kids", label: "Детские товары", icon: "🧸" },
  { id: "beauty", label: "Красота и уход", icon: "✦" },
  { id: "food", label: "Продукты питания", icon: "🥦" },
  { id: "auto", label: "Авто-запчасти", icon: "⚙️" },
  { id: "furniture", label: "Мебель и дом", icon: "🪴" },
  { id: "tools", label: "Инструменты", icon: "🔧" },
] as const;

type CategoryId = (typeof CATEGORIES)[number]["id"];

const BUDGET_MIN = 10_000;
const BUDGET_MAX = 500_000;
const BUDGET_STEP = 5_000;

function formatTenge(v: number) {
  return v.toLocaleString("ru-KZ") + " ₸";
}

export default function InterestsPage() {
  const [selected, setSelected] = useState<Set<CategoryId>>(new Set());
  const [budget, setBudget] = useState(100_000);
  const router = useRouter();

  const toggle = (id: CategoryId) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const pct = ((budget - BUDGET_MIN) / (BUDGET_MAX - BUDGET_MIN)) * 100;
  const canContinue = selected.size >= 1;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-16">
      <div className="w-full max-w-[560px]">

        {/* header row */}
        <div className="mb-8 flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-white/30">
              Шаг 1 из 2
            </p>
            <h1 className="mt-1.5 text-[22px] font-semibold leading-tight tracking-tight text-white">
              Что вы планируете покупать?
            </h1>
            <p className="mt-1 text-[13px] text-white/40">
              Выберите категории — мы покажем активный спрос рядом.
            </p>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FF6363] text-sm font-bold text-white">
            B
          </span>
        </div>

        {/* category grid — Raycast table style */}
        <div className="overflow-hidden rounded-2xl border border-white/8 bg-[#0d0f14]">
          <div className="grid grid-cols-2">
            {CATEGORIES.map((cat, i) => {
              const isSelected = selected.has(cat.id);
              const isLast = i === CATEGORIES.length - 1;
              const isOdd = i % 2 !== 0;
              return (
                <button
                  key={cat.id}
                  onClick={() => toggle(cat.id)}
                  className={cn(
                    "group flex items-center gap-3 px-5 py-4 text-left transition-colors",
                    "border-white/[0.06]",
                    i < CATEGORIES.length - 2 && "border-b",
                    !isOdd && "border-r",
                    isSelected
                      ? "bg-[#FF6363]/10"
                      : "hover:bg-white/[0.03]"
                  )}
                >
                  {/* check dot */}
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] transition-all",
                      isSelected
                        ? "border-[#FF6363] bg-[#FF6363] text-white"
                        : "border-white/15 text-white/0 group-hover:border-white/30"
                    )}
                  >
                    ✓
                  </span>
                  <span className="text-base">{cat.icon}</span>
                  <span
                    className={cn(
                      "text-[13px] font-medium leading-snug transition-colors",
                      isSelected ? "text-white" : "text-white/50"
                    )}
                  >
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* budget block */}
        <div className="mt-5 rounded-2xl border border-white/8 bg-[#0d0f14] p-5">
          <div className="mb-4 flex items-baseline justify-between">
            <p className="text-[13px] font-medium text-white">
              Лимит бюджета на один интент
            </p>
            <span className="font-mono text-[13px] text-[#FF6363]">
              {formatTenge(budget)}
            </span>
          </div>

          {/* slider */}
          <div className="relative">
            <input
              type="range"
              min={BUDGET_MIN}
              max={BUDGET_MAX}
              step={BUDGET_STEP}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="birge-slider w-full"
            />
            {/* track fill overlay */}
            <div
              className="pointer-events-none absolute top-1/2 left-0 h-[3px] -translate-y-1/2 rounded-full bg-[#FF6363]"
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="mt-2 flex justify-between font-mono text-[11px] text-white/25">
            <span>{formatTenge(BUDGET_MIN)}</span>
            <span>{formatTenge(BUDGET_MAX)}</span>
          </div>
        </div>

        {/* footer */}
        <div className="mt-6 flex items-center justify-between">
          <p className="text-[12px] text-white/25">
            {selected.size === 0
              ? "Выберите хотя бы одну категорию"
              : `Выбрано: ${selected.size}`}
          </p>
          <button
            disabled={!canContinue}
            onClick={() => router.push("/dashboard")}
            className={cn(
              "h-10 rounded-xl px-6 text-[13px] font-semibold transition-all",
              canContinue
                ? "bg-[#FF6363] text-white hover:bg-[#ff4d4d] hover:shadow-[0_0_24px_rgba(255,99,99,0.45)]"
                : "cursor-not-allowed bg-white/5 text-white/20"
            )}
          >
            Показать активный спрос →
          </button>
        </div>
      </div>

      {/* slider custom styles */}
      <style>{`
        .birge-slider {
          -webkit-appearance: none;
          appearance: none;
          height: 3px;
          background: rgba(255,255,255,0.08);
          border-radius: 9999px;
          outline: none;
          cursor: pointer;
          position: relative;
        }
        .birge-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: #FF6363;
          border: 2px solid #0d0f14;
          box-shadow: 0 0 10px rgba(255,99,99,0.5);
          cursor: pointer;
          position: relative;
          z-index: 1;
        }
        .birge-slider::-moz-range-thumb {
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: #FF6363;
          border: 2px solid #0d0f14;
          cursor: pointer;
        }
      `}</style>
    </main>
  );
}
