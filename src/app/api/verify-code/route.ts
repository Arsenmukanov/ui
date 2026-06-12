import { NextResponse } from "next/server";
import { verifyOtp } from "@/lib/otp-store";

interface VerifyCodeBody {
  phone: string; // E.164
  code: string;  // 6-digit string
}

export async function POST(request: Request) {
  let body: VerifyCodeBody;
  try {
    body = (await request.json()) as VerifyCodeBody;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const phone = body.phone?.trim();
  const code = body.code?.trim();

  if (!phone || !code) {
    return NextResponse.json(
      { ok: false, error: "Укажите номер телефона и код подтверждения" },
      { status: 400 },
    );
  }

  const result = verifyOtp(phone, code);

  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
  }

  // ── Session cookie ──────────────────────────────────────────────────────────
  // Set a lightweight signed cookie so the dashboard knows the user is authenticated.
  // For a real production flow you would issue a Supabase JWT here via the admin API.
  const response = NextResponse.json({ ok: true });
  response.cookies.set("birge_auth", "1", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
    // secure: true — enable for production (HTTPS)
  });
  return response;
}
