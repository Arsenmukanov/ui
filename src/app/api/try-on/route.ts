import { NextResponse } from "next/server";
import { Client, handle_file } from "@gradio/client";

// ── Types ─────────────────────────────────────────────────────────────────────
interface TryOnBody {
  humanImageBase64: string;   // data:image/...;base64,...
  garmImageUrl: string;       // public Unsplash/CDN URL of the clothing item
  garmentDescription: string; // e.g. "Black t-shirt with skeleton print"
}

interface GradioFileOutput {
  url?: string;
  path?: string;
  orig_name?: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Convert a base64 data-URI to a Blob (Node.js compatible, no atob). */
function dataUriToBlob(dataUri: string): { blob: Blob; mime: string } {
  const commaIdx = dataUri.indexOf(",");
  const header   = dataUri.slice(0, commaIdx);
  const b64data  = dataUri.slice(commaIdx + 1);
  const mimeMatch = header.match(/data:([^;]+);base64/);
  const mime = mimeMatch?.[1] ?? "image/jpeg";
  const buffer = Buffer.from(b64data, "base64");
  const blob = new Blob([buffer], { type: mime });
  return { blob, mime };
}

/** Extract a usable URL from whatever Gradio returns as output. */
function extractUrl(output: unknown): string | null {
  if (typeof output === "string") return output;
  if (output && typeof output === "object") {
    const o = output as GradioFileOutput;
    if (o.url)  return o.url;
    if (o.path) return o.path;
  }
  return null;
}

// ── Allow up to 120 s for Gradio to respond ───────────────────────────────────
export const maxDuration = 120;

// ── Route ────────────────────────────────────────────────────────────────────
export async function POST(request: Request) {
  // Parse body
  let body: TryOnBody;
  try {
    body = (await request.json()) as TryOnBody;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const { humanImageBase64, garmImageUrl, garmentDescription } = body;
  if (!humanImageBase64 || !garmImageUrl) {
    return NextResponse.json({ ok: false, error: "Missing fields" }, { status: 400 });
  }

  try {
    // ── 1. Connect to IDM-VTON Gradio Space ─────────────────────────────────
    // Space: https://huggingface.co/spaces/yisol/IDM-VTON
    const hfToken = process.env.HF_TOKEN; // optional — speeds up cold-start
    const client = await Client.connect("yisol/IDM-VTON", {
      token: hfToken as `hf_${string}` | undefined,
    });

    // ── 2. Prepare image handles ─────────────────────────────────────────────
    // Human photo: uploaded by user → convert base64 → Blob → Gradio file handle
    const { blob: humanBlob } = dataUriToBlob(humanImageBase64);
    const humanHandle = await handle_file(humanBlob);

    // Garment image: public URL → Gradio file handle (fetched by the SDK)
    const garmHandle = await handle_file(garmImageUrl);

    // ── 3. Predict ───────────────────────────────────────────────────────────
    // IDM-VTON /tryon endpoint inputs (positional order from the Gradio app):
    //   0: dict  (ImageEditor) — person photo: { background, layers, composite }
    //   1: garm_img (Image)    — garment photo
    //   2: garment_des (Text)  — garment text description
    //   3: is_checked (Bool)   — run human parsing / segmentation
    //   4: is_checked_crop (Bool) — auto-crop to upper body
    //   5: denoise_steps (Number) — diffusion steps (30 = good quality/speed)
    //   6: seed (Number)
    // Quality settings:
    //   is_checked = true  → run human parsing / auto-masking for clean edges
    //   is_checked_crop = true → HD upper-body crop mode (higher output resolution)
    //   denoise_steps = 50  → more diffusion steps = sharper, less blurry result
    //   seed = 42           → deterministic output
    const result = await client.predict("/tryon", [
      { background: humanHandle, layers: [], composite: humanHandle },
      garmHandle,
      garmentDescription || "clothing item",
      true,   // is_checked      — auto human parsing
      true,   // is_checked_crop — HD crop mode (↑ resolution)
      50,     // denoise_steps   — 30→50 for sharper output
      42,     // seed
    ]);

    // ── 4. Extract output URL ────────────────────────────────────────────────
    // result.data is an array; index 0 = generated image, index 1 = masked person
    const outputData = Array.isArray(result.data) ? result.data[0] : result.data;
    const url = extractUrl(outputData);

    if (!url) {
      console.error("[try-on] Unexpected Gradio output:", JSON.stringify(result.data).slice(0, 300));
      return NextResponse.json({ ok: false, error: "No image in response" }, { status: 500 });
    }

    return NextResponse.json({ ok: true, url });

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[try-on] Gradio error:", message);

    // Return graceful error so the frontend can show the fallback overlay
    return NextResponse.json(
      { ok: false, error: `Gradio unavailable: ${message.slice(0, 120)}` },
      { status: 502 },
    );
  }
}
