"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/birge/ThemeToggle";

// ─────────────────────────────────────────────────────────────────────────────
// Phone helpers
// ─────────────────────────────────────────────────────────────────────────────
function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 11);
  if (digits.length === 0) return "";
  if (digits.length <= 1) return "+7";
  if (digits.length <= 4) return `+7 (${digits.slice(1)}`;
  if (digits.length <= 7) return `+7 (${digits.slice(1, 4)}) ${digits.slice(4)}`;
  if (digits.length <= 9) return `+7 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
  return `+7 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9, 11)}`;
}

function toE164(formatted: string): string {
  return "+" + formatted.replace(/\D/g, "");
}

function isPhoneComplete(formatted: string): boolean {
  return formatted.replace(/\D/g, "").length === 11;
}

// ─────────────────────────────────────────────────────────────────────────────
// Auth Modal
// ─────────────────────────────────────────────────────────────────────────────
type AuthStep = "phone" | "sending" | "otp";

function AuthModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [step, setStep] = useState<AuthStep>("phone");
  const [phone, setPhone] = useState("+7 ");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [verifying, setVerifying] = useState(false);
  const [phoneError, setPhoneError] = useState("");
  const [otpError, setOtpError] = useState("");
  const [countdown, setCountdown] = useState(0);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const phoneRef = useRef<HTMLInputElement>(null);

  // Countdown for resend
  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  // Close on Escape
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  // Auto-focus phone on open
  useEffect(() => {
    setTimeout(() => phoneRef.current?.focus(), 80);
  }, []);

  const handlePhoneInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhoneError("");
    const raw = e.target.value;
    if (raw.length < 3) { setPhone("+7 "); return; }
    setPhone(formatPhone(raw));
  };

  // Step 1 → send OTP via /api/send-code
  const handleSendOtp = useCallback(async () => {
    if (!isPhoneComplete(phone)) {
      setPhoneError("Введите полный номер телефона (+7 7XX XXX-XX-XX)");
      phoneRef.current?.focus();
      return;
    }
    setPhoneError("");
    setStep("sending"); // show animated loader immediately

    try {
      const res = await fetch("/api/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: toE164(phone) }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };

      if (!res.ok || !data.ok) {
        setStep("phone");
        setPhoneError(data.error ?? "Не удалось отправить SMS. Попробуйте снова.");
        return;
      }

      // Keep the sending animation visible for at least 1.2 s
      await new Promise<void>(r => setTimeout(r, 1200));
      setStep("otp");
      setCountdown(60);
      setTimeout(() => otpRefs.current[0]?.focus(), 60);
    } catch {
      setStep("phone");
      setPhoneError("Ошибка сети. Проверьте соединение и попробуйте снова.");
    }
  }, [phone]);

  // OTP box typing
  const handleOtpInput = (idx: number, val: string) => {
    setOtpError("");
    const char = val.replace(/\D/g, "").slice(-1);
    const next = [...otp];
    next[idx] = char;
    setOtp(next);
    if (char && idx < 5) otpRefs.current[idx + 1]?.focus();
    // auto-verify when last digit typed
    if (next.every(c => c !== "") && char) {
      handleVerify(next.join(""));
    }
  };

  const handleOtpKeyDown = (idx: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otp[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (text.length === 6) {
      setOtp(text.split(""));
      otpRefs.current[5]?.focus();
      handleVerify(text);
    }
    e.preventDefault();
  };

  // Step 2 → verify OTP via /api/verify-code
  const handleVerify = useCallback(async (code: string) => {
    if (code.length < 6) { setOtpError("Введите все 6 цифр из SMS"); return; }
    setVerifying(true);
    setOtpError("");
    try {
      const res = await fetch("/api/verify-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: toE164(phone), code }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };

      if (!res.ok || !data.ok) {
        setOtpError(data.error ?? "Неверный код. Проверьте SMS и попробуйте снова.");
        setOtp(["", "", "", "", "", ""]);
        setTimeout(() => otpRefs.current[0]?.focus(), 40);
      } else {
        // Go to onboarding to collect profile data before the dashboard
        router.push("/onboarding");
      }
    } catch {
      setOtpError("Ошибка сети. Проверьте соединение.");
    } finally {
      setVerifying(false);
    }
  }, [phone, router]);

  const handleResend = () => {
    if (countdown > 0) return;
    setOtp(["", "", "", "", "", ""]);
    setOtpError("");
    setStep("phone");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/55 backdrop-blur-md"
        onClick={onClose}
      />

      {/* Panel */}
      <div
        className={cn(
          "relative w-full max-w-[400px] overflow-hidden rounded-3xl border shadow-2xl transition-colors duration-300",
          "border-black/[0.07] bg-white/96 backdrop-blur-2xl",
          "dark:border-white/[0.09] dark:bg-[#0d0f14]/96 dark:shadow-[0_32px_80px_rgba(0,0,0,0.7)]",
        )}
        style={{ animation: "modal-pop .32s cubic-bezier(.34,1.56,.64,1) both" }}
      >
        {/* Close */}
        <button
          onClick={onClose}
          className={cn(
            "absolute right-4 top-4 z-10 flex h-7 w-7 items-center justify-center rounded-full transition-colors",
            "bg-black/[0.05] text-stone-400 hover:bg-black/[0.09] hover:text-stone-600",
            "dark:bg-white/[0.07] dark:text-white/40 dark:hover:bg-white/[0.13] dark:hover:text-white/75",
          )}
        >
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
            <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
          </svg>
        </button>

        {/* Brand header */}
        <div className={cn(
          "flex items-center gap-3 border-b px-6 pt-6 pb-4",
          "border-black/[0.05] dark:border-white/[0.06]",
        )}>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF6363] text-[15px] font-bold text-white shadow-[0_4px_18px_rgba(255,99,99,0.45)]">
            B
          </div>
          <div>
            <p className="text-[15px] font-bold text-stone-900 dark:text-white">IntentGrid</p>
            <p className="text-[11px] text-stone-400 dark:text-white/35">Коллективные закупки · Алматы</p>
          </div>
        </div>

        <div className="px-6 pb-7 pt-5">

          {/* Step indicator */}
          <div className="mb-5 flex items-center gap-2">
            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FF6363] text-[10px] font-bold text-white">
              1
            </div>
            <div className={cn(
              "h-[1.5px] flex-1 rounded-full transition-all duration-700",
              step !== "phone" ? "bg-[#FF6363]" : "bg-black/[0.07] dark:bg-white/[0.08]",
            )} />
            <div className={cn(
              "flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold transition-all duration-300",
              step === "otp"
                ? "bg-[#FF6363] text-white"
                : "border text-stone-400 border-black/[0.12] dark:border-white/[0.15] dark:text-white/30",
            )}>
              2
            </div>
          </div>

          {/* ── STEP: phone ─────────────────────────────────────────────── */}
          {step === "phone" && (
            <div style={{ animation: "step-in .22s ease both" }}>
              <h2 className="mb-1 text-[19px] font-bold leading-snug text-stone-900 dark:text-white">
                Войти / Регистрация
              </h2>
              <p className="mb-5 text-[12.5px] text-stone-400 dark:text-white/40">
                Введите номер — пришлём SMS‑код для входа
              </p>

              <div className="space-y-3">
                {/* Phone input */}
                <div>
                  <div className={cn(
                    "flex items-center overflow-hidden rounded-2xl border transition-all duration-200",
                    phoneError
                      ? "border-[#FF6363] shadow-[0_0_0_3px_rgba(255,99,99,0.13)]"
                      : "border-black/[0.09] focus-within:border-[#FF6363]/55 focus-within:shadow-[0_0_0_3px_rgba(255,99,99,0.09)] dark:border-white/[0.10] dark:focus-within:border-[#FF6363]/45",
                  )}>
                    <div className={cn(
                      "flex shrink-0 items-center gap-1.5 border-r px-3 py-3.5",
                      "border-black/[0.06] dark:border-white/[0.06]",
                    )}>
                      <span className="text-[20px] leading-none">🇰🇿</span>
                    </div>
                    <input
                      ref={phoneRef}
                      type="tel"
                      value={phone}
                      onChange={handlePhoneInput}
                      onKeyDown={e => { if (e.key === "Enter") handleSendOtp(); }}
                      placeholder="+7 (700) 000-00-00"
                      className={cn(
                        "flex-1 bg-transparent px-3 py-3.5 text-[15px] outline-none",
                        "text-stone-900 placeholder:text-stone-300",
                        "dark:text-white dark:placeholder:text-white/20",
                      )}
                    />
                  </div>
                  {phoneError && (
                    <p className="mt-1.5 flex items-center gap-1 text-[11.5px] text-[#FF6363]">
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                        <circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1.2"/>
                        <path d="M6 3.5v3M6 8.5v.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                      </svg>
                      {phoneError}
                    </p>
                  )}
                </div>

                {/* Send button */}
                <button
                  onClick={handleSendOtp}
                  disabled={!isPhoneComplete(phone)}
                  className={cn(
                    "flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-[14px] font-semibold text-white transition-all duration-200 active:scale-[0.98]",
                    isPhoneComplete(phone)
                      ? "bg-[#FF6363] hover:bg-[#ff4040] hover:shadow-[0_8px_28px_rgba(255,64,64,0.38)]"
                      : "cursor-not-allowed bg-[#FF6363]/45",
                  )}
                >
                  Получить код →
                </button>
              </div>

              <p className="mt-4 text-center text-[11px] leading-relaxed text-stone-300 dark:text-white/20">
                Нажимая «Получить код», вы принимаете{" "}
                <span className="text-[#FF6363]/65">Условия использования</span> IntentGrid
              </p>
            </div>
          )}

          {/* ── STEP: sending ───────────────────────────────────────────── */}
          {step === "sending" && (
            <div
              className="flex flex-col items-center gap-4 py-6"
              style={{ animation: "step-in .22s ease both" }}
            >
              {/* Animated ring */}
              <div className="relative flex h-16 w-16 items-center justify-center">
                <svg className="absolute inset-0 animate-spin" viewBox="0 0 64 64" fill="none">
                  <circle cx="32" cy="32" r="28" stroke="rgba(255,99,99,0.15)" strokeWidth="4"/>
                  <path
                    d="M32 4 A28 28 0 0 1 60 32"
                    stroke="#FF6363" strokeWidth="4" strokeLinecap="round"
                  />
                </svg>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FF6363]/10 text-[20px]">
                  📱
                </div>
              </div>
              <div className="text-center">
                <p className="text-[15px] font-semibold text-stone-900 dark:text-white">
                  Отправляем SMS…
                </p>
                <p className="mt-1 text-[12.5px] text-stone-400 dark:text-white/40">
                  Шлём код на {phone}
                </p>
              </div>
              {/* Skeleton pulse lines */}
              <div className="w-full space-y-2 pt-1">
                {[75, 55, 65].map((w, i) => (
                  <div
                    key={i}
                    className="h-2.5 animate-pulse rounded-full bg-black/[0.05] dark:bg-white/[0.05]"
                    style={{ width: `${w}%`, animationDelay: `${i * 150}ms` }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* ── STEP: otp ───────────────────────────────────────────────── */}
          {step === "otp" && (
            <div style={{ animation: "step-in .22s ease both" }}>
              <h2 className="mb-1 text-[19px] font-bold text-stone-900 dark:text-white">
                Код из SMS
              </h2>
              <p className="mb-5 text-[12.5px] text-stone-400 dark:text-white/40">
                Отправили 6-значный код на{" "}
                <span className="font-medium text-stone-600 dark:text-white/65">{phone}</span>
              </p>

              {/* SMS sent badge */}
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-50 px-3 py-2.5 dark:bg-emerald-500/[0.07]">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-400 text-[9px] font-bold text-white">✓</span>
                <span className="text-[12px] text-emerald-600 dark:text-emerald-400">SMS отправлено · проверьте входящие</span>
              </div>

              {/* 6-digit boxes */}
              <div className="mb-3 flex justify-center gap-2" onPaste={handleOtpPaste}>
                {otp.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={el => { otpRefs.current[idx] = el; }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={e => handleOtpInput(idx, e.target.value)}
                    onKeyDown={e => handleOtpKeyDown(idx, e)}
                    disabled={verifying}
                    className={cn(
                      "h-[52px] w-11 rounded-xl border text-center text-[20px] font-bold outline-none transition-all duration-200 disabled:opacity-50",
                      otpError
                        ? "border-[#FF6363] bg-[#FF6363]/[0.04] text-[#FF6363] shadow-[0_0_0_3px_rgba(255,99,99,0.13)] dark:bg-[#FF6363]/[0.08]"
                        : digit
                        ? "border-[#FF6363]/55 bg-[#FF6363]/[0.04] text-[#FF6363] shadow-[0_0_0_2px_rgba(255,99,99,0.09)] dark:bg-[#FF6363]/[0.08]"
                        : "border-black/[0.09] bg-black/[0.02] text-stone-900 focus:border-[#FF6363]/50 focus:shadow-[0_0_0_3px_rgba(255,99,99,0.09)] dark:border-white/[0.10] dark:bg-white/[0.03] dark:text-white dark:focus:border-[#FF6363]/40",
                    )}
                  />
                ))}
              </div>

              {otpError && (
                <p className="mb-3 flex items-center justify-center gap-1.5 text-[12px] text-[#FF6363]">
                  <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                    <circle cx="6.5" cy="6.5" r="5.5" stroke="currentColor" strokeWidth="1.2"/>
                    <path d="M6.5 4v3M6.5 9.2v.3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                  </svg>
                  {otpError}
                </p>
              )}

              {/* Verify button */}
              <button
                onClick={() => handleVerify(otp.join(""))}
                disabled={verifying || otp.some(c => !c)}
                className={cn(
                  "flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-[14px] font-semibold text-white transition-all duration-200 active:scale-[0.98]",
                  verifying || otp.some(c => !c)
                    ? "cursor-not-allowed bg-[#FF6363]/50"
                    : "bg-[#FF6363] hover:bg-[#ff4040] hover:shadow-[0_8px_28px_rgba(255,64,64,0.38)]",
                )}
              >
                {verifying ? (
                  <>
                    <svg className="animate-spin" width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <circle cx="8" cy="8" r="6" stroke="rgba(255,255,255,0.25)" strokeWidth="2"/>
                      <path d="M8 2A6 6 0 0 1 14 8" stroke="white" strokeWidth="2" strokeLinecap="round"/>
                    </svg>
                    Проверяем…
                  </>
                ) : "Войти →"}
              </button>

              <div className="mt-4 flex items-center justify-between text-[12px]">
                <button
                  onClick={handleResend}
                  disabled={countdown > 0}
                  className={cn(
                    "transition-colors",
                    countdown > 0
                      ? "cursor-default text-stone-300 dark:text-white/20"
                      : "text-[#FF6363] hover:text-[#ff4040]",
                  )}
                >
                  {countdown > 0 ? `Повторить через ${countdown}с` : "Отправить код повторно"}
                </button>
                <button
                  onClick={() => { setStep("phone"); setOtp(["","","","","",""]); setOtpError(""); }}
                  className="text-stone-400 transition-colors hover:text-stone-600 dark:text-white/30 dark:hover:text-white/60"
                >
                  Изменить номер
                </button>
              </div>
            </div>
          )}

        </div>
      </div>

      <style>{`
        @keyframes modal-pop {
          from { opacity: 0; transform: scale(0.91) translateY(14px); }
          to   { opacity: 1; transform: scale(1)    translateY(0); }
        }
        @keyframes step-in {
          from { opacity: 0; transform: translateX(14px); }
          to   { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// UI atoms
// ─────────────────────────────────────────────────────────────────────────────
function StatPill({ value, label, accent }: { value: string; label: string; accent: string }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-2xl border px-5 py-4 backdrop-blur-md transition-colors duration-300 border-black/[0.05] bg-white/60 shadow-[0_4px_20px_rgba(0,0,0,0.04)] dark:border-white/[0.08] dark:bg-white/[0.03] dark:shadow-none">
      <span className="font-mono text-[22px] font-bold leading-none" style={{ color: accent }}>{value}</span>
      <span className="text-[11px] text-stone-400 dark:text-white/35">{label}</span>
    </div>
  );
}

function FeatureCard({ icon, title, desc }: { icon: string; title: string; desc: string }) {
  return (
    <div className="rounded-3xl border p-6 backdrop-blur-md transition-all duration-300 border-black/[0.05] bg-white/60 shadow-[0_8px_30px_rgba(0,0,0,0.04)] hover:shadow-[0_14px_44px_rgba(0,0,0,0.08)] dark:border-white/[0.08] dark:bg-white/[0.03] dark:shadow-none dark:hover:bg-white/[0.05]">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border text-[22px] border-black/[0.05] bg-white/80 shadow-[0_4px_14px_rgba(0,0,0,0.06)] dark:border-white/[0.07] dark:bg-white/[0.05]">
        {icon}
      </div>
      <h3 className="mb-2 text-[15px] font-bold text-stone-900 dark:text-white">{title}</h3>
      <p className="text-[13px] leading-relaxed text-stone-500 dark:text-white/45">{desc}</p>
    </div>
  );
}

function HowStep({ n, title, desc }: { n: string; title: string; desc: string }) {
  return (
    <div className="flex items-start gap-4">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FF6363] font-mono text-[12px] font-bold text-white shadow-[0_4px_16px_rgba(255,99,99,0.35)]">
        {n}
      </div>
      <div className="pt-0.5">
        <p className="text-[15px] font-semibold text-stone-900 dark:text-white">{title}</p>
        <p className="mt-0.5 text-[13px] leading-relaxed text-stone-500 dark:text-white/45">{desc}</p>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Landing page
// ─────────────────────────────────────────────────────────────────────────────
export default function BirgeLanding() {
  const router = useRouter();
  const goOnboarding = () => router.push("/onboarding");

  return (
    <div className="relative min-h-screen transition-colors duration-300 bg-[#f0ede8] text-stone-900 dark:bg-[#07080a] dark:text-white">

      {/* ── Background glows ── */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-72 -top-72 h-[720px] w-[720px] rounded-full blur-[150px] bg-[#FF6363]/[0.07] dark:bg-[#FF6363]/[0.10]" />
        <div className="absolute -right-80 top-1/4 h-[820px] w-[820px] rounded-full blur-[190px] bg-[#c4b5fd]/[0.07] dark:bg-[#a78bfa]/[0.07]" />
        <div className="absolute bottom-0 left-1/3 h-[600px] w-[600px] rounded-full blur-[140px] bg-[#7dd3fc]/[0.06] dark:bg-[#56C2FF]/[0.06]" />
      </div>

      {/* ── Navbar ── */}
      <nav className="sticky top-0 z-40 flex items-center justify-between border-b px-5 py-3 backdrop-blur-xl transition-colors duration-300 border-black/[0.05] bg-white/72 dark:border-white/[0.06] dark:bg-[#07080a]/80 sm:px-8">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FF6363] text-[14px] font-bold text-white shadow-[0_4px_14px_rgba(255,99,99,0.38)]">
            B
          </div>
            <span className="text-[15px] font-bold tracking-tight text-stone-900 dark:text-white">IntentGrid</span>
          <span className="rounded-full border border-[#FF6363]/25 bg-[#FF6363]/[0.08] px-2 py-0.5 font-mono text-[9px] text-[#FF6363]">
            BETA
          </span>
        </div>

        <div className="hidden items-center gap-6 text-[13px] font-medium sm:flex">
          <a href="#how" className="text-stone-500 transition-colors hover:text-stone-800 dark:text-white/40 dark:hover:text-white/75">
            Как работает
          </a>
          <a href="#features" className="text-stone-500 transition-colors hover:text-stone-800 dark:text-white/40 dark:hover:text-white/75">
            Преимущества
          </a>
          <Link href="/dashboard" className="text-stone-500 transition-colors hover:text-stone-800 dark:text-white/40 dark:hover:text-white/75">
            Витрина
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            onClick={goOnboarding}
            className="h-8 rounded-xl bg-[#FF6363] px-4 text-[12.5px] font-semibold text-white transition-all hover:bg-[#ff4040] hover:shadow-[0_4px_18px_rgba(255,64,64,0.38)]"
          >
            Войти
          </button>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="relative px-5 pb-20 pt-20 text-center sm:px-8 sm:pt-28">
        {/* Live badge */}
        <div className="mb-7 flex justify-center">
          <span className="flex items-center gap-2 rounded-full border px-4 py-1.5 text-[12px] font-medium backdrop-blur-sm border-black/[0.06] bg-white/60 text-stone-600 shadow-[0_2px_12px_rgba(0,0,0,0.05)] dark:border-white/[0.09] dark:bg-white/[0.04] dark:text-white/50">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#FF6363]" />
            Первая платформа коллективных закупок в Казахстане
          </span>
        </div>

        {/* Headline */}
        <h1 className="mx-auto max-w-[740px] bg-clip-text text-[34px] font-bold leading-[1.15] tracking-tight text-transparent sm:text-[50px] lg:text-[62px] bg-gradient-to-br from-stone-900 via-stone-700 to-stone-500 dark:from-white dark:via-white/85 dark:to-white/35">
          Биржа коллективного спроса.{" "}
          <span className="text-[#FF6363]">Опт напрямую</span>{" "}
          от фабрик.
        </h1>

        <p className="mx-auto mt-5 max-w-[480px] text-[15px] leading-relaxed text-stone-500 dark:text-white/45">
          Объединяйте покупательную силу с жителями Алматы. Когда набирается нужное количество — IntentGrid активирует оптовую цену. До&nbsp;−40% от розницы.
        </p>

        {/* CTA buttons */}
        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <button
            onClick={goOnboarding}
            className="group relative flex h-[52px] items-center gap-3 overflow-hidden rounded-2xl bg-[#FF6363] px-9 text-[15px] font-semibold text-white shadow-[0_8px_32px_rgba(255,99,99,0.42)] transition-all hover:scale-[1.02] hover:bg-[#ff4040] hover:shadow-[0_14px_44px_rgba(255,64,64,0.52)] active:scale-[0.98]"
          >
            <span className="relative z-10">Начать экономить</span>
            <svg className="relative z-10 transition-transform group-hover:translate-x-0.5" width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M3 9h12M11 5l4 4-4 4" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            {/* shimmer */}
            <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
          </button>

          <Link href="/dashboard"
            className="flex h-[52px] items-center gap-2 rounded-2xl border px-6 text-[14px] font-medium transition-all border-black/[0.08] bg-white/60 text-stone-700 hover:border-black/[0.13] hover:bg-white/85 hover:shadow-[0_4px_20px_rgba(0,0,0,0.07)] dark:border-white/[0.09] dark:bg-white/[0.04] dark:text-white/70 dark:hover:bg-white/[0.07]">
            <span>🛍</span> Смотреть витрину
          </Link>
        </div>

        {/* Stats */}
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <StatPill value="120+" label="активных пулов" accent="#FF6363" />
          <StatPill value="−34%" label="средняя скидка" accent="#34d399" />
          <StatPill value="8 рынков" label="маркетплейсов" accent="#56C2FF" />
          <StatPill value="2–3 нед." label="до доставки" accent="#a78bfa" />
        </div>
      </section>

      {/* ── How it works ── */}
      <section id="how" className="relative mx-auto max-w-[940px] px-5 pb-20 sm:px-8">
        <div className="mb-10 text-center">
          <h2 className="text-[26px] font-bold text-stone-900 dark:text-white sm:text-[34px]">
            Как это работает?
          </h2>
          <p className="mt-2 text-[13.5px] text-stone-400 dark:text-white/35">
            Четыре шага от желания до оптовой цены
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="rounded-3xl border p-7 backdrop-blur-md transition-colors duration-300 space-y-6 border-black/[0.05] bg-white/60 shadow-[0_8px_30px_rgba(0,0,0,0.04)] dark:border-white/[0.07] dark:bg-white/[0.025] dark:shadow-none">
            <HowStep n="01" title="Верифицируй eSIM"
              desc="Войдите через номер телефона. IntentGrid привязывает профиль к устройству через eSIM ID." />
            <HowStep n="02" title="Выбирай и вступай"
              desc="Найдите нужный товар среди 120 активных пулов. Нажмите «Вступить» — вы в очереди на оптовую цену." />
          </div>
          <div className="rounded-3xl border p-7 backdrop-blur-md transition-colors duration-300 space-y-6 border-black/[0.05] bg-white/60 shadow-[0_8px_30px_rgba(0,0,0,0.04)] dark:border-white/[0.07] dark:bg-white/[0.025] dark:shadow-none">
            <HowStep n="03" title="Пул набирает участников"
              desc="Когда количество достигает MOQ, IntentGrid автоматически активирует оптовую цену для всей группы." />
            <HowStep n="04" title="Получай с доставкой"
              desc="IntentGrid оформляет групповой заказ у поставщика. Доставка в Алматы за 2–3 недели с трекингом." />
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="relative mx-auto max-w-[940px] px-5 pb-24 sm:px-8">
        <div className="mb-10 text-center">
          <h2 className="text-[26px] font-bold text-stone-900 dark:text-white sm:text-[34px]">
            Почему IntentGrid?
          </h2>
          <p className="mt-2 text-[13.5px] text-stone-400 dark:text-white/35">
            Реальные покупатели — реальные заводы — реальная экономия
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <FeatureCard icon="⚡" title="Реальная оптовая цена"
            desc="Не скидка от завышенной розницы. Цена завода при полном сборе пула — без посредников." />
          <FeatureCard icon="🔒" title="Защита eSIM"
            desc="Каждый участник верифицирован через eSIM ID устройства. Никаких фейков и накруток." />
          <FeatureCard icon="🤖" title="ИИ‑поиск DeepSeek"
            desc="Напишите «хочу черный кожак» — IntentGrid AI найдёт подходящий пул среди 120 активных предложений." />
          <FeatureCard icon="💬" title="Групповой чат пула"
            desc="Каждый пул имеет собственный чат. Обсуждайте товар и координируйте доставку." />
          <FeatureCard icon="📦" title="8 маркетплейсов"
            desc="Kaspi.kz, Sulpak, Farfetch, Wildberries и другие — в одном месте с единой ценой IntentGrid." />
          <FeatureCard icon="🇰🇿" title="Алматы — потом страна"
            desc="Стартуем с Алматы. Вы в числе первых, кто формирует коллективный спрос страны." />
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="relative mx-auto max-w-[680px] px-5 pb-28 sm:px-8">
        <div className="overflow-hidden rounded-3xl border px-8 py-12 backdrop-blur-xl text-center transition-colors duration-300 border-black/[0.05] bg-white/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_8px_40px_rgba(0,0,0,0.05)] dark:border-white/[0.07] dark:bg-white/[0.025] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
          <div className="mb-4 flex justify-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FF6363] text-[32px] shadow-[0_8px_28px_rgba(255,99,99,0.42)]">
              🎯
            </span>
          </div>
          <h2 className="mb-3 text-[24px] font-bold text-stone-900 dark:text-white sm:text-[30px]">
            Вступи в первый пул прямо сейчас
          </h2>
          <p className="mb-7 text-[13.5px] leading-relaxed text-stone-500 dark:text-white/40">
            Dyson Airwrap ждёт последнего участника.{" "}
            <span className="font-semibold text-[#FF6363]">Скидка 33%.</span>{" "}
            Ты можешь замкнуть сделку.
          </p>
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <button
              onClick={goOnboarding}
              className="group flex h-[50px] items-center gap-2 rounded-2xl bg-[#FF6363] px-8 text-[14px] font-semibold text-white shadow-[0_8px_28px_rgba(255,99,99,0.42)] transition-all hover:bg-[#ff4040] hover:shadow-[0_12px_40px_rgba(255,64,64,0.48)] active:scale-[0.98]"
            >
              Начать экономить
              <svg className="transition-transform group-hover:translate-x-0.5" width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M3 8h10M9 5l3 3-3 3" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <Link href="/dashboard"
              className="flex h-[50px] items-center rounded-2xl border px-6 text-[13.5px] font-medium transition-all border-black/[0.08] bg-white/65 text-stone-700 hover:border-black/[0.12] dark:border-white/[0.09] dark:bg-white/[0.04] dark:text-white/65 dark:hover:bg-white/[0.07]">
              Смотреть все пулы →
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t px-5 py-5 transition-colors duration-300 border-black/[0.05] dark:border-white/[0.06] sm:px-8">
        <div className="mx-auto flex max-w-[940px] flex-col items-center justify-between gap-3 sm:flex-row">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#FF6363] text-[11px] font-bold text-white">B</div>
            <span className="text-[13px] font-semibold text-stone-700 dark:text-white/60">IntentGrid</span>
            <span className="text-[11px] text-stone-300 dark:text-white/20">— Коллективные покупки · Алматы</span>
          </div>
          <div className="flex items-center gap-4 text-[11.5px] text-stone-400 dark:text-white/25">
            <span>© 2026 IntentGrid KZ</span>
            <span className="text-stone-200 dark:text-white/10">·</span>
            <span>Политика конфиденциальности</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
