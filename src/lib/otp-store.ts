// In-memory OTP store — works for a single Node.js process (dev + single Vercel region).
// Each entry expires after OTP_TTL_MS.

const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes

interface OtpEntry {
  code: string;
  expiresAt: number;
  attempts: number; // brute-force guard
}

// Module-level singleton shared across all API route invocations in the same process.
const store = new Map<string, OtpEntry>();

export function saveOtp(phone: string, code: string): void {
  store.set(phone, { code, expiresAt: Date.now() + OTP_TTL_MS, attempts: 0 });
}

export type VerifyResult =
  | { ok: true }
  | { ok: false; error: string };

export function verifyOtp(phone: string, code: string): VerifyResult {
  const entry = store.get(phone);

  if (!entry) {
    return { ok: false, error: "Код не найден или уже истёк. Запросите новый." };
  }
  if (Date.now() > entry.expiresAt) {
    store.delete(phone);
    return { ok: false, error: "Срок действия кода истёк. Запросите новый." };
  }
  entry.attempts += 1;
  if (entry.attempts > 5) {
    store.delete(phone);
    return { ok: false, error: "Превышено количество попыток. Запросите новый код." };
  }
  if (entry.code !== code) {
    return { ok: false, error: "Неверный код. Проверьте SMS и попробуйте снова." };
  }

  store.delete(phone); // one-time use
  return { ok: true };
}

export function generateCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}
