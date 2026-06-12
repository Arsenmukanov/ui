"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

// ─────────────────────────────────────────────────────────────────────────────
// Data
// ─────────────────────────────────────────────────────────────────────────────
const CITIES = [
  { id: "almaty",   label: "Алматы",              emoji: "🌆" },
  { id: "astana",   label: "Астана",               emoji: "🏛️" },
  { id: "shymkent", label: "Шымкент",              emoji: "☀️" },
  { id: "aktobe",   label: "Актобе",               emoji: "🌿" },
  { id: "taraz",    label: "Тараз",                emoji: "🏔️" },
  { id: "pavlodar", label: "Павлодар",             emoji: "🌊" },
  { id: "ust",      label: "Усть-Каменогорск",    emoji: "⛰️" },
  { id: "semey",    label: "Семей",                emoji: "📚" },
  { id: "atyrau",   label: "Атырау",               emoji: "🛢️" },
  { id: "kostanay", label: "Костанай",             emoji: "🌾" },
  { id: "kyzylorda",label: "Кызылорда",            emoji: "🌺" },
  { id: "uralsk",   label: "Уральск",              emoji: "🏞️" },
  { id: "petro",    label: "Петропавловск",        emoji: "❄️" },
  { id: "aktau",    label: "Актау",                emoji: "🌊" },
  { id: "temirtau", label: "Темиртау",             emoji: "⚙️" },
  { id: "other",    label: "Другой город",         emoji: "📍" },
] as const;

type CityId = (typeof CITIES)[number]["id"];

const INTERESTS = [
  { id: "tech",       label: "Технологии",   emoji: "💻" },
  { id: "sport",      label: "Спорт",        emoji: "🏋️" },
  { id: "fashion",    label: "Мода",         emoji: "👗" },
  { id: "beauty",     label: "Красота",      emoji: "💄" },
  { id: "travel",     label: "Путешествия",  emoji: "✈️" },
  { id: "food",       label: "Кулинария",    emoji: "🍜" },
  { id: "kids",       label: "Дети",         emoji: "🧸" },
  { id: "business",   label: "Бизнес",       emoji: "📈" },
  { id: "auto",       label: "Авто",         emoji: "🚗" },
  { id: "gaming",     label: "Игры",         emoji: "🎮" },
  { id: "music",      label: "Музыка",       emoji: "🎵" },
  { id: "art",        label: "Искусство",    emoji: "🎨" },
  { id: "photo",      label: "Фото/Видео",   emoji: "📸" },
  { id: "home",       label: "Дом и уют",    emoji: "🏠" },
  { id: "fitness",    label: "Фитнес",       emoji: "🧘" },
  { id: "cinema",     label: "Кино",         emoji: "🎬" },
  { id: "books",      label: "Книги",        emoji: "📖" },
  { id: "pets",       label: "Питомцы",      emoji: "🐾" },
] as const;

type InterestId = (typeof INTERESTS)[number]["id"];

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
type Gender = "male" | "female" | "none";

interface ProfileData {
  firstName: string;
  lastName: string;
  gender: Gender;
  city: CityId | "";
  interests: InterestId[];
}

// ─────────────────────────────────────────────────────────────────────────────
// Step progress bar
// ─────────────────────────────────────────────────────────────────────────────
function StepDots({ current, total }: { current: number; total: number }) {
  return (
    <div className="mb-8 flex items-center justify-center gap-2">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={cn(
            "h-1.5 rounded-full transition-all duration-500",
            i < current
              ? "w-6 bg-[#FF6363]"
              : i === current - 1
              ? "w-8 bg-[#FF6363] shadow-[0_0_8px_rgba(255,99,99,0.5)]"
              : "w-1.5 bg-black/[0.1] dark:bg-white/[0.12]",
          )}
        />
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Shared label
// ─────────────────────────────────────────────────────────────────────────────
function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-widest text-stone-400 dark:text-white/35">
      {children}
    </p>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Step 1 — Personal info
// ─────────────────────────────────────────────────────────────────────────────
function Step1({
  data,
  onChange,
}: {
  data: Pick<ProfileData, "firstName" | "lastName" | "gender">;
  onChange: (patch: Partial<ProfileData>) => void;
}) {
  const inputCls = cn(
    "w-full rounded-2xl border bg-transparent px-4 py-3.5 text-[15px] outline-none transition-all duration-200",
    "border-black/[0.09] placeholder:text-stone-300",
    "focus:border-[#FF6363]/50 focus:shadow-[0_0_0_3px_rgba(255,99,99,0.09)]",
    "dark:border-white/[0.10] dark:placeholder:text-white/20",
    "dark:focus:border-[#FF6363]/40 dark:focus:shadow-[0_0_0_3px_rgba(255,99,99,0.07)]",
    "text-stone-900 dark:text-white",
  );

  const genders: { id: Gender; label: string; emoji: string }[] = [
    { id: "male",   label: "Мужской",   emoji: "👨" },
    { id: "female", label: "Женский",   emoji: "👩" },
    { id: "none",   label: "Не указывать", emoji: "✦" },
  ];

  return (
    <div className="space-y-5" style={{ animation: "step-in .25s ease both" }}>
      <div>
        <FieldLabel>Имя</FieldLabel>
        <input
          type="text"
          placeholder="Введите имя"
          value={data.firstName}
          onChange={e => onChange({ firstName: e.target.value })}
          className={inputCls}
        />
      </div>
      <div>
        <FieldLabel>Фамилия</FieldLabel>
        <input
          type="text"
          placeholder="Введите фамилию"
          value={data.lastName}
          onChange={e => onChange({ lastName: e.target.value })}
          className={inputCls}
        />
      </div>
      <div>
        <FieldLabel>Пол</FieldLabel>
        <div className="flex gap-2">
          {genders.map(g => (
            <button
              key={g.id}
              onClick={() => onChange({ gender: g.id })}
              className={cn(
                "flex flex-1 flex-col items-center gap-1.5 rounded-2xl border py-3 text-center transition-all duration-200",
                data.gender === g.id
                  ? "border-[#FF6363]/50 bg-[#FF6363]/[0.08] shadow-[0_0_0_2.5px_rgba(255,99,99,0.2)] dark:bg-[#FF6363]/[0.12]"
                  : "border-black/[0.08] bg-black/[0.02] hover:border-black/[0.14] hover:bg-black/[0.04] dark:border-white/[0.09] dark:bg-white/[0.02] dark:hover:bg-white/[0.05]",
              )}
            >
              <span className="text-[20px] leading-none">{g.emoji}</span>
              <span className={cn(
                "text-[11.5px] font-medium leading-none transition-colors",
                data.gender === g.id ? "text-[#FF6363]" : "text-stone-500 dark:text-white/45",
              )}>
                {g.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Step 2 — City
// ─────────────────────────────────────────────────────────────────────────────
function Step2({
  city,
  onChange,
}: {
  city: CityId | "";
  onChange: (city: CityId) => void;
}) {
  return (
    <div style={{ animation: "step-in .25s ease both" }}>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {CITIES.map(c => (
          <button
            key={c.id}
            onClick={() => onChange(c.id)}
            className={cn(
              "flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-left transition-all duration-200",
              city === c.id
                ? "border-[#FF6363]/50 bg-[#FF6363]/[0.09] shadow-[0_0_0_2.5px_rgba(255,99,99,0.2)] dark:bg-[#FF6363]/[0.13]"
                : "border-black/[0.07] bg-black/[0.02] hover:border-black/[0.12] hover:bg-black/[0.04] dark:border-white/[0.08] dark:bg-white/[0.02] dark:hover:bg-white/[0.04]",
            )}
          >
            <span className="text-[18px] leading-none">{c.emoji}</span>
            <span className={cn(
              "text-[12.5px] font-medium leading-tight transition-colors",
              city === c.id ? "text-[#FF6363]" : "text-stone-700 dark:text-white/65",
            )}>
              {c.label}
            </span>
            {city === c.id && (
              <span className="ml-auto text-[#FF6363]">
                <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                  <path d="M2 6.5l3.5 3.5 5.5-6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Step 3 — Interests
// ─────────────────────────────────────────────────────────────────────────────
function Step3({
  selected,
  onToggle,
}: {
  selected: InterestId[];
  onToggle: (id: InterestId) => void;
}) {
  return (
    <div style={{ animation: "step-in .25s ease both" }}>
      <p className="mb-4 text-[12.5px] text-stone-400 dark:text-white/35">
        Выберите хотя бы 2 — IntentGrid AI будет подбирать пулы под ваши интересы
      </p>
      <div className="flex flex-wrap gap-2.5">
        {INTERESTS.map(interest => {
          const active = selected.includes(interest.id);
          return (
            <button
              key={interest.id}
              onClick={() => onToggle(interest.id)}
              className={cn(
                "flex items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-medium transition-all duration-200 active:scale-[0.95]",
                active
                  ? "border-transparent bg-gradient-to-r from-[#FF6363] to-[#ff8f8f] text-white shadow-[0_4px_16px_rgba(255,99,99,0.35)]"
                  : "border-black/[0.08] bg-white/60 text-stone-600 hover:border-[#FF6363]/30 hover:bg-[#FF6363]/[0.04] hover:text-[#FF6363] dark:border-white/[0.09] dark:bg-white/[0.04] dark:text-white/60 dark:hover:border-[#FF6363]/25 dark:hover:bg-[#FF6363]/[0.07]",
              )}
            >
              <span className="text-[15px] leading-none">{interest.emoji}</span>
              {interest.label}
            </button>
          );
        })}
      </div>
      {selected.length > 0 && (
        <p className="mt-4 text-[11.5px] text-stone-400 dark:text-white/30">
          Выбрано: <span className="font-semibold text-[#FF6363]">{selected.length}</span> интереса(-ов)
        </p>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────────────────────────
const TOTAL_STEPS = 3;

const STEP_META = [
  { step: 1, title: "Как вас зовут?",        subtitle: "Это поможет персонализировать IntentGrid под вас" },
  { step: 2, title: "Ваш город",              subtitle: "Пулы формируются по регионам для быстрой доставки" },
  { step: 3, title: "Ваши интересы",          subtitle: "AI-помощник IntentGrid настроится под ваш стиль" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<ProfileData>({
    firstName: "",
    lastName: "",
    gender: "none",
    city: "",
    interests: [],
  });

  const patchProfile = useCallback((patch: Partial<ProfileData>) => {
    setProfile(prev => ({ ...prev, ...patch }));
  }, []);

  const toggleInterest = useCallback((id: InterestId) => {
    setProfile(prev => ({
      ...prev,
      interests: prev.interests.includes(id)
        ? prev.interests.filter(i => i !== id)
        : [...prev.interests, id],
    }));
  }, []);

  const canProceed = useCallback(() => {
    if (currentStep === 1) return profile.firstName.trim().length >= 1;
    if (currentStep === 2) return profile.city !== "";
    if (currentStep === 3) return profile.interests.length >= 1;
    return false;
  }, [currentStep, profile]);

  const handleNext = useCallback(async () => {
    if (!canProceed()) return;
    if (currentStep < TOTAL_STEPS) {
      setCurrentStep(s => s + 1);
      return;
    }
    // Final step → save & redirect
    setSaving(true);
    try {
      localStorage.setItem("birge_profile", JSON.stringify(profile));
      // Separate key for quick dashboard consumption
      localStorage.setItem("user_interests", JSON.stringify(profile.interests));
      await new Promise<void>(r => setTimeout(r, 600)); // brief animation
      router.push("/dashboard");
    } finally {
      setSaving(false);
    }
  }, [canProceed, currentStep, profile, router]);

  const handleBack = () => setCurrentStep(s => Math.max(1, s - 1));

  const meta = STEP_META[currentStep - 1];
  const isLast = currentStep === TOTAL_STEPS;

  return (
    <div className="relative min-h-screen transition-colors duration-300">
      {/* ── Background glows ── */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-60 -top-60 h-[600px] w-[600px] rounded-full blur-[130px] bg-[#FF6363]/[0.07] dark:bg-[#FF6363]/[0.09]" />
        <div className="absolute -right-72 bottom-0 h-[700px] w-[700px] rounded-full blur-[160px] bg-[#a78bfa]/[0.06] dark:bg-[#a78bfa]/[0.07]" />
      </div>

      <div className="relative flex min-h-screen flex-col items-center justify-center px-4 py-12">
        {/* Card */}
        <div
          className={cn(
            "w-full max-w-[520px] overflow-hidden rounded-3xl border shadow-2xl backdrop-blur-2xl transition-colors duration-300",
            "border-black/[0.07] bg-white/80 shadow-[0_20px_60px_rgba(0,0,0,0.08)]",
            "dark:border-white/[0.08] dark:bg-[#0d0f14]/90 dark:shadow-[0_32px_80px_rgba(0,0,0,0.65)]",
          )}
        >
          {/* Top accent line */}
          <div
            className="h-[3px] w-full bg-gradient-to-r from-[#FF6363] via-[#ff8f8f] to-[#a78bfa] transition-all duration-700"
            style={{ width: `${(currentStep / TOTAL_STEPS) * 100}%` }}
          />

          <div className="px-7 pb-8 pt-7 sm:px-9">
            {/* Step counter */}
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-[#FF6363]/70">
                Шаг {currentStep} из {TOTAL_STEPS}
              </span>
              {/* Brand */}
              <div className="flex items-center gap-1.5">
                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#FF6363] text-[11px] font-bold text-white">B</div>
                <span className="text-[12px] font-semibold text-stone-500 dark:text-white/40">IntentGrid</span>
              </div>
            </div>

            {/* Progress dots */}
            <StepDots current={currentStep} total={TOTAL_STEPS} />

            {/* Title */}
            <h1 className="mb-1 text-[22px] font-bold leading-snug text-stone-900 dark:text-white sm:text-[26px]">
              {meta.title}
            </h1>
            <p className="mb-7 text-[13px] text-stone-400 dark:text-white/38">
              {meta.subtitle}
            </p>

            {/* Step content */}
            {currentStep === 1 && (
              <Step1
                data={{ firstName: profile.firstName, lastName: profile.lastName, gender: profile.gender }}
                onChange={patchProfile}
              />
            )}
            {currentStep === 2 && (
              <Step2
                city={profile.city}
                onChange={city => patchProfile({ city })}
              />
            )}
            {currentStep === 3 && (
              <Step3
                selected={profile.interests}
                onToggle={toggleInterest}
              />
            )}

            {/* Navigation */}
            <div className="mt-8 flex items-center gap-3">
              {currentStep > 1 && (
                <button
                  onClick={handleBack}
                  className={cn(
                    "flex h-12 items-center gap-1.5 rounded-2xl border px-5 text-[13.5px] font-medium transition-all duration-200",
                    "border-black/[0.08] text-stone-500 hover:border-black/[0.14] hover:text-stone-700",
                    "dark:border-white/[0.09] dark:text-white/40 dark:hover:border-white/[0.18] dark:hover:text-white/70",
                  )}
                >
                  <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
                    <path d="M9 3L5 7.5L9 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Назад
                </button>
              )}

              <button
                onClick={handleNext}
                disabled={!canProceed() || saving}
                className={cn(
                  "group relative flex h-12 flex-1 items-center justify-center gap-2 overflow-hidden rounded-2xl text-[14px] font-semibold text-white transition-all duration-200 active:scale-[0.98]",
                  canProceed() && !saving
                    ? "bg-[#FF6363] hover:bg-[#ff4040] hover:shadow-[0_8px_28px_rgba(255,64,64,0.40)]"
                    : "cursor-not-allowed bg-[#FF6363]/40",
                )}
              >
                {saving ? (
                  <>
                    <svg className="animate-spin" width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <circle cx="8" cy="8" r="6" stroke="rgba(255,255,255,0.25)" strokeWidth="2"/>
                      <path d="M8 2A6 6 0 0 1 14 8" stroke="white" strokeWidth="2" strokeLinecap="round"/>
                    </svg>
                    Сохраняем…
                  </>
                ) : isLast ? (
                  <>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M2 8l4.5 4.5 7.5-8" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    Готово!
                  </>
                ) : (
                  <>
                    Продолжить
                    <svg className="transition-transform group-hover:translate-x-0.5" width="15" height="15" viewBox="0 0 15 15" fill="none">
                      <path d="M6 3l4 4.5L6 12" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </>
                )}
                {/* shimmer */}
                <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
              </button>
            </div>

            {/* Skip */}
            {currentStep === TOTAL_STEPS && (
              <button
                onClick={() => {
                  localStorage.setItem("birge_profile", JSON.stringify(profile));
                  localStorage.setItem("user_interests", JSON.stringify(profile.interests));
                  router.push("/dashboard");
                }}
                className="mt-3 block w-full text-center text-[11.5px] text-stone-300 transition-colors hover:text-stone-500 dark:text-white/20 dark:hover:text-white/40"
              >
                Пропустить — заполню потом
              </button>
            )}
          </div>
        </div>

        {/* Footer hint */}
        <p className="mt-5 text-center text-[11px] text-stone-300 dark:text-white/18">
          Данные хранятся только на вашем устройстве · Изменить можно в Профиле
        </p>
      </div>

      <style>{`
        @keyframes step-in {
          from { opacity: 0; transform: translateX(18px); }
          to   { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </div>
  );
}
