import { NextResponse } from "next/server";
import { generateCode, saveOtp } from "@/lib/otp-store";

interface SendCodeBody {
  phone: string; // E.164, e.g. "+77001234567"
}

// ─────────────────────────────────────────────────────────────────────────────
// SMS dispatch strategies (tried in order, first configured wins)
// ─────────────────────────────────────────────────────────────────────────────

/** Strategy A: Custom gateway URL set by the team (SMS_GATEWAY_URL in .env.local)
 *  Expected: POST { phone, code, message } → { ok: true }
 */
async function sendViaCustomGateway(phone: string, code: string): Promise<void> {
  const url = process.env.SMS_GATEWAY_URL!;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(process.env.SMS_GATEWAY_TOKEN
        ? { Authorization: `Bearer ${process.env.SMS_GATEWAY_TOKEN}` }
        : {}),
    },
    body: JSON.stringify({
      phone,
      code,
      message: `Birge: ваш код — ${code}. Действителен 5 минут.`,
    }),
  });
  if (!res.ok) throw new Error(`Custom gateway ${res.status}`);
}

/** Strategy B: SMSC.ru — most widely used SMS provider for Kazakhstan numbers.
 *  Docs: https://smsc.ru/api/
 *  Set SMSC_LOGIN + SMSC_PASSWORD in .env.local.
 *  SMSC_SENDER is optional (your registered sender name or number).
 */
async function sendViaSmsc(phone: string, code: string): Promise<void> {
  const login = process.env.SMSC_LOGIN!;
  const password = process.env.SMSC_PASSWORD!;
  const sender = process.env.SMSC_SENDER ?? "Birge";
  const message = `Birge: ваш код — ${code}. Действителен 5 минут.`;

  const params = new URLSearchParams({
    login,
    psw: password,
    phones: phone,
    mes: message,
    sender,
    fmt: "3", // JSON response
    charset: "utf-8",
  });

  const res = await fetch(`https://smsc.ru/sys/send.php?${params.toString()}`, {
    method: "GET",
  });
  const data = (await res.json()) as { error?: string; error_code?: number };
  if (data.error_code) throw new Error(`SMSC error ${data.error_code}: ${data.error}`);
}

/** Strategy C: Twilio (TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN + TWILIO_FROM) */
async function sendViaTwilio(phone: string, code: string): Promise<void> {
  const sid = process.env.TWILIO_ACCOUNT_SID!;
  const token = process.env.TWILIO_AUTH_TOKEN!;
  const from = process.env.TWILIO_FROM!;
  const message = `Birge: ваш код — ${code}. Действителен 5 минут.`;

  const body = new URLSearchParams({ To: phone, From: from, Body: message });
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
    },
    body,
  });
  if (!res.ok) {
    const err = (await res.json()) as { message?: string };
    throw new Error(`Twilio: ${err.message}`);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Route handler
// ─────────────────────────────────────────────────────────────────────────────
export async function POST(request: Request) {
  let body: SendCodeBody;
  try {
    body = (await request.json()) as SendCodeBody;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const phone = body.phone?.trim();
  if (!phone || !/^\+\d{10,15}$/.test(phone)) {
    return NextResponse.json(
      { ok: false, error: "Укажите корректный номер телефона в формате E.164 (+7XXXXXXXXXX)" },
      { status: 400 },
    );
  }

  const code = generateCode();
  saveOtp(phone, code);

  // Pick the first configured strategy
  if (process.env.SMS_GATEWAY_URL) {
    try {
      await sendViaCustomGateway(phone, code);
      console.info(`[Birge] SMS sent via custom gateway → ${phone}`);
    } catch (e) {
      console.error("[Birge] Custom gateway failed:", e);
      return NextResponse.json({ ok: false, error: "Не удалось отправить SMS. Попробуйте снова." }, { status: 502 });
    }
  } else if (process.env.SMSC_LOGIN && process.env.SMSC_PASSWORD) {
    try {
      await sendViaSmsc(phone, code);
      console.info(`[Birge] SMS sent via SMSC.ru → ${phone}`);
    } catch (e) {
      console.error("[Birge] SMSC error:", e);
      return NextResponse.json({ ok: false, error: "Ошибка SMS-шлюза. Проверьте учётные данные SMSC." }, { status: 502 });
    }
  } else if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
    try {
      await sendViaTwilio(phone, code);
      console.info(`[Birge] SMS sent via Twilio → ${phone}`);
    } catch (e) {
      console.error("[Birge] Twilio error:", e);
      return NextResponse.json({ ok: false, error: "Ошибка Twilio. Проверьте учётные данные." }, { status: 502 });
    }
  } else {
    // ── Dev/demo fallback ─────────────────────────────────────────────────────
    // No SMS credentials configured — print code to server console.
    console.info(`\n📱  [Birge OTP DEV]  Phone: ${phone}  |  Code: \x1b[33m${code}\x1b[0m\n`);
    console.info("    👆  Add SMS credentials to .env.local to send real SMS (see .env.local.example)");
  }

  return NextResponse.json({ ok: true });
}
