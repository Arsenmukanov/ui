import { NextResponse } from "next/server";
import { SEED } from "@/lib/birge-products";

const DEEPSEEK_URL = "https://api.deepseek.com/v1/chat/completions";
const DEEPSEEK_MODEL = "deepseek-chat";

// ── Compact product snapshot for the prompt ──────────────────────────────────
function buildSnapshot(): string {
  return SEED
    .filter(p => !p.formed)
    .map(p =>
      `id:${p.id} | "${p.title}" | cat:${p.category} | -${p.discount}% | ` +
      `${p.poolCurrent}/${p.poolTarget} участников`,
    )
    .join("\n");
}

// ── System prompt ─────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `Ты — рекомендательная система Llama AI для маркетплейса коллективных закупок IntentGrid (Алматы, Казахстан).

Тебе передают:
1. Список товаров из каталога (каждая строка: id | название | категория | скидка | заполненность пула)
2. Увлечения пользователя (массив тегов)

Твоя задача:
- Проанализируй соответствие товаров интересам пользователя.
- Верни ТОЛЬКО чистый JSON-массив строковых ID товаров, отсортированный по убыванию релевантности.
- Включи от 4 до 8 товаров.
- НЕ ПИШИ ничего кроме JSON. Никаких пояснений, никакого Markdown, никаких блоков кода.

Пример корректного ответа: ["pool_301","pool_115","pool_402"]`;

// ── Request/response types ────────────────────────────────────────────────────
interface RecommendBody {
  interests: string[];
}

interface DeepSeekMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface DeepSeekResponse {
  choices: Array<{
    message: { content: string };
    finish_reason: string;
  }>;
}

// ── Fallback: top-N most-filled active pools ──────────────────────────────────
function fallbackIds(n = 4): string[] {
  return SEED
    .filter(p => !p.formed)
    .slice()
    .sort((a, b) => (b.poolCurrent / b.poolTarget) - (a.poolCurrent / a.poolTarget))
    .slice(0, n)
    .map(p => p.id);
}

// ── Route handler ─────────────────────────────────────────────────────────────
export async function POST(request: Request) {
  let body: RecommendBody;
  try {
    body = (await request.json()) as RecommendBody;
  } catch {
    return NextResponse.json({ ids: fallbackIds(), source: "fallback" });
  }

  const { interests } = body;
  const apiKey = process.env.DEEPSEEK_API_KEY;

  if (!apiKey) {
    console.warn("[recommendations] DEEPSEEK_API_KEY not set — returning fallback");
    return NextResponse.json({ ids: fallbackIds(), source: "fallback" });
  }

  const snapshot = buildSnapshot();
  const userMessage = interests.length > 0
    ? `Интересы пользователя: ${interests.join(", ")}\n\nКаталог товаров:\n${snapshot}`
    : `Пользователь не указал интересы. Верни 4 самых популярных товара (с наибольшим заполнением пула).\n\nКаталог:\n${snapshot}`;

  const messages: DeepSeekMessage[] = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user",   content: userMessage },
  ];

  try {
    const res = await fetch(DEEPSEEK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: DEEPSEEK_MODEL,
        messages,
        temperature: 0.2,       // low temperature = more deterministic ranking
        max_tokens: 256,
        response_format: { type: "text" },
      }),
      signal: AbortSignal.timeout(12_000), // 12 s hard timeout
    });

    if (!res.ok) {
      const err = await res.text().catch(() => "");
      console.error("[recommendations] DeepSeek error:", res.status, err);
      return NextResponse.json({ ids: fallbackIds(), source: "fallback" });
    }

    const data = (await res.json()) as DeepSeekResponse;
    const raw = data.choices?.[0]?.message?.content?.trim() ?? "";

    // Extract the JSON array from the response (guard against stray text)
    const match = raw.match(/\[[\s\S]*\]/);
    if (!match) {
      console.warn("[recommendations] No JSON array in DeepSeek response:", raw.slice(0, 200));
      return NextResponse.json({ ids: fallbackIds(), source: "fallback" });
    }

    const parsed: unknown = JSON.parse(match[0]);
    if (!Array.isArray(parsed) || !parsed.every(x => typeof x === "string")) {
      return NextResponse.json({ ids: fallbackIds(), source: "fallback" });
    }

    // Keep only IDs that actually exist in SEED, deduplicate
    const validIds = SEED.map(p => p.id);
    const ids = [...new Set(parsed as string[])].filter(id => validIds.includes(id));

    if (ids.length === 0) {
      return NextResponse.json({ ids: fallbackIds(), source: "fallback" });
    }

    return NextResponse.json({ ids, source: "deepseek" });

  } catch (err) {
    console.error("[recommendations] Network/timeout error:", err);
    return NextResponse.json({ ids: fallbackIds(), source: "fallback" });
  }
}
