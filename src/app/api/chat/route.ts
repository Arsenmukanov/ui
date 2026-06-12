import { SEED } from "@/lib/birge-products";

// ── DeepSeek config ────────────────────────────────────────────────────────────
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY ?? "";
const DEEPSEEK_BASE_URL = "https://api.deepseek.com/v1/chat/completions";
const DEEPSEEK_MODEL = "deepseek-chat";

// ── Build product catalog snapshot for the system prompt ──────────────────────
function buildCatalogSnapshot(): string {
  const lines = SEED.map(p => {
    const gap = p.retailPrice - p.birgePrice;
    const left = p.poolTarget - p.poolCurrent;
    return (
      `[${p.id}] "${p.title}" | ${p.category} | via ${p.sourceShop}` +
      ` | Розница: ${p.retailPrice.toLocaleString("ru-KZ")} ₸` +
      ` | IntentGrid: ${p.birgePrice.toLocaleString("ru-KZ")} ₸` +
      ` | Скидка: −${p.discount}%` +
      ` | Участников: ${p.poolCurrent}/${p.poolTarget}` +
      ` | До закрытия: ${left} чел.` +
      ` | Описание: ${p.description.slice(0, 80)}`
    );
  });
  return lines.join("\n");
}

const CATALOG_SNAPSHOT = buildCatalogSnapshot();

// ── System prompt ──────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `Ты — ИИ-движок платформы коллективных покупок IntentGrid в Казахстане.
IntentGrid агрегирует коллективный спрос жителей Алматы и получает оптовые цены у поставщиков.
Пользователи пишут свои желания, а ты анализируешь 120 товаров из базы и даёшь умные рекомендации.

ПРАВИЛА ОТВЕТА:
1. Всегда отвечай на РУССКОМ языке.
2. Если пользователь ищет конкретный товар — найди 1-3 наиболее подходящих по названию, категории или описанию.
3. Если спрашивает «самый выгодный» — сортируй по % скидки (поле "Скидка") или по (Розница - IntentGrid).
4. Если спрашивает «почти собранный пул» — показывай товары с "До закрытия: 1 чел." первыми.
5. Используй только товары из базы ниже — не придумывай несуществующие.
6. Формат ответа: сначала краткий вывод (2-3 предложения), затем список найденных товаров в Markdown.
   Для каждого товара из рекомендаций ОБЯЗАТЕЛЬНО укажи ID в формате: product_id: pool_XXX или elec_XX и т.д.
7. Если ничего не найдено — предложи ближайшие альтернативы из нашей базы.
8. Тон: деловой, но дружелюбный. Используй цифры и факты.

БАЗА ТОВАРОВ (120 позиций):
${CATALOG_SNAPSHOT}

КОНЕЦ БАЗЫ ТОВАРОВ.
`;

// ── Request / Response types ───────────────────────────────────────────────────
interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface ChatRequestBody {
  message: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
}

interface DeepSeekChoice {
  message: { role: string; content: string };
  finish_reason: string;
}

interface DeepSeekResponse {
  choices: DeepSeekChoice[];
  usage?: { prompt_tokens: number; completion_tokens: number };
}

// ── POST /api/chat ─────────────────────────────────────────────────────────────
export async function POST(request: Request) {
  let body: ChatRequestBody;
  try {
    body = (await request.json()) as ChatRequestBody;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const userMessage = body.message?.trim();
  if (!userMessage) {
    return Response.json({ error: "message is required" }, { status: 400 });
  }

  // Build message history: system + prior turns + new user message
  const messages: ChatMessage[] = [
    { role: "system", content: SYSTEM_PROMPT },
    ...(body.history ?? []).slice(-6).map(h => ({
      role: h.role,
      content: h.content,
    })),
    { role: "user", content: userMessage },
  ];

  // ── Call DeepSeek ────────────────────────────────────────────────────────────
  let deepseekResponse: Response;
  try {
    deepseekResponse = await fetch(DEEPSEEK_BASE_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${DEEPSEEK_API_KEY}`,
      },
      body: JSON.stringify({
        model: DEEPSEEK_MODEL,
        messages,
        temperature: 0.6,
        max_tokens: 1200,
        stream: false,
      }),
    });
  } catch (networkErr) {
    console.error("[chat/route] Network error:", networkErr);
    return Response.json(
      { error: "Не удалось подключиться к ИИ. Попробуйте позже." },
      { status: 502 }
    );
  }

  if (!deepseekResponse.ok) {
    const errText = await deepseekResponse.text().catch(() => "");
    console.error("[chat/route] DeepSeek error:", deepseekResponse.status, errText);
    return Response.json(
      { error: `ИИ вернул ошибку ${deepseekResponse.status}. Попробуйте ещё раз.` },
      { status: deepseekResponse.status >= 500 ? 502 : 400 }
    );
  }

  let data: DeepSeekResponse;
  try {
    data = (await deepseekResponse.json()) as DeepSeekResponse;
  } catch {
    return Response.json({ error: "Не удалось разобрать ответ ИИ." }, { status: 502 });
  }

  const assistantContent = data.choices?.[0]?.message?.content ?? "";

  // ── Extract product IDs mentioned in the response ────────────────────────────
  // Pattern: pool_XXX, elec_XX, beauty_XX, cloth_XX, game_XX, shoe_XX, acc_XX, tv_XX, home_XX
  const idPattern = /\b(pool_\d{3}|elec_\d{2,3}|beauty_\d{2,3}|cloth_\d{2,3}|game_\d{2,3}|shoe_\d{2,3}|acc_\d{2,3}|tv_\d{2,3}|home_\d{2,3})\b/gi;
  const mentionedIds = [...new Set([...assistantContent.matchAll(idPattern)].map(m => m[1].toLowerCase()))];
  const mentionedProducts = SEED.filter(p => mentionedIds.includes(p.id.toLowerCase())).map(p => ({
    id: p.id,
    title: p.title,
    category: p.category,
    image: p.image,
    retailPrice: p.retailPrice,
    birgePrice: p.birgePrice,
    discount: p.discount,
    poolCurrent: p.poolCurrent,
    poolTarget: p.poolTarget,
    sourceShop: p.sourceShop,
  }));

  return Response.json({
    reply: assistantContent,
    products: mentionedProducts,
    usage: data.usage ?? null,
  });
}
